import { createI18n } from "vue-i18n";
import zhCN from "@/lang/modules/zhCN";
import enUS from "@/lang/modules/enUS";

import dashboard from "@/lang/modules/dashboard";
import errors from "@/lang/modules/errors";
import orders from "@/lang/modules/orders";
import wallets from "@/lang/modules/wallets";
import settings from "@/lang/modules/settings";
import rates from "@/lang/modules/rates";
import ruRU from "@/lang/modules/ruRU";
import ui from "@/lang/modules/interface";
import { defaultLanguage, type Language } from "@/lang/locales";

function messagesFor(language: Language) {
  return {
    ...{ "ru-RU": ruRU, "zh-CN": zhCN, "en-US": enUS }[language],
    dashboard: dashboard[language],
    errors: errors[language],
    orders: orders[language],
    wallets: wallets[language],
    settings: settings[language],
    rates: rates[language],
    ui: ui[language]
  };
}

const messages = {
  "ru-RU": messagesFor("ru-RU"),
  "zh-CN": messagesFor("zh-CN"),
  "en-US": messagesFor("en-US")
};

const i18n = createI18n({
  legacy: false, // Composition API模式需要设为false
  globalInjection: true, // 全局生效: $
  locale: defaultLanguage, // 默认语言
  messages, // 数据源
  missing: (_: string, key: string) => {
    return removeBeforeFirstDot(key);
  }
});

/**
 * @param { string } str 国际化key
 * @returns 去掉第一个点之前的字符串，例如："menu.home" => "home"，否则返回原字符串
 */
function removeBeforeFirstDot(str: string) {
  const dotIndex = str.indexOf(".");
  return dotIndex >= 0 ? str.slice(dotIndex + 1) : str;
}

export default i18n;
