import { useEffect, useState } from "react";

export function useMedia(query) {
  const get = () => typeof matchMedia !== "undefined" && matchMedia(query).matches;
  const [on, setOn] = useState(get);
  useEffect(() => {
    const m = matchMedia(query); const f = () => setOn(m.matches);
    f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f);
  }, [query]);
  return on;
}
// The wide layout: the world on the left, the questions on the right
export const useWide = () => useMedia("(min-width: 1000px)");

// Which landmarks are new on this screen, so they can be seen arriving. On the Halfway screen they all rise, one by one.
// What has already been seen is remembered for the length of the visit.
let seen = null;
export function useFreshLandmarks(done, screen) {
  const [shown, setShown] = useState({ screen: "", list: [] });
  if (shown.screen !== screen) {
    const list = screen === "S17" ? done : seen === null ? [] : done.filter((x) => !seen.has(x));
    seen = new Set([...(seen || []), ...done]);
    setShown({ screen, list });
    return list;
  }
  return shown.list;
}
