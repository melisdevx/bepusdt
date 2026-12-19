<template>
  <a-row align="center">
    <a-col :span="24">
      <a-card :title="$t('settings.notifier')">
        <a-form
          ref="formRef"
          :model="form"
          :rules="rules"
          :layout="layoutMode"
          auto-label-width
          class="base-setting-form"
          @submit="onSubmit"
        >
          <a-form-item field="notifier_channel" :label="$t('settings.channel')">
            <a-select v-model="form.notifier_channel" :placeholder="$t('settings.channelPlaceholder')" @change="onChannelChange">
              <a-option
                v-for="channel in channelConfigs"
                :key="channel.value"
                :value="channel.value"
                :disabled="channel.disabled"
              >
                {{ channel.label }}
              </a-option>
            </a-select>
          </a-form-item>

          <template v-for="field in currentChannelFields" :key="field.key">
            <a-form-item :field="`notifier_params.${field.key}`" :label="field.label">
              <a-input
                v-model="form.notifier_params[field.key]"
                :placeholder="field.placeholder"
                :type="field.type || 'text'"
                allow-clear
              />
            </a-form-item>
          </template>

          <a-form-item :extra="form.notifier_channel !== 'none' ? $t('settings.testHint') : undefined">
            <a-space wrap>
              <a-button type="primary" html-type="submit">{{ $t("settings.save") }}</a-button>
              <a-button v-if="form.notifier_channel !== 'none'" type="outline" @click="onTest" :loading="testLoading">
                {{ $t("settings.test") }}
              </a-button>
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
import { localizeApiError, showApiError } from "@/api";
import { notifierAPI, notifierTestAPI } from "@/api/modules/conf/index";

const { t, locale } = useI18n();
const formRef = ref();
watch(locale, () => formRef.value?.clearValidate());
const emit = defineEmits(["refresh"]);
const data = defineModel() as any;
const { isMobile } = useDevicesSize();
const layoutMode = computed(() => (isMobile.value ? "vertical" : "horizontal"));

interface FieldConfig {
  key: string;
  label: string;
  placeholder: string;
  type?: string;
  required: boolean;
  message?: string;
  validator?: string;
}

interface ChannelConfig {
  value: string;
  label: string;
  disabled: boolean;
  fields: FieldConfig[];
}

interface FormData {
  notifier_channel: string;
  notifier_params: Record<string, string>;
}

const channelConfigs = computed<ChannelConfig[]>(() => [
  {
    value: "none",
    label: t("settings.disable"),
    disabled: false,
    fields: []
  },
  {
    value: "telegram",
    label: "Telegram",
    disabled: false,
    fields: [
      {
        key: "bot_token",
        label: t("settings.botToken"),
        placeholder: t("settings.botTokenPlaceholder"),
        required: true,
        message: t("settings.botTokenRequired")
      },
      {
        key: "chat_id",
        label: t("settings.chatId"),
        placeholder: t("settings.chatPlaceholder"),
        required: true,
        message: t("settings.chatRequired")
      },
      { key: "topic_id", label: t("settings.topicId"), placeholder: t("settings.topicPlaceholder"), required: false }
    ]
  },
  {
    value: "wechat",
    label: t("settings.wechat"),
    disabled: true,
    fields: [
      {
        key: "webhook_url",
        label: t("settings.webhook"),
        placeholder: t("settings.webhookPlaceholder"),
        type: "url",
        required: true,
        message: t("settings.webhookRequired"),
        validator: "url"
      }
    ]
  },
  {
    value: "email",
    label: t("settings.email"),
    disabled: true,
    fields: [
      {
        key: "email",
        label: t("settings.emailAddress"),
        placeholder: t("settings.emailPlaceholder"),
        type: "email",
        required: true,
        message: t("settings.emailRequired"),
        validator: "email"
      },
      {
        key: "smtp_server",
        label: t("settings.smtp"),
        placeholder: t("settings.smtpPlaceholder"),
        required: true,
        message: t("settings.smtpRequired")
      }
    ]
  }
]);

const form = ref<FormData>({
  notifier_channel: "telegram",
  notifier_params: {}
});

const testLoading = ref<boolean>(false);

const currentChannelFields = computed<FieldConfig[]>(
  () => channelConfigs.value.find(config => config.value === form.value.notifier_channel)?.fields || []
);

const currentChannelParamKeys = computed<string[]>(() => currentChannelFields.value.map(field => field.key));

const rules = computed(() => {
  const baseRules: Record<string, any[]> = {
    notifier_channel: [{ required: true, message: t("settings.channelPlaceholder") }]
  };

  currentChannelFields.value.forEach(field => {
    if (field.required) {
      const fieldPath = `notifier_params.${field.key}`;
      const fieldRules: any[] = [{ required: true, message: field.message }];

      if (field.validator === "email") {
        fieldRules.push({ type: "email", message: t("settings.invalidEmail") });
      } else if (field.validator === "url") {
        fieldRules.push({ type: "url", message: t("settings.invalidUrl") });
      }

      baseRules[fieldPath] = fieldRules;
    }
  });

  return baseRules;
});

const initParams = (): Record<string, string> => {
  const params: Record<string, string> = {};
  channelConfigs.value.forEach(config => {
    config.fields.forEach(field => {
      params[field.key] = "";
    });
  });
  return params;
};

const onChannelChange = (): void => {
  form.value.notifier_params = initParams();
};

const onSubmit = async ({ errors }: ArcoDesign.ArcoSubmit): Promise<void> => {
  if (errors) return;

  try {
    const filteredParams: Record<string, string> = {};
    currentChannelParamKeys.value.forEach(key => {
      const value = form.value.notifier_params[key];
      if (value !== undefined && value !== null) {
        filteredParams[key] = String(value);
      }
    });

    const response = await notifierAPI({
      channel: form.value.notifier_channel,
      params: filteredParams
    });

    if (response?.code === 200) {
      Message.success(t("settings.saved"));
      emit("refresh");
    } else {
      Message.error(response?.msg ? localizeApiError(response.msg) : t("settings.saveFailed"));
    }
  } catch (error: any) {
    console.error("配置保存失败:", error);
    showApiError(error, t("settings.saveError"));
  }
};

const onTest = async (): Promise<void> => {
  try {
    testLoading.value = true;

    const filteredParams: Record<string, string> = {};
    currentChannelParamKeys.value.forEach(key => {
      const value = form.value.notifier_params[key];
      if (value !== undefined && value !== null) {
        filteredParams[key] = String(value);
      }
    });

    const response = await notifierTestAPI({
      channel: form.value.notifier_channel,
      params: filteredParams
    });

    if (response?.code === 200 && !response?.msg?.startsWith("发送测试失败：")) {
      Message.success(t("settings.testSent"));
    } else {
      Message.error(response?.msg ? localizeApiError(response.msg) : t("settings.testFailed"));
    }
  } catch (error: any) {
    console.error("推送测试失败:", error);
    showApiError(error, t("settings.testError"));
  } finally {
    testLoading.value = false;
  }
};

watch(
  () => data.value,
  () => {
    if (data.value) {
      form.value.notifier_channel = String(data.value.notifier_channel || "telegram");

      if (data.value.notifier_params) {
        try {
          const params =
            typeof data.value.notifier_params === "string" ? JSON.parse(data.value.notifier_params) : data.value.notifier_params;

          const parsedParams: Record<string, string> = {};
          Object.keys(params).forEach(key => {
            parsedParams[key] = String(params[key] || "");
          });

          form.value.notifier_params = { ...initParams(), ...parsedParams };
        } catch (e) {
          console.error("解析 notifier_params 失败:", e);
          form.value.notifier_params = initParams();
        }
      } else {
        form.value.notifier_params = initParams();
      }
    }
  },
  { immediate: true }
);
</script>

<style lang="scss" scoped>
.row-title {
  font-size: $font-size-title-1;
}
</style>
