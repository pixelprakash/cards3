import { useId, useMemo } from "react";
import { ALT, iconSVG, sceneSVG } from "../art/scene.js";
import { useDesign } from "../state/design.js";
import { paintingAlt, paintingURL } from "./LightArt.jsx";

// One place in the visual world. The art is generated from fixed code (never from what anyone typed),
// so setting it as markup is safe.
export default function World({ scene, done = [], fresh = [], className = "", decorative = false, uid }) {
  const auto = useId();
  const id = uid || `w${String(auto).replace(/[^A-Za-z0-9]/g, "")}`;
  const key = done.join(",");
  const news = fresh.join(",");
  const html = useMemo(() => ({ __html: sceneSVG(scene, { uid: id, done: key ? key.split(",") : [], fresh: news ? news.split(",") : [], title: decorative ? "" : ALT[scene] || "" }) }), [scene, key, news, id, decorative]);
  const light = useDesign().look === "A";
  // two different elements, so that switching replaces the whole picture
  if (light) return <div className={`world light ${className}`} key="a"><img src={paintingURL(scene)} alt={decorative ? "" : paintingAlt(scene)} width="1000" height="1000" decoding="async" /></div>;
  return <div className={`world ${className}`} key="b" dangerouslySetInnerHTML={html} />;
}

export function PlaceIcon({ scene, className = "" }) {
  const auto = useId();
  const html = useMemo(() => ({ __html: iconSVG(scene, { uid: `i${String(auto).replace(/[^A-Za-z0-9]/g, "")}` }) }), [scene, auto]);
  const light = useDesign().look === "A";
  if (light) return <span className={`place-icon light ${className}`} key="a"><img src={paintingURL(scene)} alt="" width="64" height="64" loading="lazy" /></span>;
  return <span className={`place-icon ${className}`} key="b" dangerouslySetInnerHTML={html} />;
}

export function BrandMark({ light = false }) {
  return (
    <span className={`brand${light ? " light" : ""}`}>
      <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" focusable="false">
        <circle cx="16" cy="16" r="16" fill="#2440C8" />
        <circle cx="16" cy="14.5" r="6.5" fill="#FFB55E" />
        <path d="M0.8 21C7 16.5 12 18 17 20.5S27 21 31.4 18.5A16 16 0 0 1 0.8 21Z" fill="#F2A7B4" />
        <path d="M2.4 24.2C9 20.8 15 22.5 20 24S26.5 24.5 30 22.8A16 16 0 0 1 2.4 24.2Z" fill="#7CC66B" />
      </svg>
      <span className="brand-name">Futures of Learning</span>
    </span>
  );
}
