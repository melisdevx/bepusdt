import axios from "axios";

import { Message } from "@arco-design/web-vue";
import { useUserInfoStore } from "@/store/modules/user-info";
import pinia from "@/store/index";
import i18n from "@/lang";
import { serverErrorKeys } from "@/lang/modules/errors";

declare module "axios" {
  interface AxiosInstance {
    (config: AxiosRequestConfig): Promise<any>;
  }
}

// 创建axios实例
const service = axios.create();

// 请求拦截器
service.interceptors.request.use(
  function (config: any) {
    // 发送请求之前做什么
    // 获取token鉴权
    let userInfo: any = {};
    if (localStorage.getItem("user-info")) {
      userInfo = JSON.parse(localStorage.getItem("user-info") as string);
    }
    if (userInfo?.token) {
      // 有token，在请求头中携带token
      config.headers.Authorization = userInfo.token;
    }
    return config;
  },
  function (error: any) {
    // 请求错误
    return Promise.reject(error);
  }
);

const errorPrefixes = new Map([
  ["不支持的交易类型: ", "unsupportedMethod"],
  ["同步异常: ", "syncFailed"],
  ["发送测试失败：", "testFailed"],
  ["failed to create order: ", "orderFailed"],
  ["failed to update order urls: ", "orderUrlsFailed"],
  ["商户系统必须响应 success 或 ok 才会认定回调成功，实际响应：", "merchantReply"]
]);

// Translate only known API messages at display time. Preserve unknown diagnostics.
export function localizeApiError(message?: string): string {
  const { t } = i18n.global;
  if (!message || typeof message !== "string") return t("errors.requestFailed");

  if (message === "Network Error") return t("errors.requestFailed");
  const key = serverErrorKeys.get(message);
  if (key) return t(`errors.${key}`);

  const range = message.match(/^(?:failed to create order: )?交易金额必须在 ([\d.-]+) - ([\d.-]+) 之间$/);
  if (range) return t("errors.amountRange", { min: range[1], max: range[2] });

  const merchantStatus = message.match(/^商户系统返回状态码错误：(\d+)（必须是200）$/);
  if (merchantStatus) return t("errors.merchantStatus", { status: merchantStatus[1] });

  const httpStatus = message.match(/^Request failed with status code (\d+)$/);
  if (httpStatus) return t("errors.httpStatus", { status: httpStatus[1] });

  for (const [prefix, name] of errorPrefixes) {
    if (message.startsWith(prefix)) return t(`errors.${name}`, { detail: message.slice(prefix.length) });
  }
  return message;
}

// Both the response interceptor and the form may handle the same rejected request.
const reportedErrors = new WeakSet<object>();
export function showApiError(error: unknown, message = i18n.global.t("errors.requestFailed")) {
  if (error && typeof error === "object") {
    if (reportedErrors.has(error)) return;
    reportedErrors.add(error);
  }
  Message.error(message);
}

// 响应拦截器
service.interceptors.response.use(
  function (response: any) {
    if (response.status != 200) {
      showApiError(response.data, i18n.global.t("errors.unavailable"));

      return Promise.reject(response.data);
    }

    let res = response.data;
    if (res.code == 400) {
      showApiError(res, localizeApiError(res.msg || res.data?.message || res.message));

      return Promise.reject(res);
    }

    if (res.code == 403) {
      // 清除 localStorage
      localStorage.removeItem("user-info");

      // 清除 Pinia store 中的 token 和用户信息
      const userStore = useUserInfoStore(pinia);
      userStore.logOut();

      // 跳转到登录页（保留当前路径前缀，如 /admin）
      const basePath = window.location.pathname.split("#")[0];
      window.location.href = `${basePath}#/login`;

      return Promise.reject(res);
    }
    if (res.code == 404) {
      showApiError(res, i18n.global.t("errors.timeout"));

      return Promise.reject(res);
    }
    if (res.code != 200) {
      showApiError(res, localizeApiError(res.message || res.msg || res.data?.message));

      return Promise.reject(res);
    }

    // 返回数据
    return Promise.resolve(res);
  },
  function (error: any) {
    // 处理 HTTP 错误状态码
    if (error.response) {
      if (error.response.status === 403) {
        localStorage.removeItem("user-info");
        const userStore = useUserInfoStore(pinia);
        userStore.logOut();

        showApiError(error, i18n.global.t("errors.sessionExpired"));

        const basePath = window.location.pathname.split("#")[0];

        window.location.href = `${basePath}#/login`;
      } else {
        showApiError(error, localizeApiError(error.message));
      }
    } else {
      showApiError(error);
    }
    return Promise.reject(error);
  }
);

export default service;
