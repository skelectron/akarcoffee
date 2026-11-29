import { CHANNEL_LABEL, STATUS_LABEL, type OrderStatus } from "@/lib/orders";

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: "bg-amber-50 text-amber-800",
  confirmed: "bg-sky-50 text-sky-800",
  shipped: "bg-violet-50 text-violet-800",
  completed: "bg-emerald-50 text-emerald-800",
  cancelled: "bg-red-50 text-red-700",
};
const CHANNEL_STYLE: Record<string, string> = {
  website: "bg-[#f3ece2] text-bark",
  manual: "bg-stone-100 text-stone-700",
  etsy: "bg-[#fff1e6] text-[#d5641c]",
};
const pill = "inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium";

export const StatusBadge = ({ status }: { status: OrderStatus }) => <span className={`${pill} ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>;
export const PaidBadge = ({ paid }: { paid: boolean }) => (
  <span className={`${pill} ${paid ? "bg-emerald-50 text-emerald-800" : "bg-stone-100 text-stone-600"}`}>{paid ? "Lunas" : "Belum bayar"}</span>
);
export const ChannelBadge = ({ channel }: { channel: string }) => (
  <span className={`${pill} ${CHANNEL_STYLE[channel] ?? "bg-stone-100"}`}>{CHANNEL_LABEL[channel] ?? channel}</span>
);
export const money = (n: number, currency: string) =>
  currency === "IDR" ? "Rp" + Math.round(Number(n)).toLocaleString("id-ID") : "$" + Number(n).toFixed(2);
