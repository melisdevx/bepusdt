<template>
  <div ref="chart" class="analysis-chart" :class="{ empty: isEmpty }">
    <a-empty v-if="isEmpty" :description="t('dashboard.noTransactions')" />
    <s-echarts v-else :options="option" :theme="theme" :update-options="{ notMerge: true }" />
  </div>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useElementSize } from "@vueuse/core";
import { use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { PieChart } from "echarts/charts";
import { TooltipComponent, LegendComponent } from "echarts/components";
import { useChart } from "@/hooks/useChart";

use([CanvasRenderer, PieChart, TooltipComponent, LegendComponent]);

const { t, locale } = useI18n();
const chart = ref<HTMLElement>();
const { width } = useElementSize(chart);

const props = defineProps<{
  homeData: any;
}>();

const colorMap: Record<string, string> = {
  USDT: "#1E90FF",
  USDC: "#32CD32",
  TRX: "#FF4500",
  BNB: "#F5A623",
  ETH: "#722ED1"
};

const chartData = computed(() => {
  const tokenMap = props.homeData?.token_map;
  if (!tokenMap || typeof tokenMap !== "object") return [];

  const totalAmount = Object.values(tokenMap).reduce((sum: number, value: any) => {
    const numValue = Number(value);
    return sum + (Number.isNaN(numValue) ? 0 : numValue);
  }, 0);
  if (totalAmount <= 0) return [];

  return Object.entries(tokenMap)
    .map(([token, amount]) => {
      const numAmount = Number(amount);
      if (Number.isNaN(numAmount) || numAmount <= 0) return null;

      return {
        name: token,
        value: Number(((numAmount / totalAmount) * 100).toFixed(2)),
        amount: numAmount
      };
    })
    .filter(Boolean) as Array<{ name: string; value: number; amount: number }>;
});

const isEmpty = computed(() => chartData.value.length === 0);

const { option, theme } = useChart((_, palette = []) => {
  const compact = width.value < 520;
  const number = new Intl.NumberFormat(locale.value, { maximumSignificantDigits: 15 });
  const share = (value: number) => (value === 0 ? `< ${number.format(0.01)}%` : `${number.format(value)}%`);
  const colors = chartData.value.map(
    item => colorMap[item.name] || palette[chartData.value.indexOf(item) % palette.length] || "#666666"
  );

  return {
    backgroundColor: "transparent",
    color: colors,
    tooltip: {
      trigger: "item",
      confine: true,
      renderMode: "richText",
      formatter: (params: any) =>
        `${params.name}\n${t("dashboard.share")}  ${share(params.value)}\n${t("dashboard.amount")}  ${number.format(params.data.amount)}`
    },
    legend: {
      type: "scroll",
      orient: "vertical",
      left: compact ? "center" : "10%",
      top: compact ? "60%" : "middle",
      height: compact ? "38%" : "88%",
      icon: "circle",
      itemHeight: 10,
      itemGap: 10,
      data: chartData.value.map(item => ({
        name: item.name,
        tooltip: { show: true, formatter: () => `${number.format(item.amount)} ${item.name}` }
      })),
      formatter: name => {
        const item = chartData.value.find(entry => entry.name === name);
        return item ? `${name}   ${share(item.value)}` : name;
      }
    },
    series: [
      {
        type: "pie",
        center: compact ? ["50%", "30%"] : ["65%", "50%"],
        padAngle: 1,
        radius: compact ? ["33%", "52%"] : ["45%", "70%"],
        label: { show: false },
        data: chartData.value,
        emphasis: {
          scale: true,
          scaleSize: 10
        }
      }
    ]
  };
});
</script>

<style lang="scss" scoped>
.analysis-chart {
  width: 100%;
  height: 100%;
  min-height: 300px;

  &.empty {
    display: flex;
    align-items: center;
    justify-content: center;
  }
}
</style>
