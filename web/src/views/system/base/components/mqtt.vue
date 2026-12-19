<template>
  <a-row align="center">
    <a-col :span="24">
      <a-card :title="$t('settings.mqttPublish')">
        <a-alert type="info" style="margin-bottom: 16px">
          {{ $t("settings.mqttHint") }}
          <a-link href="https://github.com/v03413/BEpusdt/blob/main/docs/api/mqtt.md" target="_blank" :hoverable="false">
            {{ $t("settings.docs") }}
          </a-link>
        </a-alert>
        <a-alert type="warning" style="margin-bottom: 16px">
          <template #icon><icon-exclamation-circle-fill /></template>
          <i18n-t keypath="settings.mqttWarning" scope="global">
            <template #protocol><strong>MQTT over TCP</strong></template>
            <template #host
              ><strong>{{ $t("settings.mqttHost") }}</strong></template
            >
            <template #port
              ><strong>{{ $t("settings.mqttPort") }}</strong></template
            >
          </i18n-t>
        </a-alert>
        <a-form
          ref="formRef"
          :model="form"
          :rules="rules"
          :layout="layoutMode"
          auto-label-width
          class="base-setting-form"
          @submit="onSubmit"
        >
          <a-form-item field="mqtt_host" :label="$t('settings.mqttHost')" :extra="$t('settings.mqttHostHint')">
            <a-input v-model="form.mqtt_host" :placeholder="$t('settings.example', { value: '127.0.0.1' })" allow-clear />
          </a-form-item>

          <a-form-item field="mqtt_port" :label="$t('settings.mqttPort')" :extra="$t('settings.mqttPortHint')">
            <a-input v-model="form.mqtt_port" :placeholder="$t('settings.example', { value: '1883' })" allow-clear />
          </a-form-item>

          <a-form-item field="mqtt_user" :label="$t('settings.username')" :extra="$t('settings.mqttUserHint')">
            <a-input v-model="form.mqtt_user" :placeholder="$t('settings.enterUsername')" allow-clear />
          </a-form-item>

          <a-form-item field="mqtt_pass" :label="$t('settings.password')" :extra="$t('settings.mqttPassHint')">
            <a-input-password v-model="form.mqtt_pass" :placeholder="$t('settings.enterPassword')" allow-clear />
          </a-form-item>

          <a-form-item field="mqtt_topic_prefix" :label="$t('settings.topicPrefix')" :extra="$t('settings.topicPrefixHint')">
            <a-input v-model="form.mqtt_topic_prefix" :placeholder="$t('settings.example', { value: 'bepusdt' })" allow-clear />
          </a-form-item>

          <a-form-item field="mqtt_publish_qos" :label="$t('settings.qos')" :extra="$t('settings.qosHint')">
            <a-radio-group v-model="form.mqtt_publish_qos" direction="vertical">
              <a-radio value="0">{{ $t("settings.qosZero") }}</a-radio>
              <a-radio value="1">{{ $t("settings.qosOne") }}</a-radio>
              <a-radio value="2">{{ $t("settings.qosTwo") }}</a-radio>
            </a-radio-group>
          </a-form-item>

          <a-form-item field="mqtt_networks" :label="$t('settings.networks')" :extra="$t('settings.networksHint')">
            <a-checkbox-group v-model="networksSelected" class="mqtt-network-group">
              <a-checkbox value="tron">Tron</a-checkbox>
              <a-checkbox value="bsc">BSC</a-checkbox>
              <a-checkbox value="polygon">Polygon</a-checkbox>
              <a-checkbox value="ethereum">Ethereum</a-checkbox>
              <a-checkbox value="aptos">Aptos</a-checkbox>
              <a-checkbox value="solana">Solana</a-checkbox>
              <a-checkbox value="xlayer">X Layer</a-checkbox>
              <a-checkbox value="plasma">Plasma</a-checkbox>
              <a-checkbox value="arbitrum">Arbitrum</a-checkbox>
              <a-checkbox value="base">Base</a-checkbox>
            </a-checkbox-group>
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

const rules = {
  mqtt_topic_prefix: [
    {
      validator: (value: string, callback: (error?: string) => void) => {
        if (!value) return callback();
        if (!/^[a-zA-Z0-9_/]+$/.test(value)) {
          return callback(t("settings.topicChars"));
        }
        if (value.startsWith("/") || value.endsWith("/")) {
          return callback(t("settings.topicSlash"));
        }
        if (value.includes("//")) {
          return callback(t("settings.topicDoubleSlash"));
        }
        callback();
      }
    }
  ]
};

const form = ref({
  mqtt_host: "",
  mqtt_port: "",
  mqtt_user: "",
  mqtt_pass: "",
  mqtt_publish_qos: "0",
  mqtt_networks: "",
  mqtt_topic_prefix: "bepusdt"
});

const networksSelected = computed({
  get() {
    return form.value.mqtt_networks ? form.value.mqtt_networks.split(",").filter(Boolean) : [];
  },
  set(val: string[]) {
    form.value.mqtt_networks = val.join(",");
  }
});

const onSubmit = async ({ errors }: ArcoDesign.ArcoSubmit) => {
  if (errors) return;

  await setsConfAPI([
    { key: "mqtt_host", value: form.value.mqtt_host },
    { key: "mqtt_port", value: form.value.mqtt_port },
    { key: "mqtt_user", value: form.value.mqtt_user },
    { key: "mqtt_pass", value: form.value.mqtt_pass },
    { key: "mqtt_publish_qos", value: form.value.mqtt_publish_qos },
    { key: "mqtt_networks", value: form.value.mqtt_networks },
    { key: "mqtt_topic_prefix", value: form.value.mqtt_topic_prefix || "bepusdt" }
  ]);

  Message.success(t("settings.saved"));
  emit("refresh");
};

watch(
  () => data.value,
  () => {
    form.value.mqtt_host = data.value.mqtt_host ?? "";
    form.value.mqtt_port = data.value.mqtt_port ?? "";
    form.value.mqtt_user = data.value.mqtt_user ?? "";
    form.value.mqtt_pass = data.value.mqtt_pass ?? "";
    form.value.mqtt_publish_qos = data.value.mqtt_publish_qos ?? "0";
    form.value.mqtt_networks = data.value.mqtt_networks ?? "";
    form.value.mqtt_topic_prefix = data.value.mqtt_topic_prefix ?? "bepusdt";
  }
);
</script>

<style lang="scss" scoped>
.mqtt-network-group {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 10px 12px;
  width: 100%;

  :deep(.arco-checkbox) {
    min-height: 40px;
    margin-right: 0;
    padding: 8px 10px;
    border: 1px solid $color-border-2;
    border-radius: 4px;
    background: $color-fill-1;
    touch-action: manipulation;
  }

  :deep(.arco-checkbox-checked) {
    border-color: $color-primary;
    background: rgba(var(--primary-6), 0.08);
  }

  :deep(.arco-checkbox-label) {
    line-height: 22px;
  }
}
</style>
