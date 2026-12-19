<template>
  <div class="snow-page">
    <div ref="walletContainer" class="snow-inner">
      <a-form :layout="formLayout" auto-label-width :model="formData.form">
        <a-row :gutter="16">
          <a-col :xs="24" :sm="24" :md="12">
            <a-form-item field="name" :label="t('wallets.name')">
              <a-input v-model="formData.form.name" :placeholder="t('wallets.searchName')" allow-clear />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :sm="24" :md="12">
            <a-form-item field="address" :label="t('wallets.address')">
              <a-input v-model="formData.form.address" :placeholder="t('wallets.enterAddress')" allow-clear />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :sm="24" :md="12">
            <a-form-item field="trade_type" :label="t('wallets.method')">
              <a-select v-model="formData.form.trade_type" :placeholder="t('wallets.selectMethod')" allow-clear allow-search>
                <a-option v-for="item in tradeTypeOptions" :key="item.value" :value="item.value">
                  {{ item.label }}
                </a-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :xs="24" :sm="24" :md="12">
            <a-space class="search-btn" wrap>
              <a-button type="primary" @click="getCommonTableList">
                <template #icon><icon-search /></template>
                {{ t("wallets.search") }}
              </a-button>
              <a-button @click="onReset">
                <template #icon><icon-refresh /></template>
                {{ t("wallets.reset") }}
              </a-button>
              <a-button type="primary" status="success" @click="onAdd">
                <template #icon><icon-plus /></template>
                {{ t("wallets.add") }}
              </a-button>
            </a-space>
          </a-col>
        </a-row>
      </a-form>

      <a-table
        row-key="id"
        size="small"
        :bordered="{ cell: true }"
        :scroll="{ x: '100%', y: '100%' }"
        :loading="loading"
        :show-header="!compact"
        :columns="compact ? [{ slotName: 'optional', align: 'center' }] : columns"
        :data="data"
        v-model:selectedKeys="selectedKeys"
        :pagination="pagination"
        @page-change="pageChange"
        @page-size-change="pageSizeChange"
      >
        <template #address="{ record }">
          <a-typography-text copyable class="address-text">{{ record.address }}</a-typography-text>
        </template>

        <template #status="{ record }">
          <a-tag size="small" :color="record.status === 1 ? 'green' : 'red'">
            {{ record.status === 1 ? t("wallets.enabled") : t("wallets.disabled") }}
          </a-tag>
        </template>

        <template #other_notify="{ record }">
          <a-tag size="small" :color="record.other_notify === 1 ? 'arcoblue' : 'gray'">
            {{ record.other_notify === 1 ? t("wallets.on") : t("wallets.off") }}
          </a-tag>
        </template>

        <template #optional="{ record }">
          <div v-if="compact" class="wallet-summary">
            <div>
              <strong>{{ record.name }}</strong>
              <div>#{{ record.id }} · {{ record.trade_type }}</div>
              <a-typography-text class="address-text" copyable>{{ record.address }}</a-typography-text>
            </div>
            <div>
              <div class="wallet-state">
                {{ t("wallets.receiving") }}
                <a-tag size="small" :color="record.status === 1 ? 'green' : 'red'">
                  {{ record.status === 1 ? t("wallets.enabled") : t("wallets.disabled") }}
                </a-tag>
              </div>
              <div class="wallet-state">
                {{ t("wallets.notifications") }}
                <a-tag size="small" :color="record.other_notify === 1 ? 'arcoblue' : 'gray'">
                  {{ record.other_notify === 1 ? t("wallets.on") : t("wallets.off") }}
                </a-tag>
              </div>
            </div>
          </div>
          <a-space class="wallet-actions" :size="6" wrap>
            <a-button size="mini" type="primary" @click="showDetail(record)">{{ t("wallets.details") }}</a-button>
            <a-button size="mini" @click="onMod(record)">{{ t("wallets.modify") }}</a-button>
            <a-popconfirm
              :content="t('wallets.confirmDelete')"
              :ok-text="t('wallets.delete')"
              type="warning"
              @ok="onDelete(record)"
            >
              <a-button size="mini" type="primary" status="danger">{{ t("wallets.delete") }}</a-button>
            </a-popconfirm>
          </a-space>
        </template>
      </a-table>
    </div>
  </div>

  <!-- 新增钱包对话框 -->
  <a-modal
    :width="formDialogWidth"
    v-model:visible="open"
    :ok-text="t('wallets.confirmAdd')"
    :on-before-ok="addWallet"
    @close="afterClose"
  >
    <template #title>{{ t("wallets.add") }}</template>
    <a-form ref="formRef" auto-label-width :layout="formLayout" :rules="rules" :model="addFrom">
      <a-form-item field="name" :label="t('wallets.name')" validate-trigger="blur">
        <a-input v-model="addFrom.name" :placeholder="t('wallets.enterName')" allow-clear />
      </a-form-item>
      <a-form-item field="address" :label="t('wallets.address')" validate-trigger="blur">
        <a-input v-model="addFrom.address" :placeholder="t('wallets.enterAddress')" allow-clear />
      </a-form-item>
      <a-form-item
        field="trade_type"
        :label="t('wallets.method')"
        :rules="[{ required: true, message: t('wallets.methodRequired') }]"
      >
        <a-select v-model="addFrom.trade_type" :placeholder="t('wallets.select')" allow-clear allow-search>
          <a-option v-for="item in tradeTypeOptions" :key="item.value" :value="item.value">
            {{ item.label }}
          </a-option>
        </a-select>
      </a-form-item>
      <a-form-item field="other_notify" :label="t('wallets.notifications')">
        <a-select v-model="addFrom.other_notify" :placeholder="t('wallets.select')" allow-clear>
          <a-option :value="0">{{ t("wallets.off") }}</a-option>
          <a-option :value="1">{{ t("wallets.on") }}</a-option>
        </a-select>
        <template #extra>
          <span class="notify-hint">⚠ {{ t("wallets.notifyHint") }}</span>
        </template>
      </a-form-item>
      <a-form-item field="remark" :label="t('wallets.remark')" validate-trigger="blur">
        <a-textarea v-model="addFrom.remark" :placeholder="t('wallets.enterRemark')" allow-clear />
      </a-form-item>
    </a-form>
  </a-modal>

  <!-- 修改钱包对话框 -->
  <a-modal
    :width="formDialogWidth"
    v-model:visible="modOpen"
    :ok-text="t('wallets.save')"
    :on-before-ok="modWallet"
    @close="afterModClose"
  >
    <template #title>{{ t("wallets.edit") }}</template>
    <a-form ref="modFormRef" auto-label-width :layout="formLayout" :rules="rules" :model="modFrom">
      <a-form-item field="name" :label="t('wallets.name')" validate-trigger="blur">
        <a-input v-model="modFrom.name" :placeholder="t('wallets.enterName')" allow-clear />
      </a-form-item>
      <a-form-item field="address" :label="t('wallets.address')" validate-trigger="blur">
        <a-input v-model="modFrom.address" :placeholder="t('wallets.enterAddress')" allow-clear />
      </a-form-item>
      <a-form-item
        field="trade_type"
        :label="t('wallets.method')"
        :rules="[{ required: true, message: t('wallets.methodRequired') }]"
      >
        <a-select v-model="modFrom.trade_type" :placeholder="t('wallets.select')" allow-clear allow-search>
          <a-option v-for="item in tradeTypeOptions" :key="item.value" :value="item.value">
            {{ item.label }}
          </a-option>
        </a-select>
      </a-form-item>
      <a-form-item field="status" :label="t('wallets.receiving')">
        <a-select v-model="modFrom.status" :placeholder="t('wallets.select')" allow-clear>
          <a-option :value="1">{{ t("wallets.enabled") }}</a-option>
          <a-option :value="0">{{ t("wallets.disabled") }}</a-option>
        </a-select>
      </a-form-item>
      <a-form-item field="other_notify" :label="t('wallets.notifications')">
        <a-select v-model="modFrom.other_notify" :placeholder="t('wallets.select')" allow-clear>
          <a-option :value="0">{{ t("wallets.off") }}</a-option>
          <a-option :value="1">{{ t("wallets.on") }}</a-option>
        </a-select>
        <template #extra>
          <span class="notify-hint">⚠ {{ t("wallets.notifyHint") }}</span>
        </template>
      </a-form-item>
      <a-form-item field="remark" :label="t('wallets.remark')" validate-trigger="blur">
        <a-textarea v-model="modFrom.remark" :placeholder="t('wallets.enterRemark')" allow-clear />
      </a-form-item>
    </a-form>
  </a-modal>

  <!-- 详情对话框 -->
  <a-modal :width="detailDialogWidth" v-model:visible="detailVisible" @close="closeDetail" :footer="false" unmount-on-close>
    <template #title>
      <div class="detail-modal-title">
        <icon-star />
        <span>{{ t("wallets.walletDetails") }}</span>
      </div>
    </template>

    <div class="detail-content">
      <a-card class="detail-card" :title="t('wallets.basicInfo')" :bordered="false">
        <template #extra>
          <a-tag size="medium" :color="detailData.status === 1 ? 'green' : 'red'" class="status-tag">
            <icon-check-circle v-if="detailData.status === 1" />
            <icon-close-circle v-else />
            {{ detailData.status === 1 ? t("wallets.active") : t("wallets.inactive") }}
          </a-tag>
        </template>

        <a-row :gutter="24">
          <a-col :xs="24" :sm="24" :md="12">
            <div class="detail-item">
              <div class="detail-label">
                <icon-idcard />
                <span>{{ t("wallets.id") }}</span>
              </div>
              <div class="detail-value">{{ detailData.id }}</div>
            </div>
          </a-col>
          <a-col :xs="24" :sm="24" :md="12">
            <div class="detail-item">
              <div class="detail-label">
                <icon-user />
                <span>{{ t("wallets.name") }}</span>
              </div>
              <div class="detail-value">{{ detailData.name }}</div>
            </div>
          </a-col>
        </a-row>

        <a-row :gutter="24">
          <a-col :xs="24" :sm="24" :md="24">
            <div class="detail-item">
              <div class="detail-label">
                <icon-location />
                <span>{{ t("wallets.address") }}</span>
              </div>
              <div class="detail-value address-value">
                <a-typography-text copyable>{{ detailData.address }}</a-typography-text>
              </div>
            </div>
          </a-col>
        </a-row>

        <a-row :gutter="24">
          <a-col :xs="24" :sm="24" :md="12">
            <div class="detail-item">
              <div class="detail-label">
                <icon-swap />
                <span>{{ t("wallets.method") }}</span>
              </div>
              <div class="detail-value">
                <a-tag color="blue">{{ detailData.trade_type }}</a-tag>
              </div>
            </div>
          </a-col>
          <a-col :xs="24" :sm="24" :md="12">
            <div class="detail-item">
              <div class="detail-label">
                <icon-notification />
                <span>{{ t("wallets.monitoring") }}</span>
              </div>
              <div class="detail-value">
                <a-tag class="status-tag" :color="detailData.other_notify === 1 ? 'arcoblue' : 'gray'">
                  <icon-eye v-if="detailData.other_notify === 1" />
                  <icon-eye-invisible v-else />
                  {{ detailData.other_notify === 1 ? t("wallets.monitoringOn") : t("wallets.monitoringOff") }}
                </a-tag>
              </div>
            </div>
          </a-col>
        </a-row>
      </a-card>

      <a-card class="detail-card" :title="t('wallets.remark')" :bordered="false" v-if="detailData.remark">
        <div class="remark-content">
          <icon-message />
          <span>{{ detailData.remark }}</span>
        </div>
      </a-card>

      <a-card
        class="detail-card"
        :title="t('wallets.dates')"
        :bordered="false"
        v-if="detailData.created_at || detailData.updated_at"
      >
        <a-row :gutter="24">
          <a-col :xs="24" :sm="24" :md="12" v-if="detailData.created_at">
            <div class="detail-item">
              <div class="detail-label">
                <icon-plus-circle />
                <span>{{ t("wallets.createdAt") }}</span>
              </div>
              <div class="detail-value">{{ detailData.created_at }}</div>
            </div>
          </a-col>
          <a-col :xs="24" :sm="24" :md="12" v-if="detailData.updated_at">
            <div class="detail-item">
              <div class="detail-label">
                <icon-edit />
                <span>{{ t("wallets.updatedAt") }}</span>
              </div>
              <div class="detail-value">{{ detailData.updated_at }}</div>
            </div>
          </a-col>
        </a-row>
      </a-card>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { getWalletListAPI, delWalletAPI, addWalletAPI, modWalletAPI } from "@/api/modules/wallet/index";
import { List, FormData, Pagination, AddForm, ModForm } from "./config";
import { showApiError } from "@/api";
import { useI18n } from "vue-i18n";
import { useElementSize } from "@vueuse/core";
import { Notification } from "@arco-design/web-vue";
import { useUserInfoStore } from "@/store/modules/user-info";
import { useWalletDetail } from "./detail";
import { useLayoutModel } from "@/hooks/useLayoutModel";

const { t } = useI18n();
const userStores = useUserInfoStore();
const { detailVisible, detailData, showDetail, closeDetail } = useWalletDetail();
const { dialogWidth, formLayout, tableFixed } = useLayoutModel();
const formDialogWidth = computed(() => dialogWidth("560px"));
const detailDialogWidth = computed(() => dialogWidth("680px"));
const walletContainer = ref<HTMLElement>();
const { width: walletWidth } = useElementSize(walletContainer);

const tradeTypeOptions = computed(() => Object.entries(userStores.trade_type).map(([value, label]) => ({ value, label })));

const formData = reactive<FormData>({
  form: { name: "", trade_type: "", address: "" },
  search: false
});

const selectedKeys = ref<string[]>([]);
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
  { title: "ID", align: "center", dataIndex: "id", width: 56 },
  { title: t("wallets.shortName"), align: "center", dataIndex: "name", width: 116 },
  { title: t("wallets.method"), align: "center", dataIndex: "trade_type", width: 122 },
  { title: t("wallets.address"), align: "center", dataIndex: "address", slotName: "address", width: 190 },
  { title: t("wallets.receiving"), dataIndex: "status", align: "center", slotName: "status", width: 136 },
  { title: t("wallets.notifications"), dataIndex: "other_notify", align: "center", slotName: "other_notify", width: 120 },
  { title: t("wallets.actions"), slotName: "optional", align: "center", fixed: tableFixed.value, width: 246 }
]);
const compact = computed(() => walletWidth.value < columns.value.reduce((total, column) => total + column.width, 2));

const rules = computed(() => ({
  name: [{ required: true, message: t("wallets.enterName") }],
  address: [{ required: true, message: t("wallets.enterAddress") }],
  trade_type: [{ required: true, message: t("wallets.enterMethod") }]
}));

const formRef = ref();
const modFormRef = ref();
const open = ref(false);
const modOpen = ref(false);

const addFrom = ref<AddForm>({
  name: "",
  address: "",
  trade_type: "",
  remark: "",
  other_notify: 0
});

const modFrom = ref<ModForm>({
  id: 0,
  name: "",
  address: "",
  trade_type: "",
  remark: "",
  other_notify: 0,
  status: 1
});

const pageChange = (page: number) => {
  pagination.value.current = page;
  getCommonTableList();
};

const pageSizeChange = (pageSize: number) => {
  pagination.value.pageSize = pageSize;
  getCommonTableList();
};

const onReset = () => {
  formData.form = { name: "", trade_type: "", address: "" };
  getCommonTableList();
};

const getCommonTableList = async () => {
  try {
    loading.value = true;
    const res = await getWalletListAPI({
      page: pagination.value.current,
      size: pagination.value.pageSize,
      sort: "desc",
      keyword: "",
      name: formData.form.name,
      trade_type: formData.form.trade_type,
      address: formData.form.address,
      status: 99
    });

    data.length = 0;
    data.push(...res.data);
    pagination.value.total = res.total;
  } finally {
    loading.value = false;
  }
};

const onDelete = async (record: List) => {
  try {
    await delWalletAPI({ id: record.id });
    getCommonTableList();
    Notification.success(t("wallets.deleted"));
  } catch (error) {
    showApiError(error);
  }
};

const onAdd = () => {
  open.value = true;
};

const onMod = (record: List) => {
  modFrom.value = {
    id: record.id,
    name: record.name,
    address: record.address,
    trade_type: record.trade_type || "",
    remark: record.remark || "",
    other_notify: record.other_notify || 0,
    status: record.status
  };
  modOpen.value = true;
};

const afterClose = () => {
  formRef.value.resetFields();
  addFrom.value = {
    name: "",
    address: "",
    trade_type: "",
    remark: "",
    other_notify: 0
  };
};

const afterModClose = () => {
  modFormRef.value?.resetFields();
  modFrom.value = {
    id: 0,
    name: "",
    address: "",
    trade_type: "",
    remark: "",
    other_notify: 0,
    status: 1
  };
};

const addWallet = async () => {
  const state = await formRef.value.validate();
  if (state) return false;

  try {
    const submitData = {
      ...addFrom.value,
      other_notify: addFrom.value.other_notify ?? 0
    };
    await addWalletAPI(submitData);
    getCommonTableList();
    Notification.success(t("wallets.added"));
    return true;
  } catch (error) {
    showApiError(error);
    return false;
  }
};

const modWallet = async () => {
  const state = await modFormRef.value.validate();
  if (state) return false;

  try {
    await modWalletAPI(modFrom.value);
    getCommonTableList();
    Notification.success(t("wallets.updated"));
    return true;
  } catch (error) {
    showApiError(error);
    return false;
  }
};

getCommonTableList();
</script>

<style lang="scss" scoped>
.search-btn {
  margin-bottom: 20px;
}

.notify-hint {
  color: var(--color-text-2);
}

.snow-inner :deep(.arco-table-cell) {
  padding: 8px;
  word-break: normal;
  overflow-wrap: anywhere;
}

.wallet-actions {
  justify-content: center;

  :deep(.arco-btn) {
    padding: 0 6px;
  }
}

.wallet-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  text-align: left;
  margin-bottom: 12px;

  > div:first-child {
    flex: 1 1 225px;
  }

  > div:last-child {
    width: min(100%, 240px);
  }
}

.wallet-state {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
}

.address-text {
  font-family: "Monaco", "Menlo", "Consolas", monospace;
  font-size: 12px;
  word-break: break-all;
  line-height: 1.4;

  :deep(.arco-typography-operation-copy) {
    color: $color-link;
    margin-left: 4px;

    &:hover {
      color: rgb(var(--link-5));
    }
  }
}

.detail-modal-title {
  display: flex;
  align-items: center;
  gap: 8px;

  span {
    font-weight: 600;
    font-size: 16px;
  }
}

.detail-content {
  padding: 8px 0;

  .detail-card {
    margin-bottom: 16px;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);

    &:last-child {
      margin-bottom: 0;
    }

    :deep(.arco-card-header) {
      border-bottom: 1px solid var(--color-border-2);
      padding: 12px 20px;
      height: auto;
      flex-wrap: wrap;
      gap: 8px;

      .arco-card-header-title {
        flex: 1 0 auto;
        white-space: normal;
        font-weight: 600;
        color: var(--color-text-1);
      }
    }

    :deep(.arco-card-body) {
      padding: 20px;
    }
  }

  .detail-item {
    margin-bottom: 20px;

    &:last-child {
      margin-bottom: 8px;
    }

    .detail-label {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 8px;
      font-size: 13px;
      color: var(--color-text-2);
      font-weight: 500;

      .arco-icon {
        font-size: 14px;
        flex-shrink: 0;
        color: var(--color-text-3);
      }
    }

    .detail-value {
      overflow-wrap: anywhere;
      font-size: 14px;
      color: var(--color-text-1);
      font-weight: 500;
      min-height: 22px;
      display: flex;
      align-items: center;

      :deep(.arco-typography-operation-copy) {
        color: $color-link;
        margin-left: 4px;

        &:hover {
          color: rgb(var(--link-5));
        }
      }

      &.address-value {
        word-break: break-all;
        font-family: "Monaco", "Menlo", monospace;
        font-size: 13px;

        :deep(.arco-typography) {
          font-family: inherit;
          font-size: inherit;
        }
      }
    }
  }

  .status-tag {
    display: flex;
    align-items: center;
    gap: 4px;
    font-weight: 500;

    .arco-icon {
      font-size: 12px;
    }
  }

  .remark-content {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 12px 16px;
    background-color: var(--color-fill-2);
    border-radius: 6px;
    line-height: 1.6;

    .arco-icon {
      margin-top: 2px;
      color: var(--color-text-3);
      flex-shrink: 0;
    }

    span {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      color: var(--color-text-2);
    }
  }
}

@media (max-width: 768px) {
  .detail-content {
    .detail-card :deep(.arco-card-header) {
      padding: 12px 16px;
    }

    .detail-card :deep(.arco-card-body) {
      padding: 16px;
    }

    .detail-item .detail-value.address-value {
      font-size: 12px;
    }
  }
}
</style>
