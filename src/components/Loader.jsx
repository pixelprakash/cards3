// The waiting picture: the sun of the study coming up over its coloured mist. It is small, so it costs almost nothing to
// animate. It rises three times (under five seconds, WCAG 2.2.2) and then stays up. It appears only if the wait is long
// enough to notice, so a quick load never flashes it.
export default function Loader({ label = "Loading", className = "" }) {
  return (
    <div className={`loader ${className}`} role="status">
      <svg viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" focusable="false">
        <circle cx="48" cy="48" r="48" fill="#2440C8" />
        <circle className="loader-sun" cx="48" cy="44" r="18" fill="#FFC46B" />
        <path d="M2.5 63C20 49 36 53 51 61s30 9 42.5 1A48 48 0 0 1 2.5 63Z" fill="#F2A7B4" />
        <path d="M7 72.5C27 62 45 66 60 71s19 1 29.5-1.5A48 48 0 0 1 7 72.5Z" fill="#7CC66B" />
      </svg>
      <p>{label}</p>
    </div>
  );
}
