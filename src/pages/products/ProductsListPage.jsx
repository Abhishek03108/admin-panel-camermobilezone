import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Plus,
  Pencil,
  Trash2,
  Package,
  Search,
  Tag,
  Layers,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { productsApi } from "../../api/products.api.js";
import { categoriesApi } from "../../api/taxonomy.api.js";
import { getErrorMessage } from "../../api/axiosClient.js";
import { useToast } from "../../context/ToastContext.jsx";
import { formatCurrency, formatDateTime, timeAgo } from "../../utils/formatters.js";
import Seo from "../../components/common/Seo.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import Badge from "../../components/common/Badge.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";

// Motion Animation Variants
const containerVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, staggerChildren: 0.05 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 300, damping: 25 },
  },
};

export default function ProductsListPage() {
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const category = searchParams.get("category") || "";
  const subCategory = searchParams.get("sub") || "";
  const query = searchParams.get("q") || "";
  // Filters live in the URL, so they survive opening a product and coming back.
  const setParams = (changes, options) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, String(v)) : next.delete(k)));
      return next;
    }, options);
  const setPage = (p) => setParams({ page: p > 1 ? p : "" });
  const location = useLocation();
  const [search, setSearch] = useState(query);
  const [categories, setCategories] = useState([]);
  const requestRef = useRef(0);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const toast = useToast();

  const load = async (p = page) => {
    const request = ++requestRef.current; // a slower, older reply must not replace a newer one
    setIsLoading(true);
    try {
      const params = { page: p, limit: 15 };
      if (category) params.category = category;
      if (subCategory) params.subCategory = subCategory;
      if (query) params.search = query;
      const res = await productsApi.list(params);
      if (request !== requestRef.current) return;
      setProducts(res.data.data);
      setMeta(res.data.meta);
    } catch (err) {
      if (request === requestRef.current) toast.error(getErrorMessage(err));
    } finally {
      if (request === requestRef.current) setIsLoading(false);
    }
  };

  useEffect(() => {
    load(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, category, subCategory, query]);

  useEffect(() => {
    categoriesApi
      .list()
      .then((res) => setCategories(res.data.data || []))
      .catch((err) => toast.error(getErrorMessage(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Searches the whole catalog shortly after typing stops.
  useEffect(() => {
    if (search.trim() === query) return undefined;
    const t = setTimeout(() => setParams({ q: search.trim(), page: "" }, { replace: true }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const subCategories = categories.find((c) => c.id === category)?.subCategories || [];
  const pill = (active) =>
    `px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap ${
      active ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-600 border-gray-200 hover:text-gray-900 hover:border-gray-300"
    }`;

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6 pb-12 text-gray-900"
    >
      <Seo title="Products" description="Manage the product catalog." />

      <PageHeader
        title="Product Catalog"
        description="Every field shown on the storefront — pricing, specs, inspection reports, and media."
        actions={
          <Link
            to="/products/new"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA6A0A] rounded-xl transition-all shadow-xs cursor-pointer"
          >
            <Plus size={16} /> New Product
          </Link>
        }
      />

      {/* Main Table Card */}
      <motion.div
        variants={cardVariants}
        className="bg-white border border-gray-200 rounded-2xl shadow-xs overflow-hidden"
      >
        {/* Search & Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 border-b border-gray-100 bg-gray-50/50">
          <div className="relative flex-1 max-w-sm">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              className="w-full text-xs font-medium text-gray-900 placeholder:text-gray-400 bg-white border border-gray-200 rounded-xl pl-9 pr-3 py-2 focus:border-[#F97316] focus:ring-2 focus:ring-orange-100 transition-all outline-none"
              placeholder="Search catalog by name…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {meta && (
            <span className="text-xs font-semibold text-gray-400 bg-white px-3 py-1.5 rounded-full border border-gray-100">
              Showing {products.length} of {meta.totalItems ?? products.length} Items
            </span>
          )}
        </div>

        {/* Category filters */}
        <div className="px-4 py-3 border-b border-gray-100 space-y-2.5">
          <div className="flex flex-wrap gap-2">
            <button type="button" className={pill(!category)} onClick={() => setParams({ category: "", sub: "", page: "" })}>
              All
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                className={pill(category === c.id)}
                onClick={() => setParams({ category: c.id, sub: "", page: "" })}
              >
                {c.name}
              </button>
            ))}
          </div>
          {subCategories.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-gray-400 mr-1">Sub-category:</span>
              {[{ id: "", name: "All" }, ...subCategories].map((sc) => (
                <button
                  key={sc.id || "all"}
                  type="button"
                  onClick={() => setParams({ sub: sc.id, page: "" })}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                    subCategory === sc.id
                      ? "bg-orange-50 text-[#EA6A0A] border-[#F97316]/40"
                      : "bg-white text-gray-500 border-gray-200 hover:text-gray-900"
                  }`}
                >
                  {sc.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Data Table */}
        <DataTable
          isLoading={isLoading}
          rows={products}
          emptyTitle="No products found"
          emptyDescription={
            category || query ? "Nothing matches this category or search." : "Add your first product to start populating the store catalog."
          }
          columns={[
            {
              key: "product",
              header: "Product Detail",
              render: (p) => (
                <div className="flex items-center gap-3.5 min-w-[240px]">
                  {p.images?.[0]?.imageUrl ? (
                    <img
                      src={p.images[0].imageUrl}
                      alt={p.name}
                      className="w-11 h-11 rounded-xl object-cover bg-gray-50 border border-gray-100 shadow-xs shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center shrink-0">
                      <Package size={18} className="text-gray-400" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-gray-900 line-clamp-1">
                      {p.name}
                    </p>
                    <p className="text-xs font-semibold text-gray-400 flex items-center gap-1 mt-0.5">
                      <Tag size={11} className="text-gray-300" />
                      {p.brand?.name || "Unbranded"}
                    </p>
                  </div>
                </div>
              ),
            },
            {
              key: "category",
              header: "Category",
              render: (p) => (
                <div className="text-xs font-medium text-gray-600 flex items-center gap-1">
                  <Layers size={13} className="text-gray-400" />
                  <span>
                    {p.category?.name || "—"}
                    {p.subCategory && (
                      <span className="text-gray-400"> / {p.subCategory.name}</span>
                    )}
                  </span>
                </div>
              ),
            },
            {
              key: "listed",
              header: "Listed On",
              render: (p) => (
                <div className="whitespace-nowrap">
                  <p className="text-xs font-semibold text-gray-900">{formatDateTime(p.createdAt)}</p>
                  <p className="text-xs text-gray-400">{timeAgo(p.createdAt)}</p>
                </div>
              ),
            },
            {
              key: "price",
              header: "Pricing",
              render: (p) => (
                <div>
                  <p className="text-xs font-semibold text-gray-900 font-heading">
                    {formatCurrency(p.sellingPrice)}
                  </p>
                  {p.originalPrice && p.originalPrice > p.sellingPrice && (
                    <p className="text-xs font-medium text-gray-400 line-through">
                      {formatCurrency(p.originalPrice)}
                    </p>
                  )}
                </div>
              ),
            },
            {
              key: "stock",
              header: "Stock Level",
              render: (p) => (
                <Badge
                  tone={
                    p.stock === 0
                      ? "danger"
                      : p.stock < 5
                      ? "accent"
                      : "verify"
                  }
                >
                  {p.stock === 0 ? "Out of Stock" : `${p.stock} units`}
                </Badge>
              ),
            },
            {
              key: "status",
              header: "Visibility",
              render: (p) => (
                <Badge tone={p.isActive ? "verify" : "neutral"}>
                  {p.isActive ? "Active" : "Hidden"}
                </Badge>
              ),
            },
            {
              key: "actions",
              header: "",
              headClassName: "text-right",
              className: "text-right",
              render: (p) => (
                <div className="flex justify-end items-center gap-1">
                  <Link
                    to={`/products/${p.id}`}
                    state={{ backTo: location.pathname + location.search }}
                    className="p-2 text-gray-500 hover:text-[#F97316] hover:bg-orange-50 rounded-lg transition-colors cursor-pointer"
                    title="Edit Product"
                  >
                    <Pencil size={15} />
                  </Link>
                  <button
                    className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                    onClick={() => setDeleteTarget(p)}
                    title="Delete Product"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ),
            },
          ]}
        />

        <div className="p-4 border-t border-gray-100">
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      </motion.div>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Product?"
        description={`"${deleteTarget?.name}" along with its images, specifications, and associated customer reviews will be permanently removed.`}
        confirmLabel="Delete Product"
        onConfirm={async () => {
          try {
            await productsApi.remove(deleteTarget.id);
            toast.success("Product deleted successfully.");
            setDeleteTarget(null);
            load();
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
      />
    </motion.div>
  );
}