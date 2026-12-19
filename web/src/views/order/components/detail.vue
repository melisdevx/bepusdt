<template>
  <a-modal
    :width="detailDialogWidth"
    :visible="visible"
    @close="onClose"
    @cancel="onClose"
    @update:visible="onClose"
    unmount-on-close
  >
    <template #title>
      <div class="detail-modal-title">
        <icon-star />
        <span>{{ $t("orders.detailTitle") }}</span>
      </div>
    </template>

    <!-- 功能操作按钮 -->
    <template #footer>
      <a-space wrap>
        <a-button
          v-if="detailData.status === 2 && detailData.notify_state === 0"
          type="primary"
          status="warning"
          @click="handleManualNotify"
        >
          <template #icon><icon-notification /></template>
          {{ $t("orders.notify") }}
        </a-button>
        <a-popconfirm
          v-if="detailData.status === 1"
          :content="$t('orders.confirmCancel')"
          :ok-text="$t('orders.cancelOrder')"
          :cancel-text="$t('orders.close')"
          :content-style="{ maxWidth: '95vw' }"
          type="warning"
          @ok="handleCancelOrder"
        >
          <a-button type="primary" status="warning">
            <template #icon><icon-close-circle /></template>
            {{ $t("orders.cancelOrder") }}
          </a-button>
        </a-popconfirm>
        <a-popconfirm
          :content="$t('orders.confirmDelete')"
          :ok-text="$t('orders.delete')"
          :content-style="{ maxWidth: '95vw' }"
          type="error"
          @ok="handleDelete"
        >
          <a-button type="primary" status="danger">
            <template #icon><icon-delete /></template>
            {{ $t("orders.delete") }}
          </a-button>
        </a-popconfirm>
        <a-button @click="onClose">{{ $t("orders.close") }}</a-button>
      </a-space>
    </template>

    <div class="detail-content">
      <!-- 基础信息卡片 -->
      <a-card class="detail-card" :title="$t('orders.overview')" :bordered="false">
        <template #extra>
          <a-tag size="medium" :color="getStatusColor(detailData.status)" class="status-tag">
            <icon-check-circle v-if="detailData.status === 2" />
            <icon-clock-circle v-else-if="detailData.status === 1 || detailData.status === 5" />
            <icon-close-circle v-else />
            {{ getStatusText(detailData.status) }}
          </a-tag>
        </template>
        <a-row :gutter="24">
          <a-col :xs="24" :sm="24" :md="12">
            <div class="detail-item">
              <div class="detail-label">
                <icon-user />
                <span>{{ $t("orders.product") }}</span>
              </div>
              <div class="detail-value">{{ detailData.name }}</div>
            </div>
          </a-col>
          <a-col :xs="24" :sm="24" :md="12">
            <div class="detail-item">
              <div class="detail-label">
                <icon-swap />
                <span>{{ $t("orders.method") }}</span>
              </div>
              <div class="detail-value">
                <a-tag v-if="detailData.trade_type" color="blue" class="trade-type-tag">
                  {{ userStores.trade_type[detailData.trade_type] || detailData.trade_type }}
                </a-tag>
                <span v-else>{{ $t("orders.noMethod") }}</span>
              </div>
            </div>
          </a-col>
        </a-row>
        <a-row :gutter="24">
          <a-col :xs="24" :sm="24" :md="12">
            <div class="detail-item">
              <div class="detail-label">
                <icon-file />
                <span>{{ $t("orders.merchantOrder") }}</span>
              </div>
              <div class="detail-value">
                <a-typography-text copyable>{{ detailData.order_id }}</a-typography-text>
              </div>
            </div>
          </a-col>
          <a-col :xs="24" :sm="24" :md="12">
            <div class="detail-item">
              <div class="detail-label">
                <icon-tag />
                <span>{{ $t("orders.paymentId") }}</span>
              </div>
              <div class="detail-value">
                <a-typography-text copyable>{{ detailData.trade_id }}</a-typography-text>
              </div>
            </div>
          </a-col>
        </a-row>
        <a-row :gutter="24">
          <a-col :xs="24" :sm="24" :md="12">
            <div class="detail-item">
              <div class="detail-label">
                <icon-archive />
                <span>{{ $t("orders.moneyRate") }}</span>
              </div>
              <div class="detail-value">
                {{ detailData.money }}
                <a-tag v-if="detailData.fiat" size="mini" color="arcoblue">{{ detailData.fiat }}</a-tag>
                <span v-if="Number(detailData.rate)" class="rate-text">({{ detailData.rate }})</span>
              </div>
            </div>
          </a-col>
          <a-col :xs="24" :sm="24" :md="12">
            <div class="detail-item">
              <div class="detail-label">
                <icon-pushpin />
                <span>{{ $t("orders.cryptoAmount") }}</span>
              </div>
              <div v-if="!detailData.trade_type && !Number(detailData.amount)" class="detail-value">—</div>
              <div v-else class="detail-value">
                {{ detailData.amount }}
                <a-tag size="mini" :color="getCryptoColor(detailData.crypto)" bordered style="margin-left: 4px">
                  {{ detailData.crypto }}
                </a-tag>
              </div>
            </div>
          </a-col>
        </a-row>
      </a-card>

      <!-- 地址信息卡片 -->
      <a-card
        v-if="detailData.address || detailData.from_address"
        class="detail-card"
        :title="$t('orders.addresses')"
        :bordered="false"
      >
        <a-row v-if="detailData.address" :gutter="24">
          <a-col :span="24">
            <div class="detail-item">
              <div class="detail-label">
                <icon-location />
                <span>{{ $t("orders.recipient") }}</span>
              </div>
              <div class="detail-value address-value">
                <a-typography-text copyable>{{ detailData.address }}</a-typography-text>
              </div>
            </div>
          </a-col>
        </a-row>
        <a-row :gutter="24" v-if="detailData.from_address">
          <a-col :span="24">
            <div class="detail-item">
              <div class="detail-label">
                <icon-send />
                <span>{{ $t("orders.sender") }}</span>
              </div>
              <div class="detail-value address-value">
                <a-typography-text copyable>{{ detailData.from_address }}</a-typography-text>
              </div>
            </div>
          </a-col>
        </a-row>
      </a-card>

      <!-- 回调信息卡片 -->
      <a-card
        class="detail-card"
        :title="$t('orders.notification')"
        :bordered="false"
        v-if="detailData.status === 2 || detailData.status === 5"
      >
        <a-row :gutter="24">
          <a-col :xs="24" :sm="24" :md="12">
            <div class="detail-item">
              <div class="detail-label">
                <icon-check />
                <span>{{ $t("orders.notificationStatus") }}</span>
              </div>
              <div class="detail-value">
                <a-tag v-if="detailData.notify_state === 1" color="green"> {{ $t("orders.success") }} </a-tag>
                <a-tag v-else-if="detailData.notify_num" color="red">
                  {{ $t("orders.notificationRetry", { attempt: detailData.notify_num }) }}
                </a-tag>
                <a-tag v-else color="gray">{{ $t("orders.notificationPending") }}</a-tag>
              </div>
            </div>
          </a-col>
          <a-col :xs="24" :sm="24" :md="12" v-if="detailData.return_url">
            <div class="detail-item">
              <div class="detail-label">
                <icon-link />
                <span>{{ $t("orders.merchantWebsite") }}</span>
              </div>
              <div class="detail-value">
                <a-link @click="openMerchantWebsite" :hoverable="false">
                  {{ getMerchantWebsite(detailData.return_url) }}
                </a-link>
              </div>
            </div>
          </a-col>
        </a-row>
      </a-card>

      <!-- 区块链信息卡片 -->
      <a-card
        class="detail-card"
        :title="$t('orders.chain')"
        :bordered="false"
        v-if="(detailData.status === 2 || detailData.status === 5) && detailData.ref_hash"
      >
        <a-row :gutter="24">
          <a-col :xs="24" :sm="24" :md="12" v-if="detailData.ref_block_num">
            <div class="detail-item">
              <div class="detail-label">
                <icon-layers />
                <span>{{ $t("orders.block") }}</span>
              </div>
              <div class="detail-value">{{ detailData.ref_block_num }}</div>
            </div>
          </a-col>
          <a-col :xs="24" :sm="24" :md="12">
            <div class="detail-item">
              <div class="detail-label">
                <icon-safe />
                <span>{{ $t("orders.transaction") }}</span>
              </div>
              <div class="detail-value hash-value">
                <a-link
                  v-if="detailData.status === 2 && detailData.tx_url"
                  @click="openTxUrl"
                  :hoverable="false"
                  :title="detailData.tx_url"
                >
                  {{ detailData.ref_hash }}
                </a-link>
                <a-typography-text v-else-if="detailData.status === 2" copyable>{{ detailData.ref_hash }}</a-typography-text>
                <a-tag v-else color="blue" size="small">
                  <template #icon><icon-clock-circle /></template>
                  {{ $t("orders.waitingTransaction") }}
                </a-tag>
              </div>
            </div>
          </a-col>
        </a-row>
      </a-card>

      <!-- 时间信息卡片 -->
      <a-card class="detail-card" :title="$t('orders.dates')" :bordered="false">
        <a-row :gutter="24">
          <a-col :xs="24" :sm="24" :md="12" v-if="detailData.created_at">
            <div class="detail-item">
              <div class="detail-label">
                <icon-plus-circle />
                <span>{{ $t("orders.orderedAt") }}</span>
              </div>
              <div class="detail-value">{{ formatDateTime(detailData.created_at) }}</div>
            </div>
          </a-col>
          <a-col :xs="24" :sm="24" :md="12">
            <div class="detail-item">
              <div class="detail-label">
                <icon-check-circle v-if="detailData.confirmed_at && (detailData.status === 2 || detailData.status === 5)" />
                <icon-schedule v-else-if="detailData.status === 3" />
                <icon-sync v-else />
                <span v-if="detailData.confirmed_at && (detailData.status === 2 || detailData.status === 5)">{{
                  $t("orders.confirmedAt")
                }}</span>
                <span v-else-if="detailData.status === 3">{{ $t("orders.expired") }}</span>
                <span v-else>{{ $t("orders.updatedAt") }}</span>
              </div>
              <div class="detail-value">
                <span v-if="detailData.confirmed_at && (detailData.status === 2 || detailData.status === 5)">
                  {{ formatDateTime(detailData.confirmed_at) }}
                </span>
                <span v-else-if="detailData.status === 3">
                  {{ formatDateTime(detailData.expired_at) }}
                </span>
                <span v-else>
                  {{ formatDateTime(detailData.updated_at) }}
                </span>
              </div>
            </div>
          </a-col>
        </a-row>
      </a-card>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { useUserInfoStore } from "@/store/modules/user-info";
import { useOrderStatus } from "../config";
import { showApiError } from "@/api";
import { useI18n } from "vue-i18n";
import { getCryptoColor } from "@/views/rate/common";
import { cancelOrderAPI, delOrderApi, manualNotifyAPI } from "@/api/modules/order/index";
import { Notification, Modal } from "@arco-design/web-vue";
import { useLayoutModel } from "@/hooks/useLayoutModel";

const { t } = useI18n();
const userStores = useUserInfoStore();
const props = defineProps({
  visible: Boolean,
  detailData: {
    type: Object,
    required: true
  }
});

const { dialogWidth } = useLayoutModel();
const detailDialogWidth = computed(() => dialogWidth("820px"));

const emits = defineEmits(["close", "refresh"]);

const onClose = () => emits("close");

const openTxUrl = () => {
  if (props.detailData.tx_url) {
    window.open(props.detailData.tx_url, "_blank");
  }
};

const getMerchantWebsite = (returnUrl: string) => {
  if (!returnUrl) return "";
  try {
    const url = new URL(returnUrl);
    return `${url.protocol}//${url.host}/`;
  } catch {
    return returnUrl;
  }
};

const openMerchantWebsite = () => {
  if (props.detailData.return_url) {
    const merchantUrl = getMerchantWebsite(props.detailData.return_url);
    window.open(merchantUrl, "_blank");
  }
};

const handleDelete = async () => {
  try {
    await delOrderApi({ ids: [props.detailData.id] });
    Notification.success(t("orders.deleted"));
    emits("refresh");
    onClose();
  } catch (error) {
    showApiError(error);
  }
};

const handleCancelOrder = async () => {
  try {
    await cancelOrderAPI({ id: props.detailData.id });
    Notification.success(t("orders.orderCanceled"));
    emits("refresh");
    onClose();
  } catch (error) {
    showApiError(error);
  }
};

const handleManualNotify = () => {
  Modal.confirm({
    title: t("orders.notifyTitle"),
    content: t("orders.notifyConfirm", { id: props.detailData.order_id }),
    okText: t("orders.notifyNow"),
    cancelText: t("orders.cancel"),
    onOk: () => {
      return manualNotifyAPI({ id: props.detailData.id })
        .then(() => {
          Notification.success(t("orders.notifySuccess"));
          emits("refresh");
          onClose();
        })
        .catch(error => {
          console.error("回调失败:", error);
          emits("refresh");
        });
    }
  });
};

const { getStatusColor, getStatusText } = useOrderStatus();

const formatDateTime = (dateTimeStr: string) => {
  if (!dateTimeStr) return "";
  const date = new Date(dateTimeStr);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}:${String(date.getSeconds()).padStart(2, "0")}`;
};
</script>

<style lang="scss" scoped>
.detail-modal-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.detail-content {
  padding: 0;
  overflow-y: visible;
}

.detail-card {
  margin-bottom: 14px;
}

.detail-card :deep(.arco-card-header) {
  height: auto;
  flex-wrap: wrap;
  gap: 8px;
  padding: 14px 20px 10px;
}

.detail-card :deep(.arco-card-body) {
  padding: 16px 20px 12px;
}

.detail-card:last-child {
  margin-bottom: 0;
}

.status-tag {
  display: flex;
  align-items: center;
  gap: 4px;
  font-weight: 500;
}

.detail-item {
  margin-bottom: 16px;
  min-width: 0;
}

.detail-item:last-child {
  margin-bottom: 8px;
}

.detail-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 500;
  color: var(--color-text-2);
  margin-bottom: 8px;
  font-size: 14px;
}

.detail-value {
  font-size: 14px;
  color: var(--color-text-1);
  line-height: 1.5;
  min-width: 0;
  word-break: break-word;
}

.detail-value :deep(.arco-tag) {
  max-width: 100%;
  height: auto;
  white-space: normal;
}

.detail-value :deep(.arco-typography) {
  font-size: 14px;
  color: var(--color-text-1);
}

.detail-value :deep(.arco-typography-operation-copy) {
  color: $color-link;
  margin-left: 4px;
}

.detail-value :deep(.arco-typography-operation-copy:hover) {
  color: rgb(var(--link-5));
}

.address-value {
  font-family: "Monaco", "Menlo", "Consolas", monospace;
  font-size: 13px;
  word-break: break-all;
}

.address-value :deep(.arco-typography-operation-copy) {
  color: $color-link;
  margin-left: 4px;
}

.address-value :deep(.arco-typography-operation-copy:hover) {
  color: rgb(var(--link-5));
}

.hash-value {
  font-family: "Monaco", "Menlo", "Consolas", monospace;
  font-size: 12px;
  color: var(--color-text-3);
}

.hash-value :deep(.arco-link) {
  display: inline;
  overflow-wrap: anywhere;
  white-space: normal;
}

.rate-text {
  color: var(--color-text-3);
  font-size: 13px;
  margin-left: 4px;
}

.trade-type-tag {
  font-weight: 700;
  font-size: 14px;
}

@media (max-width: 480px) {
  .detail-card :deep(.arco-card-header),
  .detail-card :deep(.arco-card-body) {
    padding-inline: 12px;
  }
}
</style>
