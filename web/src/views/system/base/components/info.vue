<template>
  <a-row align="center">
    <a-col :span="24">
      <a-card :title="$t('settings.general')">
        <a-form
          ref="formRef"
          :model="form"
          :rules="rules"
          :layout="layoutMode"
          auto-label-width
          class="base-setting-form"
          @submit="onSubmit"
        >
          <a-form-item field="block_height_max_diff" :label="$t('settings.maxBlockGap')" :extra="$t('settings.blockGapHint')">
            <a-input v-model="form.block_height_max_diff" :placeholder="$t('settings.recommended', { value: '1000' })" />
          </a-form-item>

          <a-form-item field="block_offset_confirm" :label="$t('settings.confirmation')" :extra="$t('settings.confirmationHint')">
            <a-select v-model="form.block_offset_confirm" :placeholder="$t('settings.choose')">
              <a-option value="0">{{ $t("settings.off") }}</a-option>
              <a-option value="1">{{ $t("settings.on") }}</a-option>
            </a-select>
          </a-form-item>

          <a-form-item field="notify_max_retry" :label="$t('settings.retries')" :extra="$t('settings.retriesHint')">
            <a-input v-model="form.notify_max_retry" :placeholder="$t('settings.recommended', { value: '10' })" />
          </a-form-item>

          <a-form-item field="payment_min_amount" :label="$t('settings.minAmount')" :extra="$t('settings.minAmountHint')">
            <a-input v-model="form.payment_min_amount" :placeholder="$t('settings.recommended', { value: '0.01' })" />
          </a-form-item>

          <a-form-item field="payment_max_amount" :label="$t('settings.maxAmount')" :extra="$t('settings.maxAmountHint')">
            <a-input v-model="form.payment_max_amount" :placeholder="$t('settings.recommended', { value: '9999' })" />
          </a-form-item>

          <a-form-item field="payment_timeout" :label="$t('settings.timeout')" :extra="$t('settings.timeoutHint')">
            <a-input v-model="form.payment_timeout" :placeholder="$t('settings.recommended', { value: '1200' })" />
          </a-form-item>

          <a-form-item field="payment_lookback_hour" :label="$t('settings.lookback')" :extra="$t('settings.lookbackHint')">
            <a-input v-model="form.payment_lookback_hour" :placeholder="$t('settings.positiveInteger')" />
          </a-form-item>

          <a-form-item field="payment_match_mode" :label="$t('settings.matching')">
            <template #extra>
              {{ $t("settings.matchingHint") }}
              <a-link
                href="https://github.com/v03413/BEpusdt/blob/main/docs/payment-match-mode/README.md"
                target="_blank"
                :hoverable="false"
              >
                {{ $t("settings.matchingDocs") }}
              </a-link>
            </template>
            <a-select v-model="form.payment_match_mode" :placeholder="$t('settings.chooseMatching')">
              <a-option value="classic">{{ $t("settings.classic") }}</a-option>
              <a-option value="has_prefix">{{ $t("settings.prefix") }}</a-option>
              <a-option value="round_off">{{ $t("settings.rounding") }}</a-option>
            </a-select>
          </a-form-item>

          <a-form-item field="home_redirect_url" :label="$t('settings.homeRedirect')" :extra="$t('settings.homeRedirectHint')">
            <a-input v-model="form.home_redirect_url" :placeholder="$t('settings.homeRedirectPlaceholder')" allow-clear />
          </a-form-item>

          <a-form-item>
            <a-space>
              <a-button type="primary" html-type="submit">{{ $t("settings.save") }}</a-button>
            </a-space>
          </a-form-item>
        </a-form>
      </a-card>
    </a-col>
  </a-row>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useDevicesSize } from "@/hooks/useDevicesSize";
import { Message } from "@arco-design/web-vue";
import { setsConfAPI } from "@/api/modules/conf/index";

const { t, locale } = useI18n();
const formRef = ref();
watch(locale, () => formRef.value?.clearValidate());
const emit = defineEmits(["refresh"]);
const data = defineModel() as any;
const { isMobile } = useDevicesSize();
const layoutMode = computed(() => (isMobile.value ? "vertical" : "horizontal"));

const form = ref({
  payment_timeout: "",
  block_height_max_diff: "",
  block_offset_confirm: "0",
  notify_max_retry: "",
  payment_max_amount: "",
  payment_min_amount: "",
  payment_match_mode: "classic",
  home_redirect_url: "",
  payment_lookback_hour: ""
});
const rules = computed(() => ({
  block_height_max_diff: [
    {
      required: true,
      type: "number",
      positive: true,
      message: t("settings.gapRequired")
    }
  ],
  block_offset_confirm: [
    {
      required: true,
      message: t("settings.confirmationRequired")
    }
  ],
  notify_max_retry: [
    {
      required: true,
      type: "number",
      positive: true,
      message: t("settings.retriesRequired")
    }
  ],
  payment_min_amount: [
    {
      required: true,
      type: "number",
      positive: true,
      message: t("settings.minRequired")
    }
  ],
  payment_max_amount: [
    {
      required: true,
      type: "number",
      positive: true,
      message: t("settings.maxRequired")
    }
  ],
  payment_timeout: [
    {
      required: true,
      type: "number",
      min: 180,
      max: 3600,
      message: t("settings.timeoutRange"),
      positive: true
    }
  ],
  payment_match_mode: [
    {
      required: true,
      message: t("settings.chooseMatching")
    }
  ],
  payment_lookback_hour: [
    {
      required: true,
      message: t("settings.lookbackRequired")
    },
    {
      validator: (value: string, callback: (error?: string) => void) => {
        const num = Number(value);
        if (!Number.isInteger(num) || num <= 0) {
          callback(t("settings.lookbackRange"));
        } else {
          callback();
        }
      }
    }
  ]
}));

const onSubmit = async ({ errors }: ArcoDesign.ArcoSubmit) => {
  if (errors) return;

  await setsConfAPI([
    { key: "block_height_max_diff", value: form.value.block_height_max_diff },
    { key: "block_offset_confirm", value: form.value.block_offset_confirm },
    { key: "notify_max_retry", value: form.value.notify_max_retry },
    { key: "payment_max_amount", value: form.value.payment_max_amount },
    { key: "payment_min_amount", value: form.value.payment_min_amount },
    { key: "payment_timeout", value: form.value.payment_timeout },
    { key: "payment_match_mode", value: form.value.payment_match_mode },
    { key: "home_redirect_url", value: form.value.home_redirect_url },
    { key: "payment_lookback_hour", value: form.value.payment_lookback_hour }
  ]);

  Message.success(t("settings.saved"));

  emit("refresh");
};

watch(
  () => data.value,
  () => {
    form.value.block_height_max_diff = data.value.block_height_max_diff;
    form.value.block_offset_confirm = data.value.block_offset_confirm || "0";
    form.value.notify_max_retry = data.value.notify_max_retry;
    form.value.payment_max_amount = data.value.payment_max_amount;
    form.value.payment_min_amount = data.value.payment_min_amount;
    form.value.payment_timeout = data.value.payment_timeout;
    form.value.payment_match_mode = data.value.payment_match_mode || "classic";
    form.value.home_redirect_url = data.value.home_redirect_url || "";
    form.value.payment_lookback_hour = data.value.payment_lookback_hour || "";
  }
);
</script>

<style lang="scss" scoped>
.row-title {
  font-size: $font-size-title-1;
}
</style>
