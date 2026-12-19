<template>
  <a-row align="center">
    <a-col :span="24">
      <a-card :title="$t('settings.api')">
        <a-alert type="info" style="margin-bottom: 16px">
          <i18n-t keypath="settings.epay" scope="global">
            <template #endpoint><strong>submit.php</strong></template>
            <template #pid><strong>1000</strong></template>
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
          <a-form-item field="api_auth_token" :label="$t('settings.token')" :extra="$t('settings.tokenHint')">
            <a-input-group class="token-input-group">
              <a-input-password v-model="form.api_auth_token" :placeholder="$t('settings.tokenPlaceholder')" readonly />
              <a-button type="primary" @click="handleResetToken">{{ $t("settings.reset") }}</a-button>
            </a-input-group>
          </a-form-item>

          <a-form-item field="api_app_uri" :label="$t('settings.appUri')" :extra="$t('settings.appUriHint')">
            <a-input v-model="form.api_app_uri" placeholder="https://pay.example.com" allow-clear />
          </a-form-item>

          <a-form-item field="payment_checkout" :label="$t('settings.checkout')">
            <template #extra>
              <template v-if="currentCheckout">
                {{ $t("settings.author", { author: currentCheckout.author }) }}. {{ currentCheckout.desc }}
                <a v-if="currentCheckout.link" :href="currentCheckout.link" target="_blank" rel="noopener noreferrer">{{
                  $t("settings.link")
                }}</a>
              </template>
              <span v-else>{{ $t("settings.checkoutPlaceholder") }}</span>
            </template>
            <a-select
              v-model="form.payment_checkout"
              :placeholder="$t('settings.checkoutPlaceholder')"
              :fallback-option="false"
              :loading="checkoutListLoading"
            >
              <a-option v-for="option in localizedCheckouts" :key="option.value" :value="option.value">
                {{ option.label }}
              </a-option>
            </a-select>
          </a-form-item>

          <a-form-item field="payment_support_url" :label="$t('settings.support')" :extra="$t('settings.supportHint')">
            <a-input v-model="form.payment_support_url" placeholder="https://example.com/support" allow-clear />
          </a-form-item>

          <a-form-item field="payment_network_sort" :label="$t('settings.networkOrder')" :extra="$t('settings.networkOrderHint')">
            <div class="network-sort-summary">
              <span class="network-sort-summary-text" :title="networkSortSummary">
                {{ networkSortSummary || $t("settings.noNetworks") }}
              </span>
              <a-button type="primary" size="small" html-type="button" @click="networkSortVisible = true">
                {{ $t("settings.reorder") }}
              </a-button>
            </div>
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

  <a-modal v-model:visible="networkSortVisible" :title="$t('settings.networkOrder')" width="min(560px, 95vw)" :footer="false">
    <div class="network-sort-tip">{{ $t("settings.reorderHint") }}</div>
    <div v-if="networkOrder.length" class="network-sort-list">
      <div v-for="(network, index) in networkOrder" :key="network" class="network-sort-item">
        <span class="network-sort-index">{{ index + 1 }}</span>
        <div class="network-sort-info">
          <span class="network-sort-name">{{ userInfoStore.trade_network[network] || network }}</span>
          <span class="network-sort-key">{{ network }}</span>
        </div>
        <div class="network-sort-actions">
          <a-button
            type="text"
            size="mini"
            shape="circle"
            html-type="button"
            :aria-label="$t('settings.moveUp')"
            :disabled="index === 0"
            @click="moveNetwork(index, -1)"
          >
            <template #icon><icon-up /></template>
          </a-button>
          <a-button
            type="text"
            size="mini"
            shape="circle"
            html-type="button"
            :aria-label="$t('settings.moveDown')"
            :disabled="index === networkOrder.length - 1"
            @click="moveNetwork(index, 1)"
          >
            <template #icon><icon-down /></template>
          </a-button>
        </div>
      </div>
    </div>
    <a-empty v-else :description="$t('settings.noNetworks')" />
  </a-modal>
</template>

<script setup lang="ts">
import { showApiError } from "@/api";
import { useI18n } from "vue-i18n";
import settings from "@/lang/modules/settings";
import { useDevicesSize } from "@/hooks/useDevicesSize";
import { useUserInfoStore } from "@/store/modules/user-info";
import { Message } from "@arco-design/web-vue";
import { setsConfAPI, resetApiAuthToken, checkoutListAPI } from "@/api/modules/conf/index";

const { t, locale } = useI18n();
const formRef = ref();
watch(locale, () => formRef.value?.clearValidate());
const emit = defineEmits(["refresh"]);
const data = defineModel() as any;
const { isMobile } = useDevicesSize();
const userInfoStore = useUserInfoStore();
const layoutMode = computed(() => (isMobile.value ? "vertical" : "horizontal"));

const form = ref({
  api_auth_token: "",
  api_app_uri: "",
  payment_checkout: "",
  payment_support_url: "",
  payment_network_sort: ""
});
const rules = {};
const checkoutList = ref<Array<{ label: string; value: string; author: string; desc: string; link: string }>>([]);
const checkoutListLoading = ref(false);
const networkSortVisible = ref(false);

const normalizePaymentCheckout = (value?: string) => {
  const rawValue = value || "";
  const validValues = checkoutList.value.map(item => item.value);
  if (validValues.length === 0) {
    return rawValue;
  }
  if (validValues.includes(rawValue)) {
    return rawValue;
  }
  if (validValues.includes("official")) {
    return "official";
  }
  return validValues[0] || "";
};

const normalizeNetworkOrder = (value?: string) => {
  const validNetworks = Object.keys(userInfoStore.trade_network || {}).sort();
  const validNetworkSet = new Set(validNetworks);
  const seen = new Set<string>();
  const result: string[] = [];

  for (const network of (value || "").split(",")) {
    const key = network.trim();
    if (!key || !validNetworkSet.has(key) || seen.has(key)) continue;

    seen.add(key);
    result.push(key);
  }

  for (const network of validNetworks) {
    if (!seen.has(network)) result.push(network);
  }

  return result;
};

const networkOrder = computed({
  get: () => normalizeNetworkOrder(form.value.payment_network_sort),
  set: (value: string[]) => {
    form.value.payment_network_sort = value.join(",");
  }
});

const networkSortSummary = computed(() =>
  networkOrder.value.map(network => userInfoStore.trade_network[network] || network).join(" → ")
);

const moveNetwork = (index: number, offset: number) => {
  const targetIndex = index + offset;
  if (targetIndex < 0 || targetIndex >= networkOrder.value.length) return;

  const nextOrder = [...networkOrder.value];
  [nextOrder[index], nextOrder[targetIndex]] = [nextOrder[targetIndex], nextOrder[index]];
  networkOrder.value = nextOrder;
};

const syncFormFromConfig = () => {
  if (!data.value) return;

  form.value.api_auth_token = data.value.api_auth_token || "";
  form.value.api_app_uri = data.value.api_app_uri || "";
  form.value.payment_checkout = normalizePaymentCheckout(data.value.payment_checkout || data.value.payment_template);
  form.value.payment_support_url = data.value.payment_support_url || "";
  form.value.payment_network_sort = data.value.payment_network_sort || "";
};

// 获取收银台模板列表
const fetchCheckoutList = async () => {
  try {
    checkoutListLoading.value = true;
    const res = await checkoutListAPI({});
    if (res.data && typeof res.data === "object") {
      checkoutList.value = Object.entries(res.data).map(([key, template]: [string, any]) => ({
        label: template.name,
        value: key,
        author: template.author,
        desc: template.desc,
        link: template.link
      }));
      syncFormFromConfig();
    }
  } catch (error) {
    showApiError(error, t("settings.checkoutLoadFailed"));
  } finally {
    checkoutListLoading.value = false;
  }
};

// 获取当前选中模板的详细信息
const localizedCheckouts = computed(() =>
  checkoutList.value.map(item => {
    // Only translate built-in strings. External templates can reuse the same identifiers.
    if (item.value === "official") {
      const original = settings["zh-CN"];
      return {
        ...item,
        label: item.label === original.official ? t("settings.official") : item.label,
        author: item.author === original.officialAuthor ? t("settings.officialAuthor") : item.author,
        desc: item.desc === original.officialDesc ? t("settings.officialDesc") : item.desc
      };
    }
    if (item.value === "langge" && item.desc === settings["en-US"].langgeDesc) {
      return { ...item, desc: t("settings.langgeDesc") };
    }
    return item;
  })
);
const currentCheckout = computed(() => localizedCheckouts.value.find(item => item.value === form.value.payment_checkout));

const handleResetToken = async () => {
  try {
    await resetApiAuthToken({});
    Message.success(t("settings.tokenReset"));
    emit("refresh");
  } catch (error) {
    showApiError(error, t("settings.tokenResetFailed"));
  }
};

const onSubmit = async ({ errors }: ArcoDesign.ArcoSubmit) => {
  if (errors) return;

  form.value.payment_checkout = normalizePaymentCheckout(form.value.payment_checkout);
  form.value.payment_network_sort = networkOrder.value.join(",");

  await setsConfAPI([
    {
      key: "api_app_uri",
      value: form.value.api_app_uri
    },
    {
      key: "payment_checkout",
      value: form.value.payment_checkout
    },
    {
      key: "payment_support_url",
      value: form.value.payment_support_url
    },
    {
      key: "payment_network_sort",
      value: form.value.payment_network_sort
    }
  ]);

  Message.success(t("settings.saved"));

  emit("refresh");
};

watch(() => data.value, syncFormFromConfig, { immediate: true });

// 组件挂载时获取模板列表
onMounted(() => {
  fetchCheckoutList();
});
</script>

<style lang="scss" scoped>
.row-title {
  font-size: $font-size-title-1;
}

.token-input-group {
  width: 100%;
  min-width: 0;

  :deep(.arco-input-wrapper) {
    flex: 1;
    min-width: 0;
  }

  :deep(.arco-btn) {
    flex-shrink: 0;
  }
}

.network-sort-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

.network-sort-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  width: 100%;
  min-width: 0;
}

.network-sort-summary-text {
  flex: 1 1 180px;
  min-width: 0;
  color: var(--color-text-2);
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.network-sort-tip {
  margin-bottom: 16px;
  color: var(--color-text-3);
  font-size: 13px;
}

.network-sort-item {
  box-sizing: border-box;
  display: flex;
  gap: 10px;
  align-items: center;
  width: 100%;
  min-height: 40px;
  padding: 4px 6px 4px 10px;
  border: 1px solid var(--color-border-2);
  border-radius: 4px;
  background: var(--color-fill-1);
}

.network-sort-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  color: rgb(var(--primary-6));
  font-size: 11px;
  background: rgba(var(--primary-6), 0.12);
  border-radius: 50%;
}

.network-sort-info {
  display: flex;
  flex: 1;
  gap: 8px;
  align-items: baseline;
  min-width: 0;
}

.network-sort-name {
  font-weight: 500;
  overflow-wrap: anywhere;
}

.network-sort-key {
  color: var(--color-text-3);
  font-size: 12px;
}

.network-sort-actions {
  display: inline-flex;
  gap: 0;
}

.network-sort-actions :deep(.arco-btn-size-mini) {
  width: 24px;
  height: 24px;
  padding: 0;
  font-size: 12px;
}

@media (max-width: 480px) {
  .network-sort-key {
    display: none;
  }
}
</style>
