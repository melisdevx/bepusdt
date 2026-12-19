<template>
  <div class="page-404">
    <div class="illustration">
      <s-svg-icon name="内容加载失败" size="100%" />
    </div>
    <div class="prompt">
      <div class="title">404</div>
      <div class="text">{{ $t("dashboard.notFound") }}</div>
      <a-button type="primary" @click="onBack">{{ $t("dashboard.back") }}</a-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from "vue-router";
const router = useRouter();
const onBack = () => {
  if (window.history.state.back !== null) {
    router.replace(window.history.state.back);
  } else {
    router.replace("/login");
  }
};
</script>

<style lang="scss" scoped src="./error.scss"></style>
