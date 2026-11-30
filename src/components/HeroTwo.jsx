// The painted hero pictures: versions 2 and 3 (they differ only in the dome) and 4 (the open book). It fits itself into the space the words leave free, opens once (under five seconds, then
// stays still, WCAG 2.2.2), and with reduced motion shows the finished picture at once. A mouse gives it gentle depth.
import { useEffect, useRef } from "react";

const OPENING_MS = 4600;
const SCENE = "Light and a stream of pages rise from it, linked by arcs of light to a banyan tree with a ring of stone seats and to other points across an evening sky. One wing is still only a dotted drawing. A path leads through a flowering meadow to the stairs.";
export const HERO_ALT = {
  2: `A university hall with an open archway and no door, whose dome is opening into leaves of coloured glass. ${SCENE}`,
  3: `A university hall with an open archway and no door, whose stone dome is turning into glass, so that light and pages can be seen inside. ${SCENE}`,
  4: "A great open book rests in an evening meadow. From its left page a paper university rises: a domed hall with a doorway cut clean through, arcades, steps, and a banyan with a ring of stone seats. The right page is not written yet: a few blank paper shapes are only part of the way up, and a pencil is drawing the next line. Loose pages and a postcard float up from it.",
};

export default function HeroTwo({ look = 2, className = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current, hero = canvas.closest(".hero-screen");
    let art = null, frame = 0, gone = false, began = 0, size = "", t = 0;
    const calm = matchMedia("(prefers-reduced-motion: reduce)"), pointer = { x: 0, y: 0 }, aim = { x: 0, y: 0 };

    // where the words are, so the building stands clear of them
    const space = () => {
      const all = hero.getBoundingClientRect(), box = (sel) => hero.querySelector(sel)?.getBoundingClientRect();
      const copy = box(".hero-copy"), cta = box(".hero-cta"), w = all.width, h = all.height;
      const aside = getComputedStyle(hero.querySelector(".hero-copy")).textAlign === "left";   // words at the side
      if (aside) {
        const left = Math.max(...[".hero-title", ".hero-lead", ".begin"].map((s) => (box(s)?.right ?? all.left) - all.left), w * 0.4);
        const x = Math.min(left + 12, w * 0.54);
        return { x, y: 70, w: w - x - 10, h: h - 96 };
      }
      const top = (copy?.bottom ?? all.top + h * 0.4) - all.top - 4, bottom = (cta?.top ?? all.top + h * 0.84) - all.top + 14;
      return { x: 0, y: top, w, h: Math.max(120, bottom - top) };
    };
    const fit = () => {
      if (!art || gone) return;
      const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(2, devicePixelRatio || 1), safe = space();
      const key = [w, h, dpr, ...Object.values(safe).map(Math.round)].join();
      if (key === size || !w || !h) return;
      size = key; art.layout({ w, h, dpr }, safe); art.draw(t, pointer);
    };
    const run = (now) => {
      frame = 0;
      if (gone || !art) return;
      began ||= now;
      t = calm.matches ? 1 : Math.min(1, Math.max(t, (now - began) / OPENING_MS));
      pointer.x += (aim.x - pointer.x) * 0.08; pointer.y += (aim.y - pointer.y) * 0.08;
      art.draw(t, pointer);
      if (t < 1 || Math.abs(aim.x - pointer.x) + Math.abs(aim.y - pointer.y) > 0.004) frame = requestAnimationFrame(run);
    };
    const wake = () => { if (!frame) frame = requestAnimationFrame(run); };
    // only while a mouse moves, and not with reduced motion
    const move = (e) => { if (e.pointerType !== "mouse" || calm.matches) return; const r = hero.getBoundingClientRect(); aim.x = ((e.clientX - r.left) / r.width) * 2 - 1; aim.y = ((e.clientY - r.top) / r.height) * 2 - 1; wake(); };
    const rest = () => { aim.x = 0; aim.y = 0; wake(); };
    const watch = new ResizeObserver(() => { fit(); });

    import("../art/hero2.js").then(async ({ createHero }) => {
      await Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 700))]);   // the words set the space
      if (gone) return;
      art = createHero(canvas, { dome: { 2: "leaves", 3: "glass", 4: "book" }[look] });
      if (calm.matches) t = 1;
      fit(); canvas.classList.add("ready"); wake();
      watch.observe(hero); const copy = hero.querySelector(".hero-copy"); if (copy) watch.observe(copy);
      hero.addEventListener("pointermove", move); hero.addEventListener("pointerleave", rest);
    }).catch((e) => console.error("[hero]", e));   // the sky-coloured background stays, and the words work as before

    return () => { gone = true; cancelAnimationFrame(frame); watch.disconnect(); hero?.removeEventListener("pointermove", move); hero?.removeEventListener("pointerleave", rest); };
  }, []);
  return <canvas ref={ref} className={`hero-two ${className}`} role="img" aria-label={HERO_ALT[look]} />;
}
