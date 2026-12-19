<template>
  <div class="snow-page">
    <div class="snow-inner">
      <a-form ref="formRef" layout="vertical" :model="formData.form">
        <a-row :gutter="16">
          <a-col :xs="24" :sm="12" :xxl="6">
            <a-form-item field="fiat" :label="$t('rates.fiat')">
              <a-select v-model="formData.form.fiat" :placeholder="$t('rates.selectFiat')" allow-clear allow-search>
                <a-option v-for="item in tradeFiatOptions" :key="item.value" :value="item.value">
                  {{ item.value }}
                </a-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :xs="24" :sm="12" :xxl="6">
            <a-form-item field="crypto" :label="$t('rates.crypto')">
              <a-select v-model="formData.form.crypto" :placeholder="$t('rates.selectCrypto')" allow-clear allow-search>
                <a-option v-for="item in tradeCryptoOptions" :key="item.value" :value="item.value">
                  {{ item.value }}
                </a-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :xs="24" :sm="24" :xxl="12">
            <a-form-item field="datetime" :label="$t('rates.syncedAt')">
              <a-range-picker
                v-model="formData.form.datetime"
                :placeholder="[$t('rates.start'), $t('rates.end')]"
                show-time
                format="YYYY-MM-DD HH:mm"
                class="date-range-input"
                :trigger-props="{ contentClass: 'date-range-panel' }"
                allow-clear
              />
            </a-form-item>
          </a-col>
        </a-row>
        <a-space class="search-btn" wrap>
          <a-button type="primary" @click="getCommonTableList">
            <template #icon><icon-search /></template>
            {{ $t("rates.search") }}
          </a-button>
          <a-button @click="onReset">
            <template #icon><icon-refresh /></template>
            {{ $t("rates.reset") }}
          </a-button>
          <a-button type="primary" status="success" @click="onSync">
            <template #icon><icon-loop /></template>
            {{ $t("rates.syncNow") }}
          </a-button>
        </a-space>
      </a-form>
      <a-divider :margin="10" />
      <a-table
        row-key="key"
        size="medium"
        :bordered="{ cell: true }"
        :scroll="{ x: '100%', y: 600 }"
        :loading="loading"
        :columns="columns"
        :data="data"
        v-model:selectedKeys="selectedKeys"
        :pagination="pagination"
        @page-change="pageChange"
        @page-size-change="pageSizeChange"
      >
        <template #fiat="{ record }">
          <span class="fiat-display">
            {{ getFiatFlag(record.fiat) }} <strong>{{ record.fiat }}</strong>
          </span>
        </template>
        <template #crypto="{ record }">
          <a-tag :color="getCryptoColor(record.crypto)" bordered>
            {{ record.crypto }}
          </a-tag>
        </template>
      </a-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { showApiError } from "@/api";
import { useI18n } from "vue-i18n";
import { getRateListAPI, onSyncAPI } from "@/api/modules/rate/index";
import { List, FormData, Pagination } from "./list";
import { useUserInfoStore } from "@/store/modules/user-info";
import { getFiatFlag, getCryptoColor } from "@/views/rate/common";
import { Message } from "@arco-design/web-vue";

const { t } = useI18n();
const userStores = useUserInfoStore();
const tradeCryptoOptions = computed(() =>
  Object.keys(userStores.trade_crypto ?? {}).map((crypto: string) => ({ value: crypto, label: crypto }))
);
const tradeFiatOptions = computed(() =>
  Object.keys(userStores.trade_fiat ?? {}).map((fiat: string) => ({ value: fiat, label: fiat }))
);

const formData = reactive<FormData>({
  form: { fiat: "", crypto: "", datetime: [] },
  search: false
});

const selectedKeys = ref<string[]>([]);
const pagination = ref<Pagination>({
  showPageSize: true,
  showTotal: true,
  current: 1,
  pageSize: 10,
  total: 10
});

const loading = ref(false);
const data = reactive<List[]>([]);

const columns = computed(() => [
  { title: t("rates.fiat"), align: "center", dataIndex: "fiat", width: 128, slotName: "fiat" },
  { title: t("rates.crypto"), align: "center", dataIndex: "crypto", width: 128, slotName: "crypto" },
  { title: t("rates.orderRate"), align: "center", dataIndex: "rate", width: 144 },
  { title: t("rates.baseRate"), dataIndex: "raw_rate", align: "center", slotName: "raw_rate", width: 144 },
  { title: t("rates.syncedAt"), dataIndex: "created_at", align: "center", slotName: "created_at", width: 178 }
]);

const getCommonTableList = async () => {
  try {
    loading.value = true;
    const res = await getRateListAPI({
      page: pagination.value.current,
      size: pagination.value.pageSize,
      sort: "desc",
      keyword: "",
      fiat: formData.form.fiat,
      crypto: formData.form.crypto,
      datetime: formData.form.datetime,
      status: 99
    });

    data.length = 0;
    data.push(...res.data);
    pagination.value.total = res.total;
  } finally {
    loading.value = false;
  }
};

const onSync = async () => {
  try {
    await onSyncAPI({});
    Message.success(t("rates.synced"));
    getCommonTableList();
  } catch (error) {
    console.error("同步失败:", error);
    showApiError(error, t("rates.syncFailed"));
  }
};

const onReset = () => {
  formData.form = { fiat: "", crypto: "", datetime: [] };
  getCommonTableList();
};

const pageChange = (page: number) => {
  pagination.value.current = page;
  getCommonTableList();
};

const pageSizeChange = (pageSize: number) => {
  pagination.value.pageSize = pageSize;
  getCommonTableList();
};

getCommonTableList();
</script>

<style lang="scss" scoped>
.search-btn {
  margin-bottom: 8px;
}

.snow-inner :deep(.arco-table-cell) {
  padding: 8px 6px;
  word-break: normal;
  overflow-wrap: anywhere;
}

.fiat-display {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
</style>
