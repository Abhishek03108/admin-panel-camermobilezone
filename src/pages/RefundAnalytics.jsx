import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RotateCcw, Percent, Receipt, Timer, AlertTriangle, CheckCircle2, ArrowUpRight } from "lucide-react";
import { dashboardApi } from "../api/dashboard.api.js";
import { getErrorMessage } from "../api/axiosClient.js";
import { useToast } from "../context/ToastContext.jsx";
import { formatDateTime } from "../utils/formatters.js";

const RANGES = [
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "365d", label: "12 months" },
  { value: "all", label: "All time" },
];

const npr = (n) => `NPR ${Math.round(Number(n) || 0).toLocaleString("en-IN")}`;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function Kpi({ icon: Icon, label, value, sub }) {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-muted uppercase tracking-wider">
        <span className="w-7 h-7 rounded-lg bg-gray-100 text-gray-700 flex items-center justify-center">
          <Icon size={15} />
        </span>
        {label}
      </div>
      <p className="mt-2 text-2xl font-semibold text-ink tabular-nums">{value}</p>
      {sub && <p className="text-xs text-muted mt-0.5">{sub}</p>}
    </div>
  );
}

function Card({ title, right, children }) {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        {right}
      </div>
      {children}
    </div>
  );
}

/** Dashboard section: how much was refunded, why, how, and 7-day promise breaches. */
export default function RefundAnalytics() {
  const [range, setRange] = useState("30d");
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    setIsLoading(true);
    dashboardApi
      .refunds(range)
      .then((res) => setData(res.data.data))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setIsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range]);

  const t = data?.totals;
  const maxReason = Math.max(1, ...(data?.byReason || []).map((r) => r.count));
  const maxMonth = Math.max(1, ...(data?.monthly || []).map((m) => m.amount));
  const rangeLabel = RANGES.find((r) => r.value === range)?.label.toLowerCase();

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink flex items-center gap-2">
            <RotateCcw size={18} /> Refunds
          </h2>
          <p className="text-sm text-muted">
            {data
              ? `${npr(data.lifetime.refundedAmount)} refunded on ${data.lifetime.refundedOrders} orders since launch · net revenue ${npr(data.lifetime.netRevenue)}`
              : "Loading…"}
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1">
          {RANGES.map((r) => (
            <button
              key={r.value}
              type="button"
              onClick={() => setRange(r.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                range === r.value ? "bg-gray-900 text-white" : "text-muted hover:text-ink"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* 7-day dispatch promise */}
      {data &&
        (data.overdue.count > 0 ? (
          <div className="rounded-2xl border-2 border-[#F97316] bg-[#FFF1E6] p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-[#9A3412]">
              <AlertTriangle size={17} /> {data.overdue.count} paid {data.overdue.count === 1 ? "order has" : "orders have"} not shipped
              in 7 days: the 7-Day Dispatch Promise says refund {data.overdue.count === 1 ? "it" : "them"}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {data.overdue.orders.map((o) => (
                <Link
                  key={o.id}
                  to={`/orders/${o.id}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-white border border-orange-200 px-3 py-2 text-sm hover:border-[#F97316] transition-all"
                >
                  <span className="font-mono font-semibold text-ink">{o.publicId}</span>
                  <span className="text-muted">{o.customerName || "Customer"}</span>
                  <span className="font-semibold text-[#C2410C]">{o.daysWaiting}d</span>
                  <span className="text-muted">{npr(o.totalAmount)}</span>
                  <ArrowUpRight size={14} className="text-muted" />
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 flex items-center gap-2">
            <CheckCircle2 size={17} /> 7-Day Dispatch Promise: every paid order has shipped within 7 days.
          </div>
        ))}

      <div className={`space-y-4 transition-opacity ${isLoading ? "opacity-50" : ""}`}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Kpi icon={RotateCcw} label="Refunded" value={t ? npr(t.refundedAmount) : "—"} sub={`in the last ${rangeLabel}`} />
          <Kpi
            icon={Receipt}
            label="Orders refunded"
            value={t?.refundedOrders ?? "—"}
            sub={t ? `${t.fullRefunds} full · ${t.partialRefunds} partial` : null}
          />
          <Kpi
            icon={Percent}
            label="Refund rate"
            value={t ? `${t.refundRate.toFixed(1)}%` : "—"}
            sub={t ? `of ${t.paidOrders} paid orders placed` : null}
          />
          <Kpi
            icon={Timer}
            label="Average refund"
            value={t ? npr(t.averageRefund) : "—"}
            sub={t && t.refundedOrders ? `${t.averageDaysToRefund.toFixed(1)} days from order to refund` : null}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-3">
            <Card title="Why orders were refunded">
              {data?.byReason?.length ? (
                <div className="space-y-3">
                  {data.byReason.map((r) => (
                    <div key={r.reason}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-medium text-ink">{r.reason}</span>
                        <span className="text-muted tabular-nums whitespace-nowrap">
                          <b className="text-ink">{r.count}</b> · {npr(r.amount)} ·{" "}
                          {t?.refundedOrders ? Math.round((r.count / t.refundedOrders) * 100) : 0}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 rounded-full bg-gray-100 overflow-hidden">
                        <div className="h-full rounded-full bg-[#F97316]" style={{ width: `${(r.count / maxReason) * 100}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted">No refunds in the last {rangeLabel}.</p>
              )}
            </Card>
          </div>
          <div className="lg:col-span-2">
            <Card title="How the money went back">
              {data?.byMethod?.length ? (
                <ul className="divide-y divide-gray-100">
                  {data.byMethod.map((m) => (
                    <li key={m.method} className="flex items-center justify-between py-2.5 text-sm first:pt-0 last:pb-0">
                      <span className="font-medium text-ink">{m.method}</span>
                      <span className="text-muted tabular-nums">
                        {m.count} · <b className="text-ink">{npr(m.amount)}</b>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">Nothing yet.</p>
              )}
            </Card>
          </div>
        </div>

        <Card title="Refunds per month" right={<span className="text-xs text-muted">Last 12 months</span>}>
          <div className="flex items-end gap-1.5 h-40">
            {(data?.monthly || []).map((m) => {
              const [y, mo] = m.month.split("-");
              return (
                <div key={m.month} className="flex-1 flex flex-col items-center justify-end h-full gap-1 min-w-0">
                  {m.count > 0 && <span className="text-[10px] font-semibold text-ink tabular-nums">{m.count}</span>}
                  <div
                    title={`${MONTHS[Number(mo) - 1]} ${y}: ${m.count} refunds, ${npr(m.amount)}`}
                    className={`w-full max-w-[36px] rounded-t-md ${m.amount > 0 ? "bg-gray-900" : "bg-gray-100"}`}
                    style={{ height: m.amount > 0 ? `${Math.max(6, (m.amount / maxMonth) * 100)}%` : "4px" }}
                  />
                  <span className="text-[10px] text-muted">{MONTHS[Number(mo) - 1]}</span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card title="Latest refunds">
          {data?.recent?.length ? (
            <div className="overflow-x-auto -mx-5">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted uppercase tracking-wider">
                    <th className="px-5 pb-2 font-semibold">Order</th>
                    <th className="px-3 pb-2 font-semibold">Customer</th>
                    <th className="px-3 pb-2 font-semibold">Amount</th>
                    <th className="px-3 pb-2 font-semibold">Reason</th>
                    <th className="px-3 pb-2 font-semibold">Via</th>
                    <th className="px-5 pb-2 font-semibold">Refunded</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.recent.map((r) => (
                    <tr key={r.id}>
                      <td className="px-5 py-2.5">
                        <Link to={`/orders/${r.id}`} className="font-mono font-semibold text-[#EA6A0A] hover:underline">
                          {r.publicId}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 text-ink">{r.customerName || "—"}</td>
                      <td className="px-3 py-2.5 font-semibold text-ink tabular-nums whitespace-nowrap">
                        {npr(r.refundAmount)}
                        {r.refundAmount < r.totalAmount - 0.01 && <span className="ml-1 text-xs font-normal text-muted">partial</span>}
                      </td>
                      <td className="px-3 py-2.5 text-muted">{r.refundReason || "—"}</td>
                      <td className="px-3 py-2.5 text-muted">{r.refundMethod || "—"}</td>
                      <td className="px-5 py-2.5 text-muted whitespace-nowrap">{formatDateTime(r.refundedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted">
              No refunds yet. Open an order and use <b>Issue Refund</b> to record one.
            </p>
          )}
        </Card>
      </div>
    </section>
  );
}
