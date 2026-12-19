<template>
  <div class="snow-page">
    <div class="snow-inner">
      <a-space class="toolbar" size="medium" wrap>
        <a-button type="primary" @click="showSyncModal">
          <template #icon>
            <icon-settings />
          </template>
          {{ $t("rates.syncSettings") }}
        </a-button>
        <a-button type="primary" @click="showAtomModal" :status="'danger'">
          <template #icon>
            <icon-robot-add />
          </template>
          {{ $t("rates.increment") }}
        </a-button>
      </a-space>
      <a-table
        row-key="key"
        :size="'medium'"
        :bordered="{ cell: true }"
        :scroll="{ x: '100%', y: 600 }"
        :loading="loading"
        :columns="columns"
        :data="data"
        v-model:selectedKeys="selectedKeys"
        :pagination="false"
      >
        <template #fiat="{ record }">
          <span class="fiat-display">
            {{ getFiatFlag(record.fiat) }} <strong>{{ record.fiat }}</strong>
          </span>
        </template>
        <template #crypto="{ record }">
          <a-tag :color="getCryptoColor(record.crypto)" :bordered="true">
            {{ record.crypto }}
          </a-tag>
        </template>
        <template #syntax="{ record }">
          <div class="syntax-display">
            <span class="syntax-value">{{ record.syntax || $t("rates.none") }}</span>
            <span class="syntax-description">{{ getTableSyntaxDescription(record.syntax) }}</span>
          </div>
        </template>
        <template #optional="{ record }">
          <a-space wrap>
            <a-button size="mini" type="primary" @click="onEdit(record)">{{ $t("rates.edit") }}</a-button>
          </a-space>
        </template>
      </a-table>
    </div>
  </div>

  <!-- 编辑汇率语法模态框 -->
  <a-modal
    v-model:visible="editModalVisible"
    :title="$t('rates.editTitle')"
    :on-before-ok="handleEditSubmit"
    @cancel="handleEditCancel"
    :ok-loading="editLoading"
    :width="editDialogWidth"
    class="rate-modal edit-modal"
  >
    <a-form ref="editFormRef" :model="editForm" layout="vertical">
      <a-row :gutter="12">
        <a-col :xs="24" :sm="24" :md="12">
          <a-form-item :label="$t('rates.fiat')">
            <a-input v-model="editForm.fiat" readonly size="small">
              <template #prefix>{{ getFiatFlag(editForm.fiat) }}</template>
            </a-input>
          </a-form-item>
        </a-col>
        <a-col :xs="24" :sm="24" :md="12">
          <a-form-item :label="$t('rates.crypto')">
            <a-tag :color="getCryptoColor(editForm.crypto)" :bordered="true">
              {{ editForm.crypto }}
            </a-tag>
          </a-form-item>
        </a-col>
      </a-row>

      <a-form-item :label="$t('rates.rule')">
        <a-radio-group direction="vertical" v-model="syntaxType" @change="handleSyntaxTypeChange">
          <a-radio value="market">{{ $t("rates.market") }}</a-radio>
          <a-radio value="">{{ $t("rates.fixed") }}</a-radio>
          <a-radio value="fixed">{{ $t("rates.offset") }}</a-radio>
          <a-radio value="~">{{ $t("rates.multiplier") }}</a-radio>
        </a-radio-group>
      </a-form-item>

      <a-form-item :label="$t('rates.value')" v-if="syntaxType !== 'market'">
        <a-input-number
          v-model="syntaxValue"
          :placeholder="getSyntaxPlaceholder()"
          :min="syntaxType === '~' ? 0.000001 : syntaxType === 'fixed' ? -999999 : 0"
          :max="syntaxType === '~' ? 10 : 999999"
          :step="syntaxType === '~' ? 0.000001 : 0.01"
          style="width: 100%"
        >
          <template #prefix v-if="syntaxType && syntaxType !== 'fixed'">
            <span class="syntax-prefix">{{ syntaxType }}</span>
          </template>
        </a-input-number>
      </a-form-item>

      <div v-if="getFormSyntaxDescription()" class="syntax-tip">
        <a-typography-text type="secondary">
          <icon-info-circle style="margin-right: 4px" />
          {{ getFormSyntaxDescription() }}
        </a-typography-text>
      </div>
    </a-form>
  </a-modal>

  <!-- 同步频率设置模态框 -->
  <a-modal
    v-model:visible="syncModalVisible"
    :title="$t('rates.syncTitle')"
    :on-before-ok="handleSyncSubmit"
    @cancel="handleSyncCancel"
    :ok-loading="syncLoading"
    :width="syncDialogWidth"
    class="rate-modal sync-modal"
  >
    <a-form ref="syncFormRef" :model="syncForm" layout="vertical">
      <a-form-item :label="$t('rates.interval')">
        <a-input-number
          v-model="syncForm.minutes"
          :min="10"
          :max="1440"
          :precision="0"
          :placeholder="$t('rates.enterInterval')"
          style="width: 100%"
        />
      </a-form-item>

      <a-form-item :label="$t('rates.source')">
        <a-select v-model="syncForm.apiUrlPreset" :placeholder="$t('rates.selectSource')" style="width: 100%">
          <a-option v-for="option in apiUrlOptions" :key="option.value" :value="option.value" :label="$t(option.label)">
            {{ $t(option.label) }}
          </a-option>
        </a-select>
      </a-form-item>

      <a-form-item v-if="syncForm.apiUrlPreset === customApiUrlPreset" :label="$t('rates.customUrl')">
        <a-input v-model="syncForm.customApiUrl" :placeholder="$t('rates.enterCustomUrl')" allow-clear style="width: 100%" />
      </a-form-item>

      <a-form-item :label="$t('rates.apiKey')">
        <a-input v-model="syncForm.apiKey" :placeholder="$t('rates.enterApiKey')" allow-clear style="width: 100%" />
      </a-form-item>

      <a-form-item :label="$t('rates.historyDays')">
        <a-input-number
          v-model="syncForm.historyDays"
          :min="1"
          :max="365"
          :precision="0"
          :placeholder="$t('rates.enterHistoryDays')"
          style="width: 100%"
        />
      </a-form-item>

      <div class="sync-tip">
        <a-typography-text type="secondary">
          <icon-info-circle style="margin-right: 4px" />
          {{ $t("rates.intervalHint") }}<br />
          <i18n-t keypath="rates.officialHint" scope="global">
            <template #apiKey>
              <a-link href="https://www.coingecko.com/" target="_blank" :hoverable="false">{{ $t("rates.apiKeyLink") }}</a-link>
            </template>
          </i18n-t>
          <br />
          {{ $t("rates.cachedHint") }}<br />
          {{ $t("rates.customHint") }}<br />
          <hr />
          <b class="sync-warning">{{ $t("rates.sourceNote") }}</b>
        </a-typography-text>
      </div>
    </a-form>
  </a-modal>

  <!-- 支付颗粒度设置模态框 -->
  <a-modal
    v-model:visible="atomModalVisible"
    :title="$t('rates.incrementTitle')"
    :on-before-ok="handleAtomSubmit"
    @cancel="handleAtomCancel"
    :ok-loading="atomLoading"
    :width="atomDialogWidth"
    class="rate-modal atom-modal"
  >
    <a-form ref="atomFormRef" :model="atomForm" layout="vertical">
      <a-form-item :label="$t('rates.tokenIncrement', { token: 'USDT' })">
        <a-input-number
          v-model="atomForm.usdt"
          :min="0.000001"
          :max="100"
          :precision="undefined"
          :step="0.000001"
          :placeholder="$t('rates.recommended', { value: '0.01' })"
          style="width: 100%"
        />
      </a-form-item>

      <a-form-item :label="$t('rates.tokenIncrement', { token: 'USDC' })">
        <a-input-number
          v-model="atomForm.usdc"
          :min="0.000001"
          :max="100"
          :precision="undefined"
          :step="0.000001"
          :placeholder="$t('rates.recommended', { value: '0.01' })"
          style="width: 100%"
        />
      </a-form-item>

      <a-form-item :label="$t('rates.tokenIncrement', { token: 'TRX' })">
        <a-input-number
          v-model="atomForm.trx"
          :min="0.000001"
          :max="100"
          :precision="undefined"
          :step="0.000001"
          :placeholder="$t('rates.recommended', { value: '0.01' })"
          style="width: 100%"
        />
      </a-form-item>

      <a-form-item :label="$t('rates.tokenIncrement', { token: 'BNB' })">
        <a-input-number
          v-model="atomForm.bnb"
          :min="0.00000001"
          :max="100"
          :precision="undefined"
          :step="0.000001"
          :placeholder="$t('rates.recommended', { value: '0.00001' })"
          style="width: 100%"
        />
      </a-form-item>

      <a-form-item :label="$t('rates.tokenIncrement', { token: 'ETH' })">
        <a-input-number
          v-model="atomForm.eth"
          :min="0.00000001"
          :max="100"
          :precision="undefined"
          :step="0.000001"
          :placeholder="$t('rates.recommended', { value: '0.000001' })"
          style="width: 100%"
        />
      </a-form-item>

      <a-form-item :label="$t('rates.tokenIncrement', { token: 'GRAM' })">
        <a-input-number
          v-model="atomForm.gram"
          :min="0.00000001"
          :max="100"
          :precision="undefined"
          :step="0.000001"
          :placeholder="$t('rates.recommended', { value: '0.01' })"
          style="width: 100%"
        />
      </a-form-item>

      <div class="atom-tip">
        <a-typography-text type="secondary">
          <icon-info-circle style="margin-right: 4px" />
          {{ $t("rates.incrementHint") }}
        </a-typography-text>
      </div>
    </a-form>
  </a-modal>
</template>

<script setup lang="ts">
import { showApiError } from "@/api";
import { useI18n } from "vue-i18n";
import { computed, ref, reactive } from "vue";
import { Message } from "@arco-design/web-vue";
import { IconInfoCircle } from "@arco-design/web-vue/es/icon";
import { getSyntaxListAPI, setSyntaxAPI } from "@/api/modules/rate/index";
import { getsConfAPI, setsConfAPI } from "@/api/modules/conf/index";
import { List, EditForm } from "./syntax";
import { getFiatFlag, getCryptoColor } from "@/views/rate/common";
import { useLayoutModel } from "@/hooks/useLayoutModel";
import { useDevicesSize } from "@/hooks/useDevicesSize";

const { t } = useI18n();
const { isMobile } = useDevicesSize();
const { dialogWidth, tableFixed } = useLayoutModel();
const editDialogWidth = computed(() => dialogWidth("480px"));
const syncDialogWidth = computed(() => dialogWidth("480px"));
const atomDialogWidth = computed(() => dialogWidth("400px"));
const selectedKeys = ref<string[]>([]);
const loading = ref<boolean>(false);
const data = reactive<List[]>([]);
const editModalVisible = ref<boolean>(false);
const editLoading = ref<boolean>(false);
const editFormRef = ref();
const syntaxType = ref<string>("");
const syntaxValue = ref<number | undefined>(undefined);

const editForm = reactive<EditForm>({
  fiat: "",
  crypto: "",
  syntax: ""
});

const columns = computed(() => [
  {
    title: t("rates.fiat"),
    dataIndex: "fiat",
    align: "center",
    width: isMobile.value ? 128 : 154,
    slotName: "fiat",
    filterable: {
      filters: Array.from(new Set(data.map(item => item.fiat)), value => ({
        text: `${getFiatFlag(value)} ${value}`,
        value
      })),
      filter: (fiat: any, record: any) => fiat.includes(record.fiat),
      multiple: true
    }
  },
  {
    title: t("rates.crypto"),
    dataIndex: "crypto",
    align: "center",
    width: isMobile.value ? 128 : 138,
    slotName: "crypto",
    filterable: {
      filters: Array.from(new Set(data.map(item => item.crypto)), value => ({
        text: value === "GRAM" ? "GRAM (TON)" : value,
        value
      })),
      filter: (crypto: any, record: any) => crypto.includes(record.crypto),
      multiple: true
    }
  },
  {
    title: t("rates.ruleColumn"),
    dataIndex: "syntax",
    slotName: "syntax",
    width: 272
  },
  {
    title: t("rates.actions"),
    slotName: "optional",
    align: "center",
    fixed: tableFixed.value,
    width: 116
  }
]);

const parseSyntax = (syntax: string) => {
  if (syntax === "" || syntax === null || syntax === undefined) return { type: "market", value: undefined };

  if (syntax.startsWith("~")) return { type: "~", value: parseFloat(syntax.substring(1)) };
  if (syntax.startsWith("+")) return { type: "fixed", value: parseFloat(syntax.substring(1)) };
  if (syntax.startsWith("-")) return { type: "fixed", value: -parseFloat(syntax.substring(1)) };
  return { type: "", value: parseFloat(syntax) };
};

const generateSyntax = () => {
  if (syntaxType.value === "market") return "";

  if (syntaxValue.value === undefined || syntaxValue.value === null) return "";

  // 格式化数值,去除末尾的0
  const formatValue = (val: number) => {
    return parseFloat(val.toFixed(6)).toString();
  };

  if (syntaxType.value === "fixed") {
    return syntaxValue.value >= 0 ? "+" + formatValue(syntaxValue.value) : "-" + formatValue(Math.abs(syntaxValue.value));
  }

  return syntaxType.value + formatValue(syntaxValue.value);
};

const getSyntaxPlaceholder = () => {
  const placeholders: Record<string, string> = {
    fixed: t("rates.offsetExample"),
    "~": t("rates.factorExample"),
    "": t("rates.fixedExample"),
    market: ""
  };
  return placeholders[syntaxType.value] ?? "";
};

const getTableSyntaxDescription = (syntax: string) => {
  if (syntax === "" || syntax === null || syntax === undefined) return t("rates.marketDescription");

  const parsed = parseSyntax(syntax);
  if (parsed.value === undefined || parsed.value === null) return "";

  // 格式化数值,去除末尾的0
  const formatValue = (val: number) => {
    return parseFloat(val.toFixed(6)).toString();
  };

  switch (parsed.type) {
    case "fixed":
      if (parsed.value > 0) return `${t("rates.baseFormula")} + ${formatValue(parsed.value)}`;
      if (parsed.value < 0) return `${t("rates.baseFormula")} - ${formatValue(Math.abs(parsed.value))}`;
      return t("rates.baseFormula");
    case "~":
      return parsed.value != 1 ? `${t("rates.baseFormula")} × ${formatValue(parsed.value)}` : t("rates.baseFormula");
    default:
      return t("rates.fixedDescription", { value: formatValue(parsed.value) });
  }
};

const getFormSyntaxDescription = () => {
  // 格式化数值,去除末尾的0
  const formatValue = (val: number) => {
    return parseFloat(val.toFixed(6)).toString();
  };

  const hasValue = syntaxValue.value !== undefined && syntaxValue.value !== null;

  switch (syntaxType.value) {
    case "market":
      return t("rates.marketHint");
    case "fixed":
      if (!hasValue) return t("rates.offsetHint");
      if ((syntaxValue.value as number) > 0) return `${t("rates.baseFormula")} + ${formatValue(syntaxValue.value as number)}`;
      if ((syntaxValue.value as number) < 0)
        return `${t("rates.baseFormula")} - ${formatValue(Math.abs(syntaxValue.value as number))}`;
      return t("rates.baseFormula");
    case "~":
      if (!hasValue) return t("rates.factorHint");
      return syntaxValue.value != 1
        ? `${t("rates.baseFormula")} × ${formatValue(syntaxValue.value as number)}`
        : t("rates.baseFormula");
    default:
      return hasValue ? t("rates.fixedDescription", { value: formatValue(syntaxValue.value as number) }) : t("rates.fixedHint");
  }
};

const handleSyntaxTypeChange = () => {
  if (syntaxType.value === "market") {
    syntaxValue.value = undefined;
  } else if (
    syntaxType.value === "~" &&
    (syntaxValue.value === undefined || syntaxValue.value === null || syntaxValue.value === 0)
  ) {
    syntaxValue.value = 1.0;
  } else if (syntaxType.value !== "~" && syntaxValue.value === 1) {
    syntaxValue.value = 0;
  }
};

const getCommonTableList = async () => {
  try {
    loading.value = true;
    const res = await getSyntaxListAPI();
    data.length = 0;
    data.push(...res.data);
  } finally {
    loading.value = false;
  }
};

const onEdit = (record: List) => {
  editForm.fiat = record.fiat;
  editForm.crypto = record.crypto;
  editForm.syntax = record.syntax;

  const parsed = parseSyntax(record.syntax);
  syntaxType.value = parsed.type;
  syntaxValue.value = parsed.value;
  editModalVisible.value = true;
};

const handleEditSubmit = async () => {
  try {
    if (!editForm.fiat || !editForm.crypto) {
      Message.error(t("rates.missingPair"));
      return false;
    }

    if (syntaxType.value !== "market") {
      if (syntaxValue.value === undefined || syntaxValue.value === null) {
        Message.error(t("rates.invalidValue"));
        return false;
      }

      if (syntaxType.value === "~") {
        if (syntaxValue.value <= 0) {
          Message.error(t("rates.invalidFactor"));
          return false;
        }
      } else if (syntaxType.value === "" && syntaxValue.value < 0) {
        Message.error(t("rates.invalidFixed"));
        return false;
      }
    }

    editLoading.value = true;
    const syntax = generateSyntax();

    await setSyntaxAPI({
      fiat: editForm.fiat,
      crypto: editForm.crypto,
      syntax: syntax
    });

    Message.success(t("rates.edited"));
    editModalVisible.value = false;
    await getCommonTableList();
    return true;
  } catch (error) {
    console.error("编辑失败:", error);
    showApiError(error, t("rates.editFailed"));
    return false;
  } finally {
    editLoading.value = false;
  }
};

const handleEditCancel = () => {
  editModalVisible.value = false;
  editFormRef.value?.resetFields();
  syntaxType.value = "";
  syntaxValue.value = undefined;
};

// 同步频率相关状态
const syncModalVisible = ref<boolean>(false);
const syncLoading = ref<boolean>(false);
const syncFormRef = ref();

const syncForm = reactive({
  minutes: 60,
  apiUrlPreset: "https://api.coingecko.com",
  customApiUrl: "",
  apiKey: "",
  historyDays: 30
});

const customApiUrlPreset = "custom";

// API 接口选项
const apiUrlOptions = [
  {
    label: "rates.official",
    value: "https://api.coingecko.com"
  },
  {
    label: "rates.cached",
    value: "https://api.bepusdt.online"
  },
  {
    label: "rates.custom",
    value: customApiUrlPreset
  }
];

const normalizeApiUrl = (value: string) => value.trim().replace(/\/+$/, "");

const builtInApiUrlValues = apiUrlOptions.filter(option => option.value !== customApiUrlPreset).map(option => option.value);

const isValidApiUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

const syncApiUrlForm = (value?: string) => {
  const apiUrl = normalizeApiUrl(value || "https://api.coingecko.com");
  if (builtInApiUrlValues.includes(apiUrl)) {
    syncForm.apiUrlPreset = apiUrl;
    syncForm.customApiUrl = "";
    return;
  }

  syncForm.apiUrlPreset = customApiUrlPreset;
  syncForm.customApiUrl = apiUrl;
};

const resetSyncForm = () => {
  syncForm.minutes = 60;
  syncApiUrlForm("https://api.coingecko.com");
  syncForm.apiKey = "";
  syncForm.historyDays = 30;
};

// 显示同步频率模态框
const showSyncModal = async () => {
  try {
    const res = await getsConfAPI({
      keys: ["rate_sync_interval", "rate_sync_coingecko_api_url", "rate_sync_coingecko_api_key", "rate_sync_history_days"]
    });

    if (res.data) {
      if (res.data.rate_sync_interval) {
        const seconds = parseInt(res.data.rate_sync_interval);
        const minutes = Math.round(seconds / 60);
        syncForm.minutes = minutes;
      } else {
        syncForm.minutes = 60;
      }

      syncApiUrlForm(res.data.rate_sync_coingecko_api_url);
      syncForm.apiKey = res.data.rate_sync_coingecko_api_key || "";
      syncForm.historyDays = res.data.rate_sync_history_days ? parseInt(res.data.rate_sync_history_days) : 30;
    } else {
      resetSyncForm();
    }
  } catch (error) {
    console.error("获取同步频率配置失败:", error);
    resetSyncForm();
    Message.warning(t("rates.defaultsUsed"));
  }

  syncModalVisible.value = true;
};

const handleSyncSubmit = async () => {
  try {
    if (!syncForm.minutes || syncForm.minutes < 10 || syncForm.minutes > 1440) {
      Message.error(t("rates.invalidInterval"));
      return false;
    }

    const apiUrl = syncForm.apiUrlPreset === customApiUrlPreset ? normalizeApiUrl(syncForm.customApiUrl) : syncForm.apiUrlPreset;
    if (!apiUrl) {
      Message.error(t("rates.missingUrl"));
      return false;
    }
    if (!isValidApiUrl(apiUrl)) {
      Message.error(t("rates.invalidUrl"));
      return false;
    }

    if (!syncForm.historyDays || syncForm.historyDays < 1 || syncForm.historyDays > 365) {
      Message.error(t("rates.invalidHistoryDays"));
      return false;
    }

    syncLoading.value = true;
    const seconds = syncForm.minutes * 60;
    if (syncForm.apiUrlPreset === customApiUrlPreset) {
      syncForm.customApiUrl = apiUrl;
    }

    await setsConfAPI([
      { key: "rate_sync_interval", value: seconds.toString() },
      { key: "rate_sync_coingecko_api_url", value: apiUrl },
      { key: "rate_sync_coingecko_api_key", value: syncForm.apiKey },
      { key: "rate_sync_history_days", value: syncForm.historyDays.toString() }
    ]);

    Message.success(t("rates.syncSaved"));
    return true;
  } catch (error) {
    console.error("设置同步配置失败:", error);
    showApiError(error, t("rates.saveFailed"));
    return false;
  } finally {
    syncLoading.value = false;
  }
};

const handleSyncCancel = () => {
  syncModalVisible.value = false;
  syncFormRef.value?.resetFields();
  resetSyncForm();
};

// 支付颗粒度相关状态
const atomModalVisible = ref<boolean>(false);
const atomLoading = ref<boolean>(false);
const atomFormRef = ref();

const atomForm = reactive({
  usdt: 0.01,
  usdc: 0.01,
  trx: 0.01,
  eth: 0.000001,
  bnb: 0.00001,
  gram: 0.01
});

const showAtomModal = async () => {
  try {
    const res = await getsConfAPI({
      keys: ["atom_usdt", "atom_usdc", "atom_trx", "atom_eth", "atom_bnb", "atom_gram"]
    });

    if (res.data) {
      console.log(res.data);
      atomForm.usdt = res.data.atom_usdt ? parseFloat(res.data.atom_usdt) : 0.01;
      atomForm.usdc = res.data.atom_usdc ? parseFloat(res.data.atom_usdc) : 0.01;
      atomForm.trx = res.data.atom_trx ? parseFloat(res.data.atom_trx) : 0.01;
      atomForm.eth = res.data.atom_eth ? parseFloat(res.data.atom_eth) : 0.000001;
      atomForm.bnb = res.data.atom_bnb ? parseFloat(res.data.atom_bnb) : 0.00001;
      atomForm.gram = res.data.atom_gram ? parseFloat(res.data.atom_gram) : 0.01;
    }
  } catch (error) {
    console.error("获取支付颗粒度配置失败:", error);
    Message.warning(t("rates.defaultsUsed"));
  }

  atomModalVisible.value = true;
};

const handleAtomSubmit = async () => {
  try {
    if (!atomForm.usdt || !atomForm.usdc || !atomForm.trx || !atomForm.eth || !atomForm.bnb || !atomForm.gram) {
      Message.error(t("rates.missingIncrement"));
      return false;
    }

    atomLoading.value = true;

    await setsConfAPI([
      { key: "atom_usdt", value: atomForm.usdt.toString() },
      { key: "atom_usdc", value: atomForm.usdc.toString() },
      { key: "atom_trx", value: atomForm.trx.toString() },
      { key: "atom_eth", value: atomForm.eth.toString() },
      { key: "atom_bnb", value: atomForm.bnb.toString() },
      { key: "atom_gram", value: atomForm.gram.toString() }
    ]);

    Message.success(t("rates.incrementsSaved"));
    return true;
  } catch (error) {
    console.error("设置支付颗粒度失败:", error);
    showApiError(error, t("rates.saveFailed"));
    return false;
  } finally {
    atomLoading.value = false;
  }
};

const handleAtomCancel = () => {
  atomModalVisible.value = false;
  atomFormRef.value?.resetFields();
  atomForm.usdt = 0.01;
  atomForm.usdc = 0.01;
  atomForm.trx = 0.01;
  atomForm.eth = 0.000001;
  atomForm.bnb = 0.00001;
  atomForm.gram = 0.01;
};

getCommonTableList();
</script>

<style lang="scss" scoped>
.fiat-display {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.syntax-display {
  display: flex;
  flex-direction: column;
  gap: 2px;

  .syntax-value {
    font-weight: 500;
    color: $color-text-1;
    overflow-wrap: anywhere;
  }

  .syntax-description {
    font-size: 12px;
    color: $color-text-2;
    min-width: 0;
    overflow-wrap: anywhere;
  }
}

.syntax-prefix {
  color: $color-primary;
  font-weight: bold;
}

.toolbar {
  margin-bottom: 16px;
}

.snow-inner :deep(.arco-table-cell) {
  padding: 8px;
  word-break: normal;
}

.snow-inner :deep(.arco-table-th:has(.arco-table-filters) .arco-table-cell) {
  padding-right: 24px;
}

@media (max-width: 768px) {
  .snow-inner :deep(.arco-table-th) {
    font-size: 12px;
    .arco-table-cell {
      padding-left: 4px;
    }
  }
}

.syntax-tip,
.sync-tip,
.atom-tip {
  padding: 8px 12px;
  background: $color-fill-1;
  border: 1px solid $color-border-2;
  border-radius: 4px;
  font-size: 13px;
  line-height: 1.5;
}

.sync-tip {
  .sync-warning {
    color: $color-danger;
  }

  hr {
    margin: 6px 0;
    border: none;
    border-top: 1px solid $color-border-2;
  }
}

:global(.rate-modal .arco-modal-body) {
  max-height: calc(100vh - 160px);
  max-height: calc(100dvh - 160px);
  padding: 16px;
  box-sizing: border-box;
}
</style>
