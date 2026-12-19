// Run from the repository root with node --test web/tests/checkout-language.test.cjs
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const assets = path.resolve(__dirname, "../../static");
const source = fs.readFileSync(path.join(assets, "payment/assets/js/checkout-language.js"), "utf8");
const official = ["zh", "en", "ru"];
const langge = [...official, "zh-Hant", "vi", "tr", "ja", "ko"];

function browser({ languages = [], timeZone, search = "", stored, blocked = false } = {}) {
  const window = { location: { search } };
  const storage = new Map([["bepusdt-cashier-lang", stored]]);
  vm.runInNewContext(source, {
    window,
    URLSearchParams,
    navigator: { languages },
    get localStorage() {
      if (blocked) throw new Error("Storage disabled");
      return { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) };
    },
    Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone }) }) }
  });
  return window.CheckoutLanguage;
}

test("both checkouts respect browser preferences, region and fallback time zone", () => {
  for (const codes of [official, langge]) {
    for (const [languages, timeZone, expected] of [
      [["ru-RU"], "Asia/Shanghai", "ru"],
      [["be-BY", "en"], "Europe/Minsk", "ru"],
      [["kk-Cyrl-KZ"], "UTC", "ru"],
      [["de-KZ"], "UTC", "ru"],
      [["zh-Hans-CN"], "America/New_York", "zh"],
      [["en-US"], "America/Chicago", "en"],
      [["hi-IN"], "Asia/Kolkata", "en"],
      [["ta-IN", "en-IN"], "UTC", "en"],
      [["fr", "ru"], "Europe/Paris", "ru"],
      [["de-DE"], "Asia/Shanghai", "zh"],
      [["fr-FR"], "Asia/Almaty", "ru"],
      [[], "Asia/Vladivostok", "ru"],
      [[], "Europe/Minsk", "ru"],
      [[], "Asia/Qostanay", "ru"],
      [["es-ES"], "Europe/Madrid", "en"],
      [[], undefined, "en"]
    ]) {
      assert.equal(browser({ languages, timeZone }).detect(codes), expected, String([languages, timeZone]));
    }
  }
});

test("LangGe retains all its languages and official only requests available dictionaries", () => {
  for (const code of langge) {
    const client = browser({ languages: [code] });
    assert.equal(client.detect(langge), code);
    assert.ok(official.includes(client.detect(official)));
  }
  for (const tag of ["zh-Hant", "zh_HK", "zh-TW", "zh-MO", "yue-HK"]) {
    const client = browser({ languages: [tag] });
    assert.equal(client.detect(langge), "zh-Hant");
    assert.equal(client.detect(official), "zh");
  }
});

test("a supported link override wins, then manual choice, then detection", () => {
  const client = browser({ languages: ["en"], stored: "ru", search: "?lang=zh-CN" });
  assert.equal(client.detect(official), "zh");
  const other = browser({ languages: ["en"], stored: "ru", search: "?lang=unknown" });
  assert.equal(other.detect(official), "ru");
  other.remember("zh");
  assert.equal(other.detect(official), "zh");
  assert.equal(browser({ languages: ["ru"], stored: "ja" }).detect(official), "ru");
  const disabled = browser({ languages: ["ru"], blocked: true });
  assert.equal(disabled.detect(official), "ru");
  assert.doesNotThrow(() => disabled.remember("en"));
});

test("official dictionaries cover all template keys, including attribute translations", () => {
  const base = path.join(assets, "checkout/official");
  const html = fs.readFileSync(path.join(base, "views/checkout.html"), "utf8");
  const keys = [...html.matchAll(/data-i18n="(?:\[.+?\])?([^"]+)"/g)].map(match => match[1]);
  const read = code => JSON.parse(fs.readFileSync(path.join(base, "assets/locales", code + ".json"), "utf8"));
  const expected = Object.keys(read("zh")).sort();
  for (const code of official) {
    const messages = read(code);
    assert.deepEqual(Object.keys(messages).sort(), expected);
    for (const key of keys) assert.ok(messages[key], code + "." + key);
  }
});

test("LangGe has translations for every language choice, including accessible labels", () => {
  const base = path.join(assets, "checkout/langge");
  const html = fs.readFileSync(path.join(base, "views/checkout.html"), "utf8");
  const script = fs.readFileSync(path.join(base, "assets/js/checkout.js"), "utf8");
  const block = script.match(/var translations = (\{[\s\S]+?\n    \});/);
  assert.ok(block);
  const messages = vm.runInNewContext(`(${block[1]})`);
  const choices = [...html.matchAll(/data-lang-choice="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(choices.sort(), [...langge].sort());
  const keys = [...html.matchAll(/data-i18n(?:-aria|-title)?="([^"]+)"/g)].map(match => match[1]);
  const placeholders = text => (text.match(/\{\{\w+\}\}/g) || []).sort();
  for (const code of choices) {
    const dictionary = messages[code];
    assert.deepEqual(Object.keys(dictionary).sort(), Object.keys(messages.zh).sort(), code);
    for (const key of keys) assert.ok(dictionary[key]?.trim(), code + "." + key);
    for (const [key, value] of Object.entries(dictionary)) {
      assert.deepEqual(placeholders(value), placeholders(messages.zh[key]), code + "." + key);
    }
  }
});

test("known buyer errors are translated while unknown diagnostics are retained", () => {
  const { apiMessage } = browser();
  assert.equal(apiMessage("order not found", "ru"), "Заказ не найден");
  assert.equal(apiMessage("update order failed: order expired", "ru"), "Время оплаты истекло");
  assert.match(apiMessage("update order failed: 暂无可用钱包地址", "ru"), /адрес/);
  assert.equal(apiMessage("order not found", "en"), "order not found");
  assert.equal(apiMessage("diagnostic", "ru"), "diagnostic");
});
