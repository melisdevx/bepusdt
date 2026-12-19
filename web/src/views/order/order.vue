<template>
  <div class="snow-page">
    <div class="snow-inner">
      <a-form ref="formRef" layout="vertical" :model="formData.form">
        <a-row :gutter="16">
          <a-col :xs="24" :sm="24" :md="12" :lg="8">
            <a-form-item field="order_id" :label="$t('orders.merchantOrder')">
              <a-input v-model="formData.form.order_id" :placeholder="$t('orders.merchantOrderHint')" allow-clear />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :sm="24" :md="12" :lg="8">
            <a-form-item field="trade_type" :label="$t('orders.method')">
              <a-select v-model="formData.form.trade_type" :placeholder="$t('orders.methodHint')" allow-clear allow-search>
                <a-option v-for="item in tradeTypeOptions" :key="item.value" :value="item.value">
                  {{ item.label }}
                </a-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :xs="24" :sm="24" :md="12" :lg="8">
            <a-form-item field="status" :label="$t('orders.status')">
              <a-select v-model="formData.form.status" :placeholder="$t('orders.statusHint')" allow-clear>
                <a-option v-for="item in statusOptions" :key="item.value" :value="item.value">
                  {{ item.label }}
                </a-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16" v-if="formData.search">
          <a-col :xs="24" :sm="12" :xl="6">
            <a-form-item field="trade_id" :label="$t('orders.paymentId')">
              <a-input v-model="formData.form.trade_id" :placeholder="$t('orders.paymentIdHint')" allow-clear />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :sm="12" :xl="6">
            <a-form-item field="address" :label="$t('orders.walletAddress')">
              <a-input v-model="formData.form.address" :placeholder="$t('orders.walletAddressHint')" allow-clear />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :sm="24" :xl="12">
            <a-form-item field="createTime" :label="$t('orders.createdAt')">
              <a-range-picker
                v-model="formData.form.createTime"
                show-time
                format="YYYY-MM-DD HH:mm:ss"
                class="date-range-input"
                :trigger-props="{ contentClass: 'date-range-panel' }"
              />
            </a-form-item>
          </a-col>
        </a-row>
        <a-space class="search-btn" wrap>
          <a-button type="primary" @click="getOrderList">
            <template #icon><icon-search /></template>
            {{ $t("orders.search") }}
          </a-button>
          <a-button @click="onReset">
            <template #icon><icon-refresh /></template>
            {{ $t("orders.reset") }}
          </a-button>
          <a-popconfirm
            :content="batchDelConfirm"
            :ok-text="$t('orders.delete')"
            :content-style="{ maxWidth: '95vw' }"
            type="warning"
            @ok="onBatchDelete"
          >
            <a-button v-show="selectedKeys.length > 0" type="primary" status="danger">
              <template #icon><icon-delete /></template>
              {{ $t("orders.delete") }}
            </a-button>
          </a-popconfirm>
          <a-button type="text" @click="formData.search = !formData.search">
            {{ formData.search ? $t("orders.collapse") : $t("orders.expand") }}
            <icon-down :class="{ 'rotate-icon': formData.search }" />
          </a-button>
        </a-space>
      </a-form>

      <a-table
        row-key="id"
        size="small"
        :bordered="{ cell: true }"
        :scroll="{ x: '100%', y: '100%', minWidth: isMobile ? 0 : 1000 }"
        :loading="loading"
        :columns="isMobile ? [{ title: t('orders.overview'), slotName: 'optional' }] : columns"
        :data="data"
        v-model:selectedKeys="selectedKeys"
        :row-selection="orderSelection"
        :pagination="pagination"
        @page-change="pageChange"
        @page-size-change="pageSizeChange"
      >
        <template #wallet="{ record }">
          <a-tooltip v-if="record.address" :content="record.address" position="top">
            <span class="wallet-name">
              {{ record.wallet?.name || record.channel?.name || (record.address ? `${record.address.slice(-8)}` : "--") }}
            </span>
          </a-tooltip>
          <span v-else>—</span>
        </template>

        <template #method="{ record }">
          {{ userStores.trade_type[record.trade_type] || record.trade_type || $t("orders.noMethod") }}
        </template>

        <template #amount="{ record }">
          <span v-if="!record.trade_type && !Number(record.amount)">—</span>
          <span v-else>
            {{ record.amount }}
            <a-tag size="mini" :color="getCryptoColor(record.crypto)" bordered style="margin-left: 4px">{{
              record.crypto
            }}</a-tag>
          </span>
        </template>

        <template #money="{ record }">
          <span>
            {{ record.money }}
            <a-tag size="mini" color="arcoblue" style="margin-left: 4px">{{ record.fiat }}</a-tag>
          </span>
        </template>

        <template #status="{ record }">
          <a-tag size="small" :color="getStatusColor(record.status)">
            {{ getStatusText(record.status) }}
          </a-tag>
        </template>

        <template #notify_state="{ record }">
          <a-tag v-if="record.status !== 2" size="small" color="gray">—</a-tag>
          <a-tag v-else-if="record.notify_state === 1" size="small" color="blue">{{ $t("orders.success") }}</a-tag>
          <a-tag v-else-if="record.notify_num" size="small" color="red">{{ $t("orders.failure") }}</a-tag>
          <a-tag v-else size="small" color="gray">{{ $t("orders.notificationPending") }}</a-tag>
        </template>

        <!-- 不常用的操作优先放置在详情页，尽量保持第一视角的干净整洁 -->
        <template #optional="{ record }">
          <div v-if="isMobile" class="order-summary">
            <strong>{{ record.order_id }}</strong>
            <span>#{{ record.id }} · {{ record.created_at }}</span>
            <span>{{ record.money }} {{ record.fiat }}</span>
            <span>{{ userStores.trade_type[record.trade_type] || record.trade_type || $t("orders.noMethod") }}</span>
            <span v-if="record.trade_type || Number(record.amount)">
              {{ $t("orders.cryptoAmount") }}<br />{{ record.amount }} {{ record.crypto }}
            </span>
            <span v-if="record.wallet?.name || record.channel?.name || record.address">
              {{ $t("orders.wallet") }} · {{ record.wallet?.name || record.channel?.name || record.address }}
            </span>
            <a-tag size="small" :color="getStatusColor(record.status)">{{ getStatusText(record.status) }}</a-tag>
            <span v-if="record.status === 2">
              {{ $t("orders.callback") }} ·
              {{
                record.notify_state === 1
                  ? $t("orders.success")
                  : record.notify_num
                    ? $t("orders.failure")
                    : $t("orders.notificationPending")
              }}
            </span>
          </div>
          <a-space wrap :size="6">
            <a-button size="mini" type="primary" @click="showDetail(record)">{{ $t("orders.details") }}</a-button>
            <a-button
              size="mini"
              type="primary"
              status="warning"
              :disabled="!canManualPaid(record)"
              @click="showPaidModal(record)"
            >
              {{ $t("orders.markPaid") }}
            </a-button>
          </a-space>
        </template>
      </a-table>
    </div>
  </div>

  <DetailModal :visible="detailVisible" :detailData="detailData" @close="closeDetail" @refresh="getOrderList" />

  <!-- 补单弹窗 -->
  <a-modal
    v-model:visible="paidModalVisible"
    :title="$t('orders.markPaidTitle')"
    @ok="confirmPaid"
    @cancel="closePaidModal"
    :ok-text="$t('orders.markPaidConfirm')"
    :cancel-text="$t('orders.cancel')"
    :width="paidDialogWidth"
    :mask-closable="false"
  >
    <div class="paid-modal-content">
      <a-alert type="warning" style="margin-bottom: 20px">
        <template #icon>
          <icon-exclamation-circle-fill />
        </template>
        <div style="font-weight: 500">{{ $t("orders.warning") }}</div>
        <div style="font-size: 13px; margin-top: 4px; color: var(--color-text-2)">
          {{ $t("orders.markPaidWarning") }}
        </div>
      </a-alert>

      <a-form :model="paidForm" layout="vertical">
        <a-form-item field="ref_hash" :label="$t('orders.hash')" :rules="[{ maxLength: 200, message: $t('orders.hashLength') }]">
          <a-input v-model="paidForm.ref_hash" :placeholder="$t('orders.hashHint')" allow-clear>
            <template #prefix>
              <icon-link />
            </template>
          </a-input>
          <template #extra>
            <div style="font-size: 12px; color: var(--color-text-2); margin-top: 4px">{{ $t("orders.hashHelp") }}</div>
          </template>
        </a-form-item>
      </a-form>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { showApiError } from "@/api";
import { useI18n } from "vue-i18n";
import { listAPI, paidAPI, delOrderApi } from "@/api/modules/order/index";
import { List, FormData, Pagination, useOrderStatus } from "./config";
import { Notification } from "@arco-design/web-vue";
import { useUserInfoStore } from "@/store/modules/user-info";
import DetailModal from "./components/detail.vue";
import { useOrderDetail } from "./detail";
import { getCryptoColor } from "@/views/rate/common";
import { useDevicesSize } from "@/hooks/useDevicesSize";
import { useLayoutModel } from "@/hooks/useLayoutModel";

const { t, locale } = useI18n();
const userStores = useUserInfoStore();
const { detailVisible, detailData, showDetail, closeDetail } = useOrderDetail();
const { isMobile } = useDevicesSize();
const { dialogWidth, tableFixed } = useLayoutModel();
const paidDialogWidth = computed(() => dialogWidth("500px"));
const tradeTypeOptions = computed(() => Object.entries(userStores.trade_type).map(([value, label]) => ({ value, label })));

const { getStatusColor, getStatusText, statusOptions } = useOrderStatus();

const formData = reactive<FormData>({
  form: {
    order_id: "",
    trade_id: "",
    trade_type: "",
    address: "",
    status: undefined,
    createTime: []
  },
  search: false
});
const selectedKeys = ref<string[]>([]);
const orderSelection = reactive({
  type: "checkbox",
  showCheckedAll: true,
  onlyCurrent: false
});
const batchDelConfirm = computed(() => t("orders.confirmBatchDelete", { count: selectedKeys.value.length }));
const loading = ref(false);
const data = reactive<List[]>([]);
const pagination = ref<Pagination>({
  showPageSize: true,
  showTotal: true,
  current: 1,
  pageSize: 10,
  total: 10
});

const columns = computed(() => [
  { title: "ID", align: "center", dataIndex: "id", width: 80 },
  { title: t("orders.merchantOrder"), align: "center", dataIndex: "order_id", width: 220, ellipsis: true, tooltip: true },
  {
    title: t("orders.method"),
    align: "center",
    dataIndex: "trade_type",
    slotName: "method",
    width: locale.value === "zh-CN" ? 120 : 155
  },
  { title: t("orders.cryptoAmount"), align: "center", dataIndex: "amount", slotName: "amount", width: 150 },
  { title: t("orders.fiatAmount"), align: "center", dataIndex: "money", slotName: "money", width: 150 },
  { title: t("orders.wallet"), align: "center", dataIndex: "wallet.name", slotName: "wallet", width: 150, ellipsis: true },
  {
    title: t("orders.status"),
    dataIndex: "status",
    align: "center",
    slotName: "status",
    width: locale.value === "zh-CN" ? 100 : 205
  },
  {
    title: t("orders.callback"),
    dataIndex: "notify_state",
    align: "center",
    slotName: "notify_state",
    width: locale.value === "zh-CN" ? 100 : 155
  },
  { title: t("orders.createdAt"), dataIndex: "created_at", align: "center", width: 160 },
  {
    title: t("orders.actions"),
    slotName: "optional",
    align: "center",
    fixed: tableFixed.value,
    width: locale.value === "zh-CN" ? 150 : 248
  }
]);

const pageChange = (page: number) => {
  pagination.value.current = page;
  getOrderList();
};

const pageSizeChange = (pageSize: number) => {
  pagination.value.pageSize = pageSize;
  getOrderList();
};

const onReset = () => {
  formData.form = {
    order_id: "",
    trade_id: "",
    trade_type: "",
    address: "",
    status: undefined,
    createTime: []
  };
  getOrderList();
};

const getOrderList = async () => {
  try {
    loading.value = true;

    const params: any = {
      page: pagination.value.current,
      size: pagination.value.pageSize,
      sort: "desc",
      keyword: "",
      order_id: formData.form.order_id,
      trade_id: formData.form.trade_id,
      address: formData.form.address,
      trade_type: formData.form.trade_type
    };

    // 添加状态筛选
    if (formData.form.status !== undefined) {
      params.status = formData.form.status;
    }

    // 添加时间范围筛选
    if (formData.form.createTime && formData.form.createTime.length === 2) {
      params.start_at = formData.form.createTime[0];
      params.end_at = formData.form.createTime[1];
    }

    const res = await listAPI(params);

    data.length = 0;
    data.push(...res.data);
    pagination.value.total = res.total;
  } finally {
    loading.value = false;
  }
};

const paidModalVisible = ref(false);
const paidForm = reactive({
  ref_hash: "",
  recordId: 0
});

const canManualPaid = (record: List) => record.status !== 2 && record.status !== 4;

const showPaidModal = (record: List) => {
  if (!canManualPaid(record)) return;

  paidForm.recordId = record.id;
  paidForm.ref_hash = "";
  paidModalVisible.value = true;
};

const closePaidModal = () => {
  paidModalVisible.value = false;
  paidForm.ref_hash = "";
  paidForm.recordId = 0;
};

const confirmPaid = async () => {
  try {
    await paidAPI({
      id: paidForm.recordId,
      ref_hash: paidForm.ref_hash || "" // 确保空时传递空字符串
    });
    closePaidModal();
    getOrderList();
    Notification.success(t("orders.markedPaid"));
  } catch (error) {
    showApiError(error);
  }
};
const onBatchDelete = async () => {
  try {
    await delOrderApi({ ids: selectedKeys.value });
    pagination.value.current = 1;
    getOrderList();
    Notification.success(t("orders.deleted"));
    selectedKeys.value = [];
  } catch (error) {
    showApiError(error);
  }
};

getOrderList();
</script>

<style lang="scss" scoped>
.rotate-icon {
  transform: rotate(180deg);
  transition: transform 0.3s;
}

.search-btn {
  margin-bottom: 20px;
}

.order-summary {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  margin-block: 6px 10px;
  overflow-wrap: anywhere;
  line-height: 1.45;
}

.wallet-name {
  cursor: help;
  color: $color-link;

  &:hover {
    text-decoration: underline;
  }
}

// 在 style 标签中添加
.paid-modal-content {
  padding: 4px 0;

  :deep(.arco-alert) {
    border-radius: 6px;
  }

  :deep(.arco-form-item-label-col) {
    font-weight: 500;
    color: $color-text-1;
  }

  :deep(.arco-input-wrapper) {
    &:hover {
      border-color: $color-primary;
    }
  }
}
</style>
