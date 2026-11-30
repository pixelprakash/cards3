// Small shared pieces of the portal: a modal on the native <dialog> (focus stays inside, Escape closes), a question
// before anything is deleted, and short messages that say what just happened.
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { downloadDocument } from "./exports.js";

// The message of the moment. It is drawn inside whichever dialog is open as well as on the page: an open dialog covers
// everything else, and "that did not save" must never be hidden behind it.
export const ToastContext = createContext({ toast: null, say: { ok() {}, bad() {} }, close() {} });
export function Toasts({ page = false }) {
  const { toast, close } = useContext(ToastContext);
  return (
    <div className={`toasts${page ? " on-page" : ""}`} aria-live="polite">
      {toast && <div key={toast.k} className={`toast${toast.bad ? " bad" : ""}`} role={toast.bad ? "alert" : "status"}><span>{toast.text}</span>{toast.action && <button type="button" className="undo" onClick={() => { close(); toast.action.run(); }}>{toast.action.label}</button>}<button type="button" className="x" onClick={close} aria-label="Close this message">×</button></div>}
    </div>
  );
}
export function useToast() {
  const [toast, setToast] = useState(null);
  useEffect(() => { if (!toast || toast.bad) return; const t = setTimeout(() => setToast(null), toast.action ? 10000 : 4500); return () => clearTimeout(t); }, [toast]);
  const say = useMemo(() => ({ ok: (text, action) => setToast({ text, action, k: Math.random() }), bad: (text) => setToast({ text, bad: true, k: Math.random() }) }), []);
  return useMemo(() => ({ toast, say, close: () => setToast(null) }), [toast, say]);
}

// "Word" and "PDF" for one document. `make()` returns { doc, name }; the file is built in the browser when asked for.
export function DocButtons({ what, make, disabled, small = true }) {
  const { say } = useContext(ToastContext);
  const [busy, setBusy] = useState("");
  const go = async (format) => {
    setBusy(format);
    await new Promise((r) => setTimeout(r, 30));   // let "Preparing" show before a long document is built
    try { const { doc, name } = make(); say.ok(`Downloaded ${await downloadDocument(doc, format, name)}`); }
    catch (e) { console.error("[document]", e); say.bad("Could not make the file. Please try again."); }
    setBusy("");
  };
  return (
    <span className="doc-buttons">
      {[["docx", "Word"], ["pdf", "PDF"]].map(([format, label]) => <button key={format} type="button" className={`btn ghost${small ? " small" : ""}`} disabled={disabled || Boolean(busy)} aria-label={`Download ${what} as ${label}`} onClick={() => go(format)}>{busy === format ? "Preparing…" : label}</button>)}
    </span>
  );
}

export function Modal({ open, onClose, label, className = "", children }) {
  const ref = useRef(null), echo = useRef(false);
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) { echo.current = true; d.close(); }
  }, [open]);
  return (
    <dialog ref={ref} className={`modal ${className}`} aria-label={label}
      onClose={() => { if (echo.current) { echo.current = false; return; } onClose(); }}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      {open ? <>{children}<Toasts /></> : null}
    </dialog>
  );
}

// ask = { title, body, action, danger, type?: "DELETE", run: async () => {} }
export function Confirm({ ask, onClose }) {
  const [typed, setTyped] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { setTyped(""); setBusy(false); }, [ask]);
  const ready = !ask?.type || typed.trim().toUpperCase() === ask.type;
  const go = async (e) => { e.preventDefault(); if (!ready || busy) return; setBusy(true); const ok = await ask.run(); setBusy(false); if (ok !== false) onClose(); };
  return (
    <Modal open={Boolean(ask)} onClose={onClose} label={ask?.title || "Confirm"} className="small">
      {ask && (
        <form className="pad" onSubmit={go}>
          <h2>{ask.title}</h2>
          <div className="confirm-body">{ask.body}</div>
          {ask.type && <label className="field">Type {ask.type} to confirm<input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" /></label>}
          <div className="actions end">
            <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className={`btn${ask.danger ? " danger-solid" : ""}`} disabled={!ready || busy}>{busy ? "Working…" : ask.action}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}

export const Empty = ({ title, children }) => <div className="empty"><p className="empty-title">{title}</p>{children}</div>;
export const PageHead = ({ title, sub, children }) => (
  <header className="page-head"><div><h2>{title}</h2>{sub && <p className="muted">{sub}</p>}</div>{children && <div className="actions">{children}</div>}</header>
);
export const when = (iso) => (iso ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "–");
