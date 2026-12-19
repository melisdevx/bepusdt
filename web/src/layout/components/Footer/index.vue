<template>
  <a-layout-footer class="footer">
    <div class="footer_title">
      <div class="left-placeholder"></div>
      <span @click="onBEpusdt" class="primary-copyright">© {{ currentYear }} BEpusdt. {{ $t("ui.copyright") }}</span>
      <span class="secondary-info">{{ $t("ui.poweredBy") }}</span>
    </div>
  </a-layout-footer>
</template>

<script setup lang="ts">
const currentYear = ref(new Date().getFullYear());
const onBEpusdt = () => {
  window.open("https://github.com/v03413/BEpusdt", "_blank");
};
</script>

<style lang="scss" scoped>
.footer {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  height: 30px;
  border-top: $border-1 solid $color-border-2;
  padding: 0 16px;
}

.footer_title {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;

  .left-placeholder {
    flex: 1;
  }

  .primary-copyright {
    color: $color-text-2;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s ease;
    text-align: center;

    &:hover {
      color: $color-primary;
      transform: translateY(-1px);
    }
  }

  .secondary-info {
    color: $color-text-3;
    font-size: 12px;
    flex: 1;
    text-align: right;
  }
}
@media (max-width: 768px) {
  .footer_title {
    justify-content: center;
    font-size: 12px;

    .left-placeholder,
    .secondary-info {
      display: none;
    }
  }
}
</style>
