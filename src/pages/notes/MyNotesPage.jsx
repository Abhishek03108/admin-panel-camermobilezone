import { useEffect, useRef, useState } from "react";
import {
  Plus,
  Trash2,
  Bold,
  Italic,
  Underline,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  Strikethrough,
  Undo2,
  Redo2,
  RemoveFormatting,
  Check,
  Loader2,
  NotebookPen,
} from "lucide-react";
import { notesApi } from "../../api/notes.api.js";
import { getErrorMessage } from "../../api/axiosClient.js";
import { useToast } from "../../context/ToastContext.jsx";
import { formatDateTime } from "../../utils/formatters.js";
import Seo from "../../components/common/Seo.jsx";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";

const SAVE_DELAY_MS = 700;

/** Keep only harmless formatting when loading saved HTML into the editor. */
function clean(html) {
  const doc = new DOMParser().parseFromString(`<div>${html || ""}</div>`, "text/html");
  doc.querySelectorAll("script,style,iframe,object,embed,link,meta,form,input,button").forEach((el) => el.remove());
  doc.querySelectorAll("*").forEach((el) => {
    for (const attr of [...el.attributes]) {
      const name = attr.name.toLowerCase();
      if (name.startsWith("on") || name === "style" || name === "class" || name === "id") el.removeAttribute(attr.name);
      if ((name === "href" || name === "src") && /^\s*javascript:/i.test(attr.value)) el.removeAttribute(attr.name);
    }
  });
  return doc.body.firstChild.innerHTML;
}

const words = (html) => {
  const text = new DOMParser().parseFromString(html || "", "text/html").body.textContent || "";
  return text.trim() ? text.trim().split(/\s+/).length : 0;
};

const TOOLS = [
  { cmd: "undo", icon: Undo2, label: "Undo (⌘Z)" },
  { cmd: "redo", icon: Redo2, label: "Redo (⌘⇧Z)" },
  null,
  { cmd: "formatBlock", arg: "H1", icon: Heading1, label: "Heading" },
  { cmd: "formatBlock", arg: "H2", icon: Heading2, label: "Sub-heading" },
  null,
  { cmd: "bold", icon: Bold, label: "Bold (⌘B)" },
  { cmd: "italic", icon: Italic, label: "Italic (⌘I)" },
  { cmd: "underline", icon: Underline, label: "Underline (⌘U)" },
  { cmd: "strikeThrough", icon: Strikethrough, label: "Strikethrough" },
  null,
  { cmd: "insertUnorderedList", icon: List, label: "Bullet list" },
  { cmd: "insertOrderedList", icon: ListOrdered, label: "Numbered list" },
  null,
  { cmd: "removeFormat", icon: RemoveFormatting, label: "Clear formatting" },
];

export default function MyNotesPage() {
  const [notes, setNotes] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [saveState, setSaveState] = useState("saved"); // saved | saving | unsaved | error
  const [wordCount, setWordCount] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const editorRef = useRef(null);
  const timerRef = useRef(null);
  const pendingRef = useRef(null); // { id, content }
  const toast = useToast();

  const active = notes.find((n) => n.id === activeId) || null;

  useEffect(() => {
    notesApi
      .list()
      .then(async (res) => {
        let list = res.data.data || [];
        if (!list.length) list = [(await notesApi.create()).data.data]; // start with "Notes Page 01"
        setNotes(list);
        setActiveId(list[0].id);
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setIsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load the open page into the editor.
  useEffect(() => {
    if (!active || !editorRef.current) return;
    editorRef.current.innerHTML = clean(active.content);
    setWordCount(words(active.content));
    editorRef.current.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, isLoading]);

  const flush = async () => {
    clearTimeout(timerRef.current);
    const pending = pendingRef.current;
    if (!pending) return;
    pendingRef.current = null;
    setSaveState("saving");
    try {
      await notesApi.update(pending.id, { content: pending.content });
      setNotes((all) => all.map((n) => (n.id === pending.id ? { ...n, content: pending.content, updatedAt: new Date().toISOString() } : n)));
      setSaveState(pendingRef.current ? "unsaved" : "saved");
    } catch (err) {
      setSaveState("error");
      pendingRef.current = pendingRef.current || pending;
      toast.error(getErrorMessage(err));
    }
  };

  // Save shortly after typing stops, and before leaving the page.
  const onInput = () => {
    const content = editorRef.current.innerHTML;
    pendingRef.current = { id: activeId, content };
    setWordCount(words(content));
    setSaveState("unsaved");
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(flush, SAVE_DELAY_MS);
  };

  useEffect(() => {
    const beforeUnload = (e) => {
      if (pendingRef.current) {
        flush();
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      flush();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openPage = async (id) => {
    if (id === activeId) return;
    await flush();
    setActiveId(id);
  };

  const addPage = async () => {
    await flush();
    try {
      const res = await notesApi.create();
      setNotes((all) => [...all, res.data.data]);
      setActiveId(res.data.data.id);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const rename = async (title) => {
    const t = title.trim();
    if (!active || !t || t === active.title) return;
    setNotes((all) => all.map((n) => (n.id === active.id ? { ...n, title: t } : n)));
    try {
      await notesApi.update(active.id, { title: t });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async () => {
    const id = deleteTarget.id;
    try {
      await notesApi.remove(id);
      if (pendingRef.current?.id === id) pendingRef.current = null;
      const rest = notes.filter((n) => n.id !== id);
      if (!rest.length) {
        const res = await notesApi.create();
        rest.push(res.data.data);
      }
      setNotes(rest);
      if (activeId === id) setActiveId(rest[0].id);
      toast.success("Page deleted.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleteTarget(null);
    }
  };

  const run = (tool) => {
    editorRef.current?.focus();
    document.execCommand(tool.cmd, false, tool.arg);
    onInput();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24 text-muted">
        <Loader2 className="animate-spin" size={22} />
      </div>
    );
  }

  return (
    <div className="font-body text-ink max-w-7xl mx-auto">
      <Seo title="My Notes" description="Private notes." />

      <div className="flex flex-col lg:flex-row gap-5">
        {/* Pages */}
        <aside className="lg:w-64 shrink-0">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-lg font-semibold flex items-center gap-2">
              <NotebookPen size={18} className="text-[#F97316]" /> My Notes
            </h1>
            <button
              type="button"
              onClick={addPage}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA6A0A] rounded-lg cursor-pointer"
            >
              <Plus size={14} /> New page
            </button>
          </div>
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible pb-1">
            {notes.map((n, i) => (
              <button
                key={n.id}
                type="button"
                onClick={() => openPage(n.id)}
                className={`group text-left shrink-0 lg:shrink rounded-xl border px-3 py-2.5 transition-all cursor-pointer ${
                  n.id === activeId ? "bg-white border-[#F97316]/50 shadow-xs" : "bg-transparent border-transparent hover:bg-white hover:border-gray-200"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-muted">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-sm font-semibold truncate max-w-[180px]">{n.title}</span>
                </span>
                <span className="hidden lg:block text-[11px] text-muted mt-0.5 pl-6">
                  {words(n.content)} words · {formatDateTime(n.updatedAt)}
                </span>
              </button>
            ))}
          </nav>
        </aside>

        {/* Page */}
        <section className="flex-1 min-w-0">
          {/* Toolbar */}
          <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 bg-white border border-gray-200 rounded-xl px-2 py-1.5 shadow-xs">
            {TOOLS.map((t, i) =>
              t ? (
                <button
                  key={t.label}
                  type="button"
                  title={t.label}
                  aria-label={t.label}
                  onMouseDown={(e) => e.preventDefault()} // keep the cursor in the page
                  onClick={() => run(t)}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 cursor-pointer"
                >
                  <t.icon size={16} />
                </button>
              ) : (
                <span key={`sep-${i}`} className="w-px h-5 bg-gray-200 mx-1" />
              )
            )}
            <span className="ml-auto flex items-center gap-3 pr-1 text-xs text-muted">
              <span>{wordCount} words</span>
              <span className="flex items-center gap-1 min-w-[64px]">
                {saveState === "saving" || saveState === "unsaved" ? (
                  <>
                    <Loader2 size={12} className="animate-spin" /> Saving
                  </>
                ) : saveState === "error" ? (
                  <span className="text-red-600">Not saved</span>
                ) : (
                  <>
                    <Check size={12} className="text-emerald-600" /> Saved
                  </>
                )}
              </span>
              {active && (
                <button
                  type="button"
                  title="Delete this page"
                  onClick={() => setDeleteTarget(active)}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </span>
          </div>

          {/* Paper */}
          <div className="mt-4 bg-white border border-gray-200 rounded-xl shadow-sm mx-auto max-w-[860px] min-h-[70vh] px-6 sm:px-14 py-10 sm:py-14">
            {active && (
              <input
                key={active.id}
                defaultValue={active.title}
                onBlur={(e) => rename(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    e.currentTarget.blur();
                    editorRef.current?.focus();
                  }
                }}
                maxLength={150}
                className="w-full text-3xl font-semibold text-ink placeholder:text-gray-300 border-none outline-none bg-transparent mb-6"
                placeholder="Page title"
              />
            )}
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              spellCheck
              onInput={onInput}
              onBlur={flush}
              data-placeholder="Start typing your notes…"
              className="notes-editor min-h-[50vh] outline-none text-[15px] leading-[1.75] text-gray-800"
            />
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={remove}
        title="Delete this page?"
        description={`"${deleteTarget?.title}" and everything written on it will be permanently deleted.`}
        confirmLabel="Delete page"
      />
    </div>
  );
}
