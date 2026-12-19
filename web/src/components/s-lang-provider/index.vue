<template>
  <div>
    <a-config-provider :global="true" :locale="arcoLocale">
      <slot></slot>
    </a-config-provider>
  </div>
</template>

<script setup lang="ts">
import zhCN from "@arco-design/web-vue/es/locale/lang/zh-cn";
import enUS from "@arco-design/web-vue/es/locale/lang/en-us";
import ruRU from "@arco-design/web-vue/es/locale/lang/ru-ru";
import { useI18n } from "vue-i18n";
import { resolveLanguage } from "@/lang/locales";
import { useThemeConfig } from "@/store/modules/theme-config";

const locales = {
  "zh-CN": zhCN,
  "en-US": enUS,
  "ru-RU": {
    ...ruRU,
    empty: { description: "Нет данных" },
    table: { ...ruRU.table, resetText: "Сбросить" },
    datePicker: { ...ruRU.datePicker, today: "Сегодня", now: "Сейчас" },
    typography: {
      copied: "Скопировано",
      copy: "Копировать",
      expand: "Развернуть",
      collapse: "Свернуть",
      edit: "Изменить"
    }
  }
};
const theme = useThemeConfig();
const { locale, t } = useI18n();
const language = computed(() => resolveLanguage(theme.language));
const arcoLocale = computed(() => locales[language.value]);

watch(
  language,
  value => {
    locale.value = value;
    document.documentElement.lang = value;
    document.title = t("ui.title");
  },
  { immediate: true }
);
</script>
