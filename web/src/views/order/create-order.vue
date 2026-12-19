<template>
  <div class="snow-page">
    <a-spin :loading="loading" style="display: block">
      <div class="snow-inner container">
        <a-row justify="center">
          <a-col :xs="22" :sm="18" :md="16" :lg="16" :xl="12" :xxl="12">
            <a-steps :current="currentStep" line-less>
              <a-step :description="$t('orders.createOrder')">{{ $t("orders.orderInfo") }}</a-step>
              <a-step :description="currentStep === 2 ? resultTitle : $t('orders.paymentLink')">{{
                $t("orders.complete")
              }}</a-step>
            </a-steps>
          </a-col>
        </a-row>
        <a-row justify="center" class="margin-top">
          <a-col :xs="22" :sm="18" :md="16" :lg="12" :xl="12" :xxl="12">
            <a-form ref="formRef" auto-label-width :layout="formLayout" :model="form" :rules="rules" @submit="handleSubmit">
              <div v-if="currentStep == 1">
                <a-form-item field="name" :label="$t('orders.item')" :validate-trigger="['change', 'input']">
                  <a-input :style="{ width: '100%' }" v-model="form.name" :placeholder="$t('orders.itemHint')" allow-clear />
                </a-form-item>
                <a-form-item field="order_id" :label="$t('orders.orderId')" :validate-trigger="['change', 'input']">
                  <a-input
                    :style="{ width: '100%' }"
                    v-model="form.order_id"
                    :placeholder="$t('orders.orderIdHint')"
                    allow-clear
                  />
                </a-form-item>
                <a-form-item field="amount" :label="$t('orders.amount')" :validate-trigger="['change', 'input']">
                  <a-input-number
                    :style="{ width: '100%' }"
                    v-model="form.amount"
                    :placeholder="$t('orders.amountHint')"
                    allow-clear
                  />
                </a-form-item>
                <a-form-item
                  field="trade_fiat"
                  :label="$t('orders.fiat')"
                  :rules="[{ required: true, message: $t('orders.fiatRequired') }]"
                >
                  <a-select v-model="form.trade_fiat" :placeholder="$t('orders.select')" allow-clear>
                    <a-option v-for="(_, key) in userInfoStore.trade_fiat" :key="key" :value="key">{{ key }}</a-option>
                  </a-select>
                </a-form-item>
                <a-form-item field="trade_crypto" :label="$t('orders.crypto')">
                  <a-select v-model="form.trade_crypto" :placeholder="$t('orders.cryptoHint')" multiple>
                    <a-option v-for="(_, key) in userInfoStore.trade_crypto" :key="key" :value="key">{{ key }}</a-option>
                  </a-select>
                </a-form-item>
                <a-form-item field="timeout" :label="$t('orders.validity', { minutes: form.timeout })">
                  <a-slider class="validity-slider" v-model="form.timeout" :show-tooltip="false" :min="3" :max="60" />
                </a-form-item>
              </div>

              <div v-if="currentStep == 2">
                <a-result :status="resultStatus" :title="resultTitle">
                  <template #subtitle> {{ resultSubtitle }} </template>
                  <template #extra>
                    <a-space direction="vertical" size="large">
                      <a-space v-if="resultStatus === 'success'" class="payment-link-row" wrap>
                        <span>{{ $t("orders.paymentLink") }}</span>
                        <a-link class="payment-link" :href="paymentUrl" target="_blank" :hoverable="false">{{
                          paymentUrl
                        }}</a-link>
                      </a-space>
                      <a-space class="result-actions" wrap>
                        <a-button type="primary" v-if="resultStatus === 'success'" @click="copyLink">{{
                          $t("orders.copyLink")
                        }}</a-button>
                        <a-button @click="resetForm">{{ $t("orders.newOrder") }}</a-button>
                      </a-space>
                    </a-space>
                  </template>
                </a-result>
              </div>
              <a-form-item v-if="currentStep != 2">
                <a-space>
                  <a-button @click="onLastStep" v-if="currentStep != 1">{{ $t("orders.previous") }}</a-button>
                  <a-button html-type="submit" type="primary">{{ $t("orders.next") }}</a-button>
                </a-space>
              </a-form-item>
            </a-form>
          </a-col>
        </a-row>
        <a-row v-if="currentStep == 2 && resultStatus === 'success'" justify="center">
          <a-col :xs="22" :sm="18" :md="16">
            <a-typography class="result-tip">
              <a-typography-paragraph>{{ $t("orders.tips") }}</a-typography-paragraph>
              <ul>
                <li>{{ $t("orders.sendLink") }}</li>
                <li>{{ $t("orders.expires") }}</li>
              </ul>
            </a-typography>
          </a-col>
        </a-row>
      </div>
    </a-spin>
  </div>
</template>
<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { ref, reactive, onMounted } from "vue";
import { useUserInfoStore } from "@/store/modules/user-info";
import { createOrderApi } from "@/api/modules/order";
import { localizeApiError } from "@/api";
import { Message } from "@arco-design/web-vue";

import dayjs from "dayjs";

const { t, locale } = useI18n();
const copyLink = async () => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(paymentUrl.value);
      Message.success(t("orders.copied"));
    } else {
      // Fallback for non-secure contexts or older browsers
      const textArea = document.createElement("textarea");
      textArea.value = paymentUrl.value;
      textArea.style.position = "fixed";
      textArea.style.left = "-9999px";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand("copy");
        Message.success(t("orders.copied"));
      } catch (err) {
        console.error("Fallback: Oops, unable to copy", err);
        Message.error(t("orders.copyFailed"));
      }
      document.body.removeChild(textArea);
    }
  } catch (e) {
    console.error(e);
    Message.error(t("orders.copyFailed"));
  }
};

const loading = ref(false);
const currentStep = ref(1);
const userInfoStore = useUserInfoStore();

const formRef = ref();
const formLayout = ref("vertical");
watch(locale, () => formRef.value?.clearValidate());
const rules = computed(() => ({
  name: [
    { required: true, message: t("orders.itemRequired") },
    { minLength: 3, message: t("orders.itemLength") }
  ],
  order_id: [{ required: true, message: t("orders.orderIdRequired") }],
  amount: [
    { required: true, message: t("orders.amountRequired") },
    { type: "number", min: 1, max: 99999999, message: t("orders.amountRange") }
  ],
  trade_fiat: [{ required: true, message: t("orders.fiatRequired") }],
  timeout: [{ type: "number", min: 3, max: 60, message: t("orders.validityRange") }]
}));

const form = reactive({
  name: "",
  order_id: "",
  amount: 0,
  trade_fiat: undefined,
  trade_crypto: [],
  timeout: 60
});

const generateOrderId = () => {
  return "PAY" + dayjs().format("YYYYMMDDHHmmss");
};

const initForm = async () => {
  form.name = "";
  form.order_id = generateOrderId();

  form.amount = 0;
  form.trade_fiat = undefined;
  form.trade_crypto = [];
  form.timeout = 60;
};

onMounted(() => {
  initForm();
});

const resultStatus = ref("success");
const resultTitle = computed(() => (resultStatus.value === "success" ? t("orders.created") : t("orders.createFailed")));
const errorMessage = ref("");
const errorFallback = ref("orders.unknownError");
const resultSubtitle = computed(() =>
  resultStatus.value === "success"
    ? t("orders.createdNotice")
    : errorMessage.value
      ? localizeApiError(errorMessage.value)
      : t(errorFallback.value)
);
const paymentUrl = ref("");

const handleSubmit = async ({ errors, values }: ArcoDesign.ArcoSubmit) => {
  if (errors) return;
  if (currentStep.value == 2) return;

  loading.value = true;
  try {
    const payload = {
      ...values,
      fiat: form.trade_fiat,
      currencies: Array.isArray(form.trade_crypto) ? form.trade_crypto.join(",") : "",
      timeout: form.timeout * 60
    };

    const res = await createOrderApi(payload);
    if (res.code === 200) {
      resultStatus.value = "success";
      paymentUrl.value = res.data.payment_url;
      currentStep.value += 1;
    } else {
      resultStatus.value = "error";
      errorMessage.value = res.data.message;
      errorFallback.value = "orders.unknownError";
      paymentUrl.value = "";
      currentStep.value += 1;
    }
  } catch (err: any) {
    console.error(err);
    resultStatus.value = "error";
    errorMessage.value = err?.data?.message || err?.msg || err?.message;
    errorFallback.value = "orders.requestFailed";
    paymentUrl.value = "";
    currentStep.value += 1;
  } finally {
    loading.value = false;
  }
};

const onLastStep = () => {
  if (currentStep.value == 1) return;
  currentStep.value -= 1;
};

const resetForm = () => {
  currentStep.value = 1;
  initForm();
};
</script>

<style lang="scss" scoped>
.container {
  padding: 60px 0;
}
.margin-top {
  margin-top: 60px;
}

.validity-slider {
  margin-inline: 8px;
  width: calc(100% - 16px);
}

.result-tip {
  padding: 24px;
  background: var(--color-fill-2);
}

:deep(.arco-result-subtitle) {
  overflow-wrap: anywhere;
}

.payment-link-row,
.result-actions {
  max-width: 100%;
  justify-content: center;
}

.payment-link {
  max-width: 100%;
  overflow-wrap: anywhere;
  word-break: break-word;
  white-space: normal;
}

@media (max-width: 768px) {
  .container {
    padding: 32px 0;
  }

  .margin-top {
    margin-top: 32px;
  }

  .result-tip {
    padding: 16px;
  }

  .result-tip ul {
    padding-inline-start: 18px;
  }
}

@media (max-width: 480px) {
  .container {
    padding: 20px 0;
  }

  .margin-top {
    margin-top: 20px;
  }

  :deep(.arco-steps-item) {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  :deep(.arco-steps-item-node) {
    margin-right: 0;
  }

  :deep(.arco-steps-item-title) {
    padding-right: 0;
    font-size: 14px;
    white-space: normal;
  }

  :deep(.arco-result) {
    padding: 12px 0 24px;
  }
}
</style>
