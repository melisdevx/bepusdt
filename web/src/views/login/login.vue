<template>
  <div class="container">
    <div class="login_language"><s-language-switch /></div>
    <div class="login">
      <LoginBanner v-if="isPc" />
      <div class="login_box">
        <div class="login_title">{{ $t("ui.welcome") }}</div>
        <div class="login_title_desc">{{ $t("ui.description") }}</div>
        <LoginForm />
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import LoginBanner from "@/views/login/components/login-banner.vue";
import LoginForm from "@/views/login/components/login-form.vue";
import { useDevicesSize } from "@/hooks/useDevicesSize";
const { isPc } = useDevicesSize();
</script>

<style lang="scss" scoped>
.container {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  height: 100vh;
  height: 100dvh;
  overflow: auto;
  padding-bottom: 48px;
  @media (max-height: 500px) {
    padding-bottom: 0;
  }
  .login_language {
    align-self: flex-end;
    padding: 8px 16px;
  }
  .login {
    display: flex;
    flex: none;
    margin: auto;
    max-width: 100%;
    min-height: min(500px, 100vh - 96px);
    min-height: min(500px, 100dvh - 96px);
    box-shadow: 0 0 8px 1px $color-fill-2;
    .login_box {
      box-sizing: border-box;
      width: min(350px, 100vw);
      padding: 40px clamp(14px, calc(50vw - 145px), 30px) 30px;
      @media (max-height: 500px) {
        padding-block: 16px 0;
      }
      .login_title {
        margin-bottom: $margin-text;
        font-size: $font-size-title-2;
        color: $color-text-1;
      }
      .login_title_desc {
        font-size: $font-size-body-1;
        color: $color-text-3;
      }
    }
  }
}
</style>
