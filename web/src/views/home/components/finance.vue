<template>
  <div class="shortcut-box">
    <div class="box-title">
      <div>{{ $t("dashboard.summary") }}</div>
    </div>
    <a-divider :margin="16" />
    <a-grid class="finance-card" :cols="{ xs: 1, sm: 2, lg: 3, xl: 3, xxl: 5 }" :col-gap="16" :row-gap="20">
      <a-grid-item v-for="(item, index) in financeData" :key="index">
        <a-card hoverable class="finance-a-card" :class="'animated-fade-up-' + index">
          <div class="finance-nav">
            <div class="tag-dot" :style="{ backgroundColor: item.color }"></div>
            <span class="finance-nav-title">{{ item.title }}</span>
          </div>
          <div class="finance-value">{{ item.value }}</div>
          <div class="finance-sub">
            <a-tooltip v-if="item.hint" :content="item.hint" :content-style="{ maxWidth: 'min(300px, 90vw)' }">
              <span class="hint">{{ item.subLabel }} <icon-question-circle /></span>
            </a-tooltip>
            <span v-else-if="item.subLabel">{{ item.subLabel }}</span>
            <span>{{ item.subValue }}</span>
          </div>
        </a-card>
      </a-grid-item>
    </a-grid>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";
const { t, locale } = useI18n();

const props = defineProps<{
  homeData: any;
}>();

const formatAmount = (value: any) =>
  Number(value || 0).toLocaleString(locale.value, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatPeriod = (from?: string, to?: string) => {
  if (!from || !to) return "--";
  const formatDay = (date: string) => t("dashboard.dayMonth", { day: date.slice(8, 10), month: date.slice(5, 7) });
  if (from.slice(0, 10) === to.slice(0, 10)) return formatDay(from);
  return `${formatDay(from)} – ${formatDay(to)}`;
};

const buildFinanceData = (data: any) => {
  const kpi = data?.kpi || {};
  return [
    {
      id: 1,
      title: t("dashboard.allOrders"),
      value: kpi.orders_total || 0,
      subLabel: t("dashboard.paid"),
      subValue: kpi.orders_success || 0,
      color: "#165DFF"
    },
    {
      id: 2,
      title: data?.currency ? `${t("dashboard.received")} (${data.currency})` : t("dashboard.received"),
      value: formatAmount(kpi.gmv_paid),
      subLabel: t("dashboard.successRate"),
      hint: t("dashboard.successHint"),
      subValue: `${formatAmount(kpi.order_success_rate)}%`,
      color: "#14A058"
    },
    {
      id: 3,
      title: t("dashboard.pending"),
      value: kpi.orders_pending || 0,
      subLabel: t("dashboard.confirming"),
      subValue: kpi.orders_confirming || 0,
      color: "#F5A623"
    },
    {
      id: 4,
      title: t("dashboard.failed"),
      value: kpi.orders_failed || 0,
      subLabel: t("dashboard.notifyFailed"),
      subValue: kpi.notify_failed || 0,
      color: "#E33E38"
    },
    {
      id: 5,
      title: t("dashboard.period"),
      value: formatPeriod(data?.from, data?.to),
      subLabel: "",
      subValue: data?.timezone || "--",
      color: "#722ED1"
    }
  ];
};

const financeData = computed(() => buildFinanceData(props.homeData));
</script>

<style lang="scss" scoped>
.box-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: $font-size-body-3;
  color: $color-text-1;
}
.finance-a-card {
  height: 100%;
  min-height: 126px;
  container-type: inline-size;
}
.finance-nav {
  display: flex;
  align-items: center;
  gap: 8px;
  line-height: 20px;
  .tag-dot {
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }
}
.finance-value {
  margin-top: 12px;
  color: $color-text-1;
  font-size: clamp(18px, 10cqi, 24px);
  line-height: 32px;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.finance-sub {
  .hint {
    cursor: help;
  }
  display: flex;
  gap: 6px;
  align-items: center;
  margin-top: 8px;
  color: $color-text-2;
  font-size: 13px;
  line-height: 18px;
  flex-wrap: wrap;
  overflow-wrap: anywhere;
}
</style>
