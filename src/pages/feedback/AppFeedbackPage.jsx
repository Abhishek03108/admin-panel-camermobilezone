import { useEffect, useState } from "react";
import { Star, Search, MessageSquareHeart, Inbox, ThumbsUp, ThumbsDown, Smartphone, Mail, ExternalLink, Check, Download, Copy } from "lucide-react";
import { appFeedbackApi } from "../../api/appFeedback.api.js";
import { getErrorMessage } from "../../api/axiosClient.js";
import { useToast } from "../../context/ToastContext.jsx";
import { formatDateTime, timeAgo } from "../../utils/formatters.js";
import Seo from "../../components/common/Seo.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import Badge from "../../components/common/Badge.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import Loader from "../../components/common/Loader.jsx";

const PUBLIC_URL = "https://www.cameramobilezone.com/app-feedback";
// Must match APP_FEEDBACK_CATEGORIES in the backend.
const CATEGORIES = [
  "Bug / something broken",
  "Design & ease of use",
  "Speed & performance",
  "Feature request",
  "Payments & checkout",
  "Orders & delivery",
  "Notifications",
  "Other",
];
const STATUSES = ["New", "Reviewed", "Resolved"];
const STATUS_TONE = { New: "accent", Reviewed: "neutral", Resolved: "verify" };

function Stars({ value, size = 14 }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} className={n <= Math.round(value) ? "fill-[#F97316] text-[#F97316]" : "text-gray-300"} />
      ))}
    </span>
  );
}

function FeedbackCard({ item, onSaved }) {
  const [note, setNote] = useState(item.adminNote || "");
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const save = async (patch) => {
    setSaving(true);
    try {
      const res = await appFeedbackApi.update(item.id, patch);
      onSaved(res.data.data);
      toast.success("Saved.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`bg-white border rounded-2xl p-5 ${item.status === "New" ? "border-[#F97316]/40" : "border-gray-200"}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {item.kind === "download_issue" ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                <Download size={15} className="text-[#EA6A0A]" /> {item.issueType}
              </span>
            ) : (
              <>
                <Stars value={item.rating} size={16} />
                <span className="text-xs font-semibold text-ink">{item.category}</span>
              </>
            )}
            <Badge tone={STATUS_TONE[item.status] || "neutral"}>{item.status}</Badge>
            {item.wouldRecommend === true && (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-700"><ThumbsUp size={12} /> Would recommend</span>
            )}
            {item.wouldRecommend === false && (
              <span className="inline-flex items-center gap-1 text-xs text-red-600"><ThumbsDown size={12} /> Not yet</span>
            )}
          </div>
          <p className="mt-1 text-xs text-muted" title={formatDateTime(item.createdAt)}>
            {item.fullName} · {timeAgo(item.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              disabled={saving || item.status === s}
              onClick={() => save({ status: s })}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer disabled:cursor-default ${
                item.status === s ? "bg-gray-900 text-white border-gray-900" : "bg-white text-muted border-gray-200 hover:text-ink"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink">{item.message}</p>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <a href={`mailto:${item.email}?subject=${encodeURIComponent("Your Camera Mobile Zone app feedback")}`} className="inline-flex items-center gap-1 hover:text-[#EA6A0A]">
          <Mail size={12} /> {item.email}
        </a>
        {item.playEmail && (
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(item.playEmail)}
            title="Copy, then add it to the Play Console tester list"
            className="inline-flex items-center gap-1 font-semibold text-ink cursor-pointer hover:text-[#EA6A0A]"
          >
            <Copy size={12} /> Play account: {item.playEmail}
          </button>
        )}
        {item.deviceModel && <span className="inline-flex items-center gap-1"><Smartphone size={12} /> {item.deviceModel}</span>}
        {item.androidVersion && <span>Android {item.androidVersion}</span>}
        {item.appVersion && <span>App {item.appVersion}</span>}
      </div>

      <div className="mt-3 flex gap-2">
        <input
          value={note}
          maxLength={1000}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Internal note (e.g. fixed in next update)"
          className="flex-1 min-w-0 text-sm bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 focus:bg-white focus:border-[#F97316] outline-none"
        />
        {note !== (item.adminNote || "") && (
          <button
            type="button"
            disabled={saving}
            onClick={() => save({ adminNote: note })}
            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-gray-900 rounded-xl cursor-pointer disabled:opacity-50"
          >
            <Check size={13} /> Save note
          </button>
        )}
      </div>
    </div>
  );
}

/** Feedback sent from /app-feedback (app testers and customers). */
export default function AppFeedbackPage() {
  const [stats, setStats] = useState(null);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [kind, setKind] = useState("feedback");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [rating, setRating] = useState("");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const toast = useToast();

  const loadStats = () =>
    appFeedbackApi.stats().then((res) => setStats(res.data.data)).catch((err) => toast.error(getErrorMessage(err)));

  const load = async (p = page) => {
    setIsLoading(true);
    try {
      const params = { page: p, limit: 20, kind };
      if (status) params.status = status;
      if (category) params.category = category;
      if (rating) params.rating = rating;
      if (search.trim()) params.search = search.trim();
      const res = await appFeedbackApi.list(params);
      setRows(res.data.data || []);
      setMeta(res.data.meta || null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      load(1);
    }, search ? 300 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, status, category, rating, search]);

  useEffect(() => {
    load(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const total = stats?.total || 0;
  const recommendPct = stats?.recommendAnswered ? Math.round((stats.recommendYes / stats.recommendAnswered) * 100) : null;
  const countFor = (r) => stats?.byRating?.find((x) => x.rating === r)?.count || 0;

  return (
    <div className="font-body text-ink max-w-6xl mx-auto space-y-6">
      <Seo title="App Feedback" description="Feedback from app testers and customers." />
      <PageHeader
        title={<span>App Feedback</span>}
        description="What testers and customers say about the app, sent from the website's App Feedback page."
        actions={
          <a
            href={PUBLIC_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-ink bg-white border border-gray-200 hover:bg-gray-50 rounded-xl"
          >
            <ExternalLink size={14} /> Open feedback page
          </a>
        }
      />

      <div className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm flex flex-wrap items-center gap-2">
        <span className="text-muted">Public link (use it as the Play Console <b className="text-ink">Feedback URL</b>):</span>
        <code className="font-mono text-ink select-all">{PUBLIC_URL}</code>
        <button
          type="button"
          onClick={() => navigator.clipboard?.writeText(PUBLIC_URL).then(() => toast.success("Link copied."))}
          className="text-xs font-semibold text-[#EA6A0A] cursor-pointer"
        >
          Copy
        </button>
      </div>

      {/* Feedback vs install problems */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200">
        {[
          { id: "feedback", label: "Feedback", count: stats?.newCount },
          { id: "download_issue", label: "Install problems", count: stats?.downloadIssues?.newCount },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setKind(t.id);
              setCategory("");
              setRating("");
            }}
            className={`-mb-px inline-flex items-center gap-2 border-b-2 px-1 pb-3 mr-5 text-sm font-semibold cursor-pointer ${
              kind === t.id ? "border-[#F97316] text-ink" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t.label}
            {t.count > 0 && <span className="rounded-full bg-[#F97316] px-2 py-0.5 text-[11px] text-white">{t.count} new</span>}
          </button>
        ))}
      </div>

      {kind === "download_issue" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-white border border-gray-200 rounded-2xl p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Install problems</p>
            <p className="mt-1 text-3xl font-semibold text-ink tabular-nums">{stats?.downloadIssues?.total ?? "—"}</p>
            <p className="text-xs text-muted">
              {stats?.downloadIssues?.newCount ?? 0} new · {stats?.downloadIssues?.resolved ?? 0} resolved
            </p>
            <button
              type="button"
              onClick={async () => {
                const res = await appFeedbackApi.list({ kind: "download_issue", status: "New", limit: 100 });
                const emails = [...new Set((res.data.data || []).map((r) => r.playEmail).filter(Boolean))];
                if (!emails.length) return toast.success("No new requests with a Play account.");
                await navigator.clipboard?.writeText(emails.join(","));
                toast.success(`Copied ${emails.length} Play account emails. Paste them into the Play Console tester list.`);
              }}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-gray-900 rounded-xl cursor-pointer"
            >
              <Copy size={13} /> Copy new Play emails
            </button>
          </div>
          <div className="lg:col-span-2 bg-white border border-gray-200 rounded-2xl p-5">
            <p className="text-sm font-semibold text-ink mb-3">What goes wrong</p>
            {stats?.downloadIssues?.byIssue?.length ? (
              <ul className="space-y-2">
                {stats.downloadIssues.byIssue.map((r) => (
                  <li key={r.issueType} className="flex items-center gap-3 text-sm">
                    <span className="w-64 truncate">{r.issueType}</span>
                    <span className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                      <span
                        className="block h-full bg-[#F97316] rounded-full"
                        style={{ width: `${(r.count / Math.max(...stats.downloadIssues.byIssue.map((x) => x.count))) * 100}%` }}
                      />
                    </span>
                    <span className="w-8 text-right tabular-nums text-muted">{r.count}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No install problems reported. 🎉</p>
            )}
          </div>
        </div>
      )}

      {/* Summary */}
      {kind === "feedback" && (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-gray-200 rounded-2xl p-5 flex items-center gap-5">
          <div className="text-center">
            <p className="text-4xl font-semibold text-ink tabular-nums">{stats ? stats.averageRating.toFixed(1) : "—"}</p>
            <Stars value={stats?.averageRating || 0} />
            <p className="mt-1 text-xs text-muted">{total} reviews</p>
          </div>
          <div className="flex-1 space-y-1.5">
            {[5, 4, 3, 2, 1].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRating(rating === String(r) ? "" : String(r))}
                className={`w-full flex items-center gap-2 text-xs cursor-pointer ${rating === String(r) ? "font-semibold" : ""}`}
              >
                <span className="w-3 text-muted">{r}</span>
                <span className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                  <span className="block h-full bg-[#F97316] rounded-full" style={{ width: `${total ? (countFor(r) / total) * 100 : 0}%` }} />
                </span>
                <span className="w-6 text-right text-muted tabular-nums">{countFor(r)}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 lg:grid-cols-1 gap-3">
          {[
            { icon: Inbox, label: "New, unread", value: stats?.newCount ?? "—" },
            { icon: MessageSquareHeart, label: "Last 7 days", value: stats?.last7Days ?? "—" },
            { icon: ThumbsUp, label: "Would recommend", value: recommendPct == null ? "—" : `${recommendPct}%` },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="bg-white border border-gray-200 rounded-2xl px-4 py-3 flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-gray-700"><Icon size={16} /></span>
              <div>
                <p className="text-lg font-semibold text-ink tabular-nums leading-tight">{value}</p>
                <p className="text-xs text-muted">{label}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="bg-white border border-gray-200 rounded-2xl p-5">
          <p className="text-sm font-semibold text-ink mb-3">By topic</p>
          {stats?.byCategory?.length ? (
            <ul className="space-y-2">
              {stats.byCategory.map((c) => (
                <li key={c.category}>
                  <button
                    type="button"
                    onClick={() => setCategory(category === c.category ? "" : c.category)}
                    className={`w-full flex items-center justify-between gap-2 text-sm cursor-pointer ${category === c.category ? "font-semibold" : ""}`}
                  >
                    <span className="truncate text-left">{c.category}</span>
                    <span className="text-muted tabular-nums whitespace-nowrap">
                      {c.count} · {c.averageRating.toFixed(1)}★
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No feedback yet.</p>
          )}
        </div>
      </div>

      )}

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email or message..."
            className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:border-[#F97316] outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          {["", ...STATUSES].map((s) => (
            <button
              key={s || "all"}
              type="button"
              onClick={() => setStatus(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                status === s ? "bg-gray-900 text-white border-gray-900" : "bg-white text-muted border-gray-200 hover:text-ink"
              }`}
            >
              {s || "All"}
            </button>
          ))}
          {kind === "feedback" && <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="text-xs font-semibold bg-white border border-gray-200 rounded-xl px-3 py-1.5 outline-none"
          >
            <option value="">All topics</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>}
          {(category || rating) && (
            <button type="button" onClick={() => { setCategory(""); setRating(""); }} className="text-xs font-semibold text-[#EA6A0A] cursor-pointer">
              Clear filters
            </button>
          )}
        </div>
      </div>

      {isLoading && !rows.length ? (
        <Loader />
      ) : rows.length ? (
        <div className="space-y-3">
          {rows.map((item) => (
            <FeedbackCard
              key={item.id}
              item={item}
              onSaved={(updated) => {
                setRows((all) => all.map((r) => (r.id === updated.id ? updated : r)));
                loadStats();
              }}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center text-sm text-muted">
          {kind === "download_issue" ? "No install problems match." : "No feedback matches."} Share <span className="font-mono text-ink">{PUBLIC_URL}</span> with your testers.
        </div>
      )}

      <Pagination meta={meta} onPageChange={setPage} />
    </div>
  );
}
