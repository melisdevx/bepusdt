import { computed } from "vue";
import { useI18n } from "vue-i18n";

interface List {
  id: number;
  order_id: string;
  trade_id: string;
  trade_type: string;
  rate: string;
  amount: string;
  money: number;
  address: string;
  from_address: string;
  status: number;
  name: string;
  api_type: string;
  return_url: string;
  notify_url: string;
  notify_num: number;
  notify_state: number;
  ref_hash: string;
  ref_block_num: number;
  expired_at: string;
  confirmed_at?: string;
  created_at?: string;
  updated_at?: string;
}

interface FormData {
  form: {
    order_id: string;
    trade_id: string;
    trade_type: string;
    address: string;
    status?: number;
    createTime: string[];
  };
  search: boolean;
}

interface AddForm {
  name: string;
  address: string;
  trade_type: string;
  remark: string;
  other_notify: number;
}

interface ModForm {
  id: number;
  name: string;
  status: number;
  address: string;
  trade_type: string;
  remark: string;
  other_notify: number;
}

interface Pagination {
  showPageSize: boolean;
  showTotal: boolean;
  current: number;
  pageSize: number;
  total: number;
}

export type { List, FormData, Pagination, AddForm, ModForm };

const orderStatuses: Record<number, { color: string; key: string }> = {
  1: { color: "blue", key: "orders.waiting" },
  2: { color: "green", key: "orders.paid" },
  3: { color: "gray", key: "orders.expired" },
  4: { color: "gold", key: "orders.canceled" },
  5: { color: "pinkpurple", key: "orders.confirming" },
  6: { color: "red", key: "orders.failed" }
};

export function useOrderStatus() {
  const { t } = useI18n();
  const getStatusColor = (status: number) => orderStatuses[status]?.color || "gray";
  const getStatusText = (status: number) => t(orderStatuses[status]?.key || "orders.unknown");
  const statusOptions = computed(() =>
    Object.keys(orderStatuses)
      .map(Number)
      .map(value => ({ value, label: getStatusText(value) }))
  );
  return { getStatusColor, getStatusText, statusOptions };
}
