<template>
  <div class="histogram-scroll" :class="{ empty: isEmpty }" ref="histogramScroll">
    <a-empty v-if="isEmpty" :description="t('dashboard.noOrders')" />
    <div v-else class="histogram-canvas" :style="{ width: chartWidth + 'px' }">
      <s-echarts :options="option" :theme="theme" :update-options="{ notMerge: true }" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useElementSize } from "@vueuse/core";
import { use } from "echarts/core";
import { BarChart } from "echarts/charts";
import { CanvasRenderer } from "echarts/renderers";
import { TooltipComponent, GridComponent, LegendComponent } from "echarts/components";
import { useChart } from "@/hooks/useChart";

use([TooltipComponent, GridComponent, LegendComponent, BarChart, CanvasRenderer]);

const { t, locale } = useI18n();

const props = defineProps<{
  homeData: any;
}>();

const histogramScroll = ref<HTMLElement>();
const { width: containerWidth } = useElementSize(histogramScroll);

const points = computed(() => {
  const source = props.homeData?.points;
  return Array.isArray(source) ? source : [];
});

const dates = computed(() =>
  points.value.map(point => {
    const date = String(point.date || "");
    return date ? t("dashboard.dayMonth", { day: date.slice(8, 10), month: date.slice(5, 7) }) : "";
  })
);

const ordersTotalData = computed(() => points.value.map(point => Number(point.orders_total || 0)));
const ordersPaidData = computed(() => points.value.map(point => Number(point.orders_paid ?? point.orders_success ?? 0)));

const amounts = computed(() => {
  const formatter = new Intl.NumberFormat(locale.value, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return points.value.map(point => formatter.format(Number(point.gmv_paid || 0)));
});

const isEmpty = computed(() => !ordersTotalData.value.some(Boolean) && !ordersPaidData.value.some(Boolean));
const chartWidth = computed(() => {
  const longest = amounts.value.reduce((len, amount) => Math.max(len, amount.length), 0);
  const columnWidth = Math.max(44, longest * 7 + 10);
  return Math.max(containerWidth.value, points.value.length * columnWidth + 64);
});

const { option, theme } = useChart((isDark, palette = []) => {
  return {
    backgroundColor: "transparent",
    color: [palette[0] || "#4080FF", palette[3] || "#4CD263"],
    tooltip: {
      trigger: "axis",
      position: (point, _params, _el, _rect, size) => {
        const left = histogramScroll.value?.scrollLeft || 0;
        const right = left + containerWidth.value - size.contentSize[0];
        return [Math.max(left, Math.min(point[0] + 12, right)), Math.max(0, point[1] - size.contentSize[1])];
      },
      borderWidth: 0,
      axisPointer: {
        type: "shadow",
        shadowStyle: {
          color: isDark ? "rgba(247, 248, 250,0.03)" : "rgba(0, 0, 0,0.03)"
        }
      },
      formatter: (params: any) => {
        const items = Array.isArray(params) ? params : [params];
        const date = items[0]?.name || "";
        const rows = items
          .map(item => `${item.marker} ${item.seriesName} <b style="margin-left: 16px">${item.value}</b>`)
          .join("<br/>");
        const gmv = amounts.value[items[0]?.dataIndex] || "0.00";
        return `<b>${date}</b><br/>${rows}<br/>${t("dashboard.paidAmount")} <b style="margin-left: 16px">${gmv}</b>`;
      }
    },
    legend: {
      top: 0,
      left: chartWidth.value > containerWidth.value ? 6 : "center",
      icon: "circle"
    },
    grid: {
      left: "3%",
      right: "4%",
      top: 42,
      bottom: "3%",
      containLabel: true
    },
    xAxis: [
      {
        type: "category",
        data: dates.value,
        axisLabel: {
          color: "#86909c",
          fontSize: 10,
          formatter: (value: string, index: number) => `${value}\n${amounts.value[index]}`,
          interval: 0,
          lineHeight: 11
        },
        axisLine: {
          lineStyle: {
            color: isDark ? "#373738" : "#ebedf0"
          }
        }
      }
    ],
    yAxis: [
      {
        type: "value",
        min: 0,
        axisLabel: {
          color: "#86909c"
        },
        splitLine: {
          lineStyle: {
            color: isDark ? "#373738" : "#ebedf0"
          }
        }
      }
    ],
    series: [
      {
        name: t("dashboard.allOrders"),
        type: "bar",
        barWidth: 9,
        barGap: "25%",
        data: ordersTotalData.value
      },
      {
        name: t("dashboard.paid"),
        type: "bar",
        barWidth: 9,
        data: ordersPaidData.value
      }
    ]
  };
});
</script>

<style lang="scss" scoped>
.histogram-scroll {
  width: 100%;
  height: 100%;
  overflow-x: auto;
  overflow-y: hidden;

  &.empty {
    display: flex;
    align-items: center;
    justify-content: center;
  }
}

.histogram-canvas {
  height: 100%;
  min-width: 100%;
  min-height: 300px;
}
</style>
