// Run with Node 22.18+ (native TypeScript support).
const assert = require("node:assert/strict");
const test = require("node:test");
const { defaultLanguage, languages, resolveLanguage } = require("../src/lang/locales.ts");

const locales = Object.keys(languages);
const keys = object => Object.keys(object).sort();
const parameters = text => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();

test("admin defaults to Russian and preserves existing language choices", () => {
  assert.equal(defaultLanguage, "ru-RU");
  for (const invalid of [undefined, "", "unsupported", "constructor"]) assert.equal(resolveLanguage(invalid), "ru-RU");
  for (const code of ["ru-RU", "zh-CN", "en-US"]) assert.equal(resolveLanguage(code), code);
});

test("every admin language covers the active menu and interface settings", () => {
  const ru = require("../src/lang/modules/ruRU.ts").default;
  for (const file of ["enUS", "zhCN"]) {
    const messages = require(`../src/lang/modules/${file}.ts`).default;
    // Original dictionaries also include unused entries from SnowAdmin.
    for (const group of keys(ru)) {
      for (const key of keys(ru[group])) assert.ok(messages[group][key]?.trim(), `${file}.${group}.${key}`);
    }
  }
});

for (const file of ["dashboard", "errors", "interface", "orders", "rates", "settings", "wallets"]) {
  test(`admin ${file} translations have matching keys and placeholders`, () => {
    const messages = require(`../src/lang/modules/${file}.ts`).default;
    const source = messages["zh-CN"];
    for (const code of locales) {
      assert.deepEqual(keys(messages[code]), keys(source), code);
      for (const [key, text] of Object.entries(messages[code])) {
        const label = `${code}.${file}.${key}`;
        assert.ok(text.trim(), label);
        assert.deepEqual(parameters(text), parameters(source[key]), label);
        if (code === "ru-RU") assert.doesNotMatch(text, /[\p{Script=Han}\uFFFD]/u, label);
      }
    }
  });
}
