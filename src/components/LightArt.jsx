// Design A's pictures: the research pack's watercolours, one for each screen (public/img/light, the same files the
// earlier version of the app used).
import { TOPICS } from "../content/screens.js";

const PAINTED = new Set("01 02 03 04 05 06 07 08 09 10 12 13 14 15 17 18 19 20 22 24 25 27 29 30 31 32 33 35 36 37 38 39 42 43 45 46 47".split(" ").map((n) => `S${n}`));
const NAMED = { launch: "S01", opening: "S04", study: "S01", halfway: "S17", alive: "S42", offline: "S45" };
const MOTIF = {
  start: "soft hills and a river under a rising sun", gov: "a round table with people", mem: "an open doorway", people: "a tree with people under it",
  org: "steps of blocks", spaces: "a house, a workshop and a tree", ped: "a lamp over an open book", dis: "three circles that overlap",
  show: "an easel with a ribbon", work: "a water wheel", tech: "a network of lights over a person", time: "a path under three suns",
  else: "a seedling", act: "jars, pillars, one tree, a seesaw and a spring", life: "a river landscape at dusk",
};

export const hasPainting = (id) => PAINTED.has(id);
// a screen id, a topic id or one of the world's own scene names → the screen whose painting shows it
export function paintingFor(scene) {
  if (PAINTED.has(scene)) return scene;
  if (NAMED[scene]) return NAMED[scene];
  const first = TOPICS.find((t) => t.id === scene)?.screens.find((s) => PAINTED.has(s));
  return first || "S01";
}
export const paintingURL = (scene) => `/img/light/${paintingFor(scene)}.webp`;
export function paintingAlt(scene) {
  const id = paintingFor(scene);
  if (id === "S01") return "Watercolour painting: a sun rising through coloured layers of mist, with two small green bushes";
  const theme = TOPICS.find((t) => t.screens.includes(id))?.theme;
  return `Watercolour painting: ${MOTIF[theme] ?? MOTIF.start}`;
}
