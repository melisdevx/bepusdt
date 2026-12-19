<template>
  <div class="snow-page">
    <a-spin :loading="loading" class="container" :tip="$t('settings.loading')">
      <a-card :bordered="false">
        <a-row align="center">
          <a-col :flex="isMobile ? '100%' : '120px'">
            <div :class="{ center: isMobile }">
              <a-avatar :size="isMobile ? 56 : 88">
                <icon-user />
              </a-avatar>
            </div>
          </a-col>
          <a-col :flex="isMobile ? '100%' : '1'">
            <a-space direction="vertical" size="large" fill class="base-profile-space">
              <a-descriptions
                :column="descriptionsColumn(1, 2)"
                :layout="isMobile ? 'inline-vertical' : 'horizontal'"
                :title="$t('settings.profile')"
                :align="{ label: isMobile ? 'left' : 'right' }"
              >
                <a-descriptions-item :label="$t('settings.admin')">
                  {{ Conf.admin_username || $t("settings.empty") }}
                </a-descriptions-item>
                <a-descriptions-item :label="$t('settings.lastLogin')">
                  {{ Conf.admin_login_at || $t("settings.empty") }}
                </a-descriptions-item>
                <a-descriptions-item :label="$t('settings.loginIp')">
                  {{ Conf.admin_login_ip || $t("settings.empty") }}
                </a-descriptions-item>
              </a-descriptions>
            </a-space>
          </a-col>
        </a-row>
      </a-card>
      <a-card class="margin-top" :bordered="false">
        <a-row align="center">
          <a-col :span="24">
            <a-tabs type="rounded" :size="tabsSize" :active-key="activeTabs" @change="onChangeTab">
              <a-tab-pane key="1" :title="$t('settings.general')">
                <Info v-model="Conf" @refresh="refresh" />
              </a-tab-pane>
              <a-tab-pane key="2" :title="$t('settings.notifications')">
                <Notifier v-model="Conf" @refresh="refresh" />
              </a-tab-pane>
              <a-tab-pane key="4" :title="$t('settings.api')">
                <Api v-model="Conf" @refresh="refresh" />
              </a-tab-pane>
              <a-tab-pane key="5" :title="$t('settings.mqtt')">
                <Mqtt v-model="Conf" @refresh="refresh" />
              </a-tab-pane>
              <a-tab-pane key="3" :title="$t('settings.security')">
                <Security v-model="Conf" @refresh="refresh" />
              </a-tab-pane>
            </a-tabs>
          </a-col>
        </a-row>
      </a-card>
    </a-spin>
  </div>
</template>

<script setup lang="ts">
import Info from "./components/info.vue";
import Security from "./components/security.vue";
import Api from "./components/api.vue";
import { getsConfAPI } from "@/api/modules/conf/index";
import Notifier from "./components/notifier.vue";
import Mqtt from "./components/mqtt.vue";
import { useDevicesSize } from "@/hooks/useDevicesSize";
import { useLayoutModel } from "@/hooks/useLayoutModel";

const route = useRoute();
const { isMobile } = useDevicesSize();
const { descriptionsColumn } = useLayoutModel();
const tabsSize = computed(() => (isMobile.value ? "small" : "medium"));
const activeTabs = ref(route.query.type || "1");

const onChangeTab = (e: string) => {
  activeTabs.value = e;
};

const refresh = () => {
  getConf();
};

const loading = ref<boolean>(false);
const Conf = ref<any>({});
const getConf = async () => {
  try {
    loading.value = true;

    let data = await getsConfAPI({
      keys: [
        "payment_match_mode",
        "api_app_uri",
        "api_auth_token",
        "admin_username",
        "admin_secure",
        "block_height_max_diff",
        "block_offset_confirm",
        "admin_login_at",
        "admin_login_ip",
        "notify_max_retry",
        "payment_max_amount",
        "payment_min_amount",
        "payment_support_url",
        "payment_checkout",
        "payment_network_sort",
        "payment_timeout",
        "payment_lookback_hour",
        "notifier_params",
        "notifier_channel",
        "mqtt_host",
        "mqtt_port",
        "mqtt_user",
        "mqtt_pass",
        "mqtt_publish_qos",
        "mqtt_networks",
        "mqtt_topic_prefix",
        "home_redirect_url"
      ]
    });
    Conf.value = data.data;
  } finally {
    loading.value = false;
  }
};

getConf();
</script>

<style lang="scss" scoped>
.container {
  display: flex;
  flex-direction: column;
}

.margin-top {
  margin-top: $padding;
}

.center {
  display: flex;
  justify-content: center;
  margin-bottom: 16px;
}

.base-profile-space :deep(.arco-descriptions-item-value-inline) {
  overflow-wrap: anywhere;
  margin-bottom: 8px;
}

:deep(.base-setting-form) {
  width: 100%;
  max-width: 720px;
  min-width: 0;

  .arco-form-item-extra {
    color: $color-text-2;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }
}

@media (max-width: 768px) {
  :deep(.arco-tabs-nav-tab-list) {
    display: flex;
    flex-wrap: wrap;
    min-width: 0;
    gap: 4px;

    .arco-tabs-tab {
      margin: 0;
      padding: 5px 10px;
    }
  }
}
</style>
