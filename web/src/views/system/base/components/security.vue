<template>
  <a-row align="center">
    <a-col :span="24">
      <a-card :title="$t('settings.security')">
        <a-form
          ref="formRef"
          :model="form"
          :rules="rules"
          :layout="layoutMode"
          auto-label-width
          class="base-setting-form"
          @submit="onSubmit"
        >
          <a-form-item field="admin_secure" :extra="$t('settings.pathHint')" :label="$t('settings.adminPath')">
            <a-input v-model="form.admin_secure" :placeholder="$t('settings.adminPathPlaceholder')" allow-clear />
          </a-form-item>

          <a-form-item field="admin_username" :label="$t('settings.adminUsername')">
            <div class="username-input-wrapper">
              <a-input v-model="form.admin_username" :placeholder="$t('settings.adminPlaceholder')" allow-clear />
              <a-button type="text" @click="showPasswordModal" class="password-btn">{{ $t("settings.changePassword") }}</a-button>
            </div>
          </a-form-item>

          <a-form-item>
            <a-space>
              <a-button type="primary" html-type="submit">{{ $t("settings.save") }}</a-button>
            </a-space>
          </a-form-item>
        </a-form>
      </a-card>
    </a-col>
  </a-row>

  <!-- 修改密码弹窗 -->
  <a-modal
    width="min(480px, 95vw)"
    v-model:visible="passwordModalVisible"
    :title="$t('settings.changePassword')"
    :on-before-ok="handlePasswordSubmit"
    :ok-text="$t('settings.changePassword')"
    unmount-on-close
    @cancel="handlePasswordCancel"
  >
    <a-form :model="passwordForm" auto-label-width :layout="formLayout" :rules="passwordRules" ref="passwordFormRef">
      <a-form-item field="password" :label="$t('settings.currentPassword')">
        <a-input-password v-model="passwordForm.password" :placeholder="$t('settings.currentPlaceholder')" allow-clear />
      </a-form-item>

      <a-form-item field="new_password" :label="$t('settings.newPassword')">
        <a-input-password v-model="passwordForm.new_password" :placeholder="$t('settings.newPlaceholder')" allow-clear />
      </a-form-item>

      <a-form-item field="confirm_password" :label="$t('settings.repeatPassword')">
        <a-input-password v-model="passwordForm.confirm_password" :placeholder="$t('settings.repeatPlaceholder')" allow-clear />
      </a-form-item>
    </a-form>
  </a-modal>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useDevicesSize } from "@/hooks/useDevicesSize";
import { useLayoutModel } from "@/hooks/useLayoutModel";

import { Message } from "@arco-design/web-vue";
import { localizeApiError, showApiError } from "@/api";
import { setPasswordAPI } from "@/api/modules/user";
import { setsConfAPI } from "@/api/modules/conf/index";

const { t, locale } = useI18n();
const formRef = ref();
watch(locale, () => formRef.value?.clearValidate());
const emit = defineEmits(["refresh"]);
const data = defineModel() as any;
const { isMobile } = useDevicesSize();
const layoutMode = computed(() => (isMobile.value ? "vertical" : "horizontal"));
const { formLayout } = useLayoutModel();

// 基础设置表单
const form = ref({
  admin_secure: "",
  admin_username: ""
});

// 密码修改表单
const passwordForm = ref({
  password: "",
  new_password: "",
  confirm_password: ""
});

// 密码弹窗相关
const passwordModalVisible = ref(false);
const passwordFormRef = ref();

// 基础设置验证规则
const rules = computed(() => ({
  admin_secure: [
    {
      required: true,
      message: t("settings.pathRequired")
    },
    {
      validator: (value: string, cb: any) => {
        if (!value.startsWith("/")) {
          cb(t("settings.pathStart"));
        } else if (value.length < 8) {
          cb(t("settings.pathShort"));
        } else if (value.length > 18) {
          cb(t("settings.pathLong"));
        } else if (!/^\/[a-zA-Z0-9]+$/.test(value)) {
          cb(t("settings.pathChars"));
        } else {
          cb();
        }
      }
    }
  ],
  admin_username: [
    {
      required: true,
      message: t("settings.adminRequired")
    }
  ]
}));

// 密码修改验证规则
const passwordRules = computed(() => ({
  password: [
    {
      required: true,
      message: t("settings.currentRequired")
    }
  ],
  new_password: [
    {
      required: true,
      message: t("settings.newRequired")
    },
    {
      minLength: 6,
      message: t("settings.passwordShort")
    }
  ],
  confirm_password: [
    {
      required: true,
      message: t("settings.repeatRequired")
    },
    {
      validator: (value: string, cb: any) => {
        if (value !== passwordForm.value.new_password) {
          cb(t("settings.passwordMismatch"));
        } else {
          cb();
        }
      }
    }
  ]
}));

// 保存基础设置
const onSubmit = async ({ errors }: ArcoDesign.ArcoSubmit) => {
  if (errors) return;

  try {
    const response = await setsConfAPI([
      { key: "admin_username", value: form.value.admin_username },
      { key: "admin_secure", value: form.value.admin_secure }
    ]);

    if (response && response.code === 200) {
      Message.success(t("settings.saved"));
      emit("refresh");
    } else {
      Message.error(response?.msg ? localizeApiError(response.msg) : t("settings.saveFailed"));
    }
  } catch (error: any) {
    showApiError(error, t("settings.saveFailed"));
  }
};

// 显示密码修改弹窗
const showPasswordModal = () => {
  passwordModalVisible.value = true;
  // 重置密码表单
  passwordForm.value = {
    password: "",
    new_password: "",
    confirm_password: ""
  };
};

// 提交密码修改
const handlePasswordSubmit = async () => {
  try {
    const valid = await passwordFormRef.value?.validate();
    if (!valid) {
      const response = await setPasswordAPI({
        password: passwordForm.value.password,
        new_password: passwordForm.value.new_password,
        confirm_password: passwordForm.value.confirm_password
      });

      if (response && response.code === 200) {
        Message.success(t("settings.passwordChanged"));
        emit("refresh");
        return true;
      } else {
        Message.error(response?.msg ? localizeApiError(response.msg) : t("settings.passwordFailed"));
      }
    }
  } catch (error: any) {
    console.error("密码修改失败:", error);
    showApiError(error, t("settings.passwordError"));
  }
  return false;
};

// 取消密码修改
const handlePasswordCancel = () => {
  passwordModalVisible.value = false;
  passwordForm.value = {
    password: "",
    new_password: "",
    confirm_password: ""
  };
};

// 监听数据变化，更新表单
watch(
  () => data.value,
  () => {
    if (data.value) {
      form.value.admin_username = data.value.admin_username || "";
      form.value.admin_secure = data.value.admin_secure || "";
    }
  },
  { immediate: true }
);
</script>

<style lang="scss" scoped>
.row-title {
  font-size: $font-size-title-1;
}

.username-input-wrapper {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  min-width: 0;

  :deep(.arco-input-wrapper) {
    flex: 1;
    min-width: 180px;
  }

  .password-btn {
    flex-shrink: 0;
  }
}
</style>
