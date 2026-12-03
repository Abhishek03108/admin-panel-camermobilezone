import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, Search, Loader2, Users, Calendar, MailPlus, Download } from "lucide-react";
import { usersApi } from "../../api/users.api.js";
import { getErrorMessage } from "../../api/axiosClient.js";
import { useToast } from "../../context/ToastContext.jsx";
import { formatDate, initials } from "../../utils/formatters.js";
import Seo from "../../components/common/Seo.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import Badge from "../../components/common/Badge.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";
import WelcomeEmailStatus from "./WelcomeEmailStatus.jsx";
import { deactivationLabel } from "./deactivation.js";
import PlatformBadges from "./PlatformBadges.jsx";

// Helper for smooth manual loader delays to prevent layout flickering
const delay = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

export default function UsersListPage() {
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [welcome, setWelcome] = useState(null); // { pending, bulk: { running, total, sent, failed } }
  const [confirmBulk, setConfirmBulk] = useState(false);
  const toast = useToast();
  const [exporting, setExporting] = useState(false);

  // Every active customer's email, one per line (the format Play Console's
  // tester list upload accepts). Pages through the normal users list.
  const downloadEmails = async () => {
    setExporting(true);
    try {
      const emails = new Set();
      for (let p = 1, pages = 1; p <= pages; p++) {
        const res = await usersApi.list({ page: p, limit: 100, isActive: true });
        pages = res.data.meta?.totalPages || 1;
        for (const u of res.data.data || []) {
          const email = String(u.email || "").trim().toLowerCase();
          if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) emails.add(email);
        }
      }
      const blob = new Blob([[...emails].join("\n") + "\n"], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `customer-emails-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${emails.size} customer emails.`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const loadWelcome = async () => {
    try {
      const res = await usersApi.welcomeSummary();
      setWelcome(res.data.data);
      return res.data.data;
    } catch {
      return null;
    }
  };

  // While a bulk send runs, refresh progress every few seconds; reload the list when it ends.
  useEffect(() => {
    loadWelcome();
  }, []);
  useEffect(() => {
    if (!welcome?.bulk?.running) return;
    const t = setInterval(async () => {
      const next = await loadWelcome();
      if (next && !next.bulk.running) load(page);
    }, 3000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [welcome?.bulk?.running]);

  const sendAllWelcomes = async () => {
    try {
      const res = await usersApi.sendPendingWelcomes();
      toast.success(res.data.message);
      await loadWelcome();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const markWelcomed = (id, sentAt) => {
    setUsers((list) => list.map((u) => (u.id === id ? { ...u, welcomeEmailSentAt: sentAt } : u)));
    loadWelcome();
  };

  const load = async (p = page) => {
    setIsLoading(true);
    const start = Date.now();
    try {
      const params = { page: p, limit: 20 };
      if (search) params.search = search;
      const res = await usersApi.list(params);
      setUsers(res.data.data || []);
      setMeta(res.data.meta);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      const elapsed = Date.now() - start;
      if (elapsed < 350) await delay(350 - elapsed);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      load(1);
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  useEffect(() => {
    load(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  return (
    <div className="font-body text-ink max-w-6xl mx-auto space-y-7">
      <Seo title="Users" description="Manage customer accounts." />

      <PageHeader
        title={<span>Users</span>}
        description="Customer accounts registered on the storefront."
        actions={
          <button
            type="button"
            onClick={downloadEmails}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-ink bg-white border border-line hover:bg-panel rounded-xl transition-all cursor-pointer disabled:opacity-50"
            title="One email per line: upload it in Play Console → Testing → Closed testing → Testers"
          >
            {exporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            {exporting ? "Preparing…" : "Download emails (CSV)"}
          </button>
        }
      />

      {/* Welcome emails — each customer is welcomed only once */}
      {welcome?.bulk?.running ? (
        <div className="flex items-center gap-3 rounded-2xl border border-accent/25 bg-accent/5 px-5 py-4 text-sm">
          <Loader2 size={18} className="animate-spin text-accent shrink-0" />
          <span className="font-semibold text-ink">
            Sending welcome emails… {welcome.bulk.sent + welcome.bulk.failed} of {welcome.bulk.total}
          </span>
          {welcome.bulk.failed > 0 && <span className="text-danger font-mono text-xs">{welcome.bulk.failed} failed</span>}
        </div>
      ) : welcome?.pending > 0 ? (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between rounded-2xl border border-accent/25 bg-accent/5 px-5 py-4">
          <div className="flex items-center gap-3 text-sm">
            <MailPlus size={20} className="text-accent shrink-0" />
            <span>
              <span className="font-semibold text-ink">{welcome.pending}</span>{" "}
              <span className="text-ink">{welcome.pending === 1 ? "customer hasn't" : "customers haven't"} received a welcome email yet.</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setConfirmBulk(true)}
            className="shrink-0 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent/90 transition-all cursor-pointer"
          >
            Send to all {welcome.pending}
          </button>
        </div>
      ) : null}

      <div className="bg-white rounded-2xl border border-line shadow-2xs overflow-hidden">
        {/* Search Header Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-5 border-b border-line bg-panel/30">
          <div className="relative w-full sm:max-w-md">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              className="w-full bg-panel/50 hover:bg-panel focus:bg-white border border-line rounded-xl pl-10 pr-4 py-2.5 text-base font-body text-ink placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all"
              placeholder="Search by name, email, or mobile..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {meta?.total > 0 && (
            <div className="text-sm font-mono font-semibold text-muted self-end sm:self-center">
              Total Customers: <span className="text-ink font-semibold">{meta.total}</span>
            </div>
          )}
        </div>

        {/* Data Table */}
        <DataTable
          isLoading={isLoading}
          rows={users}
          emptyTitle="No users found"
          columns={[
            {
              key: "user",
              header: "User",
              render: (u) => (
                <div className="flex items-center gap-3.5 py-1">
                  <div className="w-10 h-10 rounded-xl bg-accent/10 text-accent font-heading font-semibold flex items-center justify-center text-sm shrink-0 border border-accent/20">
                    {initials(u.fullName || "User")}
                  </div>
                  <div className="min-w-0">
                    <p className="text-base font-semibold text-ink font-heading truncate">{u.fullName || "N/A"}</p>
                    <p className="text-xs font-mono text-muted mt-0.5 truncate">{u.publicId || u.id}</p>
                  </div>
                </div>
              ),
            },
            {
              key: "contact",
              header: "Contact Details",
              render: (u) => (
                <div className="py-1">
                  <p className="text-sm font-semibold text-ink">{u.email || "—"}</p>
                  <p className="text-xs font-mono text-muted mt-0.5">{u.mobile || "No mobile registered"}</p>
                </div>
              ),
            },
            {
              key: "promo",
              header: "Promotions",
              render: (u) => (
                <Badge tone={u.isAllowedToGetPromotionalEmail ? "verify" : "neutral"}>
                  {u.isAllowedToGetPromotionalEmail ? "Opted In" : "Opted Out"}
                </Badge>
              ),
            },
            {
              key: "joined",
              header: "Joined Date",
              render: (u) => {
                // Fix: Check both createdAt and created_at
                const rawDate = u.createdAt || u.created_at;
                return (
                  <div className="flex items-center gap-1.5 text-sm font-mono text-muted">
                    <Calendar size={14} className="text-muted/70 shrink-0" />
                    <span>{rawDate ? formatDate(rawDate) : "—"}</span>
                  </div>
                );
              },
            },
            {
              key: "uses",
              header: "Uses",
              render: (u) => <PlatformBadges user={u} showLast={false} />,
            },
            {
              key: "welcome",
              header: "Welcome Email",
              render: (u) => <WelcomeEmailStatus user={u} onWelcomed={(at) => markWelcomed(u.id, at)} />,
            },
            {
              key: "status",
              header: "Account Status",
              render: (u) => (
                <div className="space-y-1">
                  <Badge tone={u.isActive ? "verify" : "danger"}>
                    {u.isActive ? "Active" : "Deactivated"}
                  </Badge>
                  {!u.isActive && u.deactivationReason && (
                    <p className="text-xs text-muted">{deactivationLabel(u.deactivationReason).text}</p>
                  )}
                  {u.paymentRejectionCount > 0 && (
                    <p className="text-xs font-semibold text-danger">Payment rejected ×{u.paymentRejectionCount}</p>
                  )}
                </div>
              ),
            },
            {
              key: "actions",
              header: "",
              headClassName: "text-right",
              className: "text-right",
              render: (u) => (
                <Link 
                  to={`/users/${u.id}`} 
                  className="p-2.5 inline-flex items-center justify-center rounded-xl border border-line text-muted hover:text-accent hover:border-accent/40 hover:bg-panel transition-all cursor-pointer"
                  title="View User Details"
                >
                  <Eye size={16} />
                </Link>
              ),
            },
          ]}
        />

        {/* Footer Pagination */}
        <div className="p-4 border-t border-line bg-panel/20">
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      </div>

      <ConfirmDialog
        open={confirmBulk}
        onClose={() => setConfirmBulk(false)}
        title={`Send welcome email to ${welcome?.pending ?? 0} customers?`}
        description="Each customer who hasn't been welcomed yet gets the welcome email once. Customers who were already welcomed are skipped."
        confirmLabel="Send welcome emails"
        onConfirm={async () => {
          setConfirmBulk(false);
          await sendAllWelcomes();
        }}
      />
    </div>
  );
}