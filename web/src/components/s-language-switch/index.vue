<template>
  <a-dropdown trigger="click" position="br">
    <a-button
      type="text"
      class="language-button"
      :class="{ compact }"
      id="system-language"
      :aria-label="$t('ui.language')"
      :title="$t('ui.language')"
    >
      <template #icon><icon-language :size="18" /></template>
      {{ compact ? "" : languageLabel }}
    </a-button>
    <template #content>
      <a-doption
        v-for="(label, code) in languages"
        :key="code"
        :disabled="theme.language === code"
        @click="theme.setLanguage(code)"
      >
        <span :lang="code">{{ label }}</span>
      </a-doption>
    </template>
  </a-dropdown>
</template>

<script setup lang="ts">
import { languages, resolveLanguage } from "@/lang/locales";
import { useThemeConfig } from "@/store/modules/theme-config";

defineProps<{ compact?: boolean }>();
const theme = useThemeConfig();
const languageLabel = computed(() => languages[resolveLanguage(theme.language)]);
</script>

<style scoped>
.language-button {
  color: var(--color-text-1);
}
.compact {
  width: 32px;
  padding: 0;
}
.compact :deep(.arco-btn-icon) {
  margin: 0;
}
</style>
