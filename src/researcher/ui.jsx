// Small shared pieces of the portal: a modal on the native <dialog> (focus stays inside, Escape closes), a question
// before anything is deleted, and short messages that say what just happened.
import { useEffect, useRef, useState } from "react";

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
      {open ? children : null}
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

export function useToast() {
  const [toast, setToast] = useState(null);
  useEffect(() => { if (!toast || toast.bad) return; const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); }, [toast]);
  const view = (
    <div className="toasts" aria-live="polite">
      {toast && <div className={`toast${toast.bad ? " bad" : ""}`} role={toast.bad ? "alert" : "status"}><span>{toast.text}</span><button type="button" onClick={() => setToast(null)} aria-label="Close this message">×</button></div>}
    </div>
  );
  return [view, { ok: (text) => setToast({ text, k: Math.random() }), bad: (text) => setToast({ text, bad: true, k: Math.random() }) }];
}

export const Empty = ({ title, children }) => <div className="empty"><p className="empty-title">{title}</p>{children}</div>;
export const PageHead = ({ title, sub, children }) => (
  <header className="page-head"><div><h2>{title}</h2>{sub && <p className="muted">{sub}</p>}</div>{children && <div className="actions">{children}</div>}</header>
);
export const when = (iso) => (iso ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "–");
