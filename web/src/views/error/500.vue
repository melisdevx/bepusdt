<template>
  <div class="page-404">
    <div class="illustration">
      <s-svg-icon name="网络断开" size="100%" />
    </div>
    <div class="prompt">
      <div class="title">500</div>
      <div class="text">{{ $t("dashboard.offline") }}</div>
      <a-button type="primary" v-throttle="onBack">{{ $t("dashboard.back") }}</a-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { Message } from "@arco-design/web-vue";
import { useRouter } from "vue-router";
const { t } = useI18n();

const router = useRouter();

const onBack = () => {
  if (!navigator.onLine) {
    Message.error(t("dashboard.checkNetwork"));
  } else {
    if (window.history.state.back !== null) {
      router.replace(window.history.state.back);
    } else {
      router.replace("/login");
    }
  }
};
</script>

<style lang="scss" scoped src="./error.scss"></style>
