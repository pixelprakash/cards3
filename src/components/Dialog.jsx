import { useEffect, useRef } from "react";

// A modal sheet on the native <dialog>: focus is trapped and Escape closes it. `onClose` is called once per close.
export default function Dialog({ open, onClose, label, children, className = "" }) {
  const ref = useRef(null);
  const echo = useRef(false);   // closing from code also fires "close"; that echo must not be reported as the user's own close
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) { echo.current = true; d.close(); }
  }, [open]);
  return (
    <dialog ref={ref} className={`sheet ${className}`} aria-label={label}
      onClose={() => { if (echo.current) { echo.current = false; return; } onClose?.(); }}
      onClick={(e) => { if (e.target === ref.current) onClose?.(); }}>
      {open ? children : null}
    </dialog>
  );
}
