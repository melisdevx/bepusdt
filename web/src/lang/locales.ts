export const languages = {
  "ru-RU": "Русский",
  "zh-CN": "中文",
  "en-US": "English"
};
export type Language = keyof typeof languages;
export const defaultLanguage: Language = "ru-RU";

export function resolveLanguage(value: string): Language {
  return Object.hasOwn(languages, value) ? (value as Language) : defaultLanguage;
}
