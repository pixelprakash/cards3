// Screen order, topics and the progress line (spec sections 2 and 7).
import { ORDER, DETAIL_SCREENS, TOPICS, STAGES, THEMES } from "../content/screens.js";
import { hasAnswer } from "./required.js";
import { aa } from "./contrast.js";
import { LANDMARKS } from "../art/scene.js";

export const idx = (id) => ORDER.indexOf(id);
export const topicOf = (id) => TOPICS.find((t) => t.screens.includes(id)) || null;
export const stageOf = (id) => {
  if (id === "S01" || id === "S02") return null;
  if (id === "S17") return "shape";
  if (id === "S42") return "bring";
  return topicOf(id)?.stage ?? null;
};

export const detailOn = (session) => session.a?.S17?.path === "DETAIL";

// The screens this participant will see, in order.
export function visible(session) {
  const on = detailOn(session);
  return ORDER.filter((id) => on || !DETAIL_SCREENS.includes(id));
}
export const nextOf = (session, id) => { const v = visible(session); return v[v.indexOf(id) + 1] ?? null; };
export const prevOf = (session, id) => { const v = visible(session); const i = v.indexOf(id); return i > 0 ? v[i - 1] : null; };

// The furthest screen reached; routes beyond it are not open yet.
export const reached = (session) => Math.max(idx(session.furthest || "S01"), 0);
export const canOpen = (session, id) => {
  if (!ORDER.includes(id)) return false;
  if (id === "S42") return Boolean(session.submittedAt) || reached(session) >= idx("S42");
  return idx(id) <= reached(session);
};

export const topicsOf = (stageId, session) =>
  TOPICS.filter((t) => t.stage === stageId && (!t.detail || detailOn(session) || reached(session) >= idx(t.screens[0])));

// A topic is done when the participant has moved past its last screen. Skipped topics count as done (spec 7).
// What the Topics list says about a topic that is behind the participant: "Done" only if something there was answered.
export function topicNote(topic, session, state) {
  if (state !== "done") return "";
  if (topic.screens.includes("S03")) return String(session.name?.first || "").trim() ? "Done" : "Skipped";
  if (topic.screens.includes("S38")) return reached(session) > idx("S38") ? "Done" : "Skipped";   // nothing to fill in: it is read
  if (topic.screens.some((id) => hasAnswer(id, session))) return "Done";
  return topic.screens.some((id) => session.para?.screens?.[id]?.visits) ? "Skipped" : "Not opened";
}
export function topicState(topic, session, currentId) {
  const last = Math.max(...topic.screens.map(idx));
  const first = Math.min(...topic.screens.map(idx));
  const skippedDetail = topic.detail && !detailOn(session) && reached(session) >= idx("S30");
  if (skippedDetail) return "done";
  if (topic.screens.includes(currentId)) return "current";
  if (reached(session) > last) return "done";
  if (reached(session) >= first) return "open";
  return "todo";
}

// Fill of each of the 4 stage bars, from 0 to 1. Fills by topic: each topic adds one equal step.
export function progress(session, currentId) {
  const cur = stageOf(currentId);
  const curStageIdx = STAGES.findIndex((s) => s.id === cur);
  return STAGES.map((s, i) => {
    const topics = TOPICS.filter((t) => t.stage === s.id && (!t.detail || detailOn(session)));
    if (!topics.length) return 1;
    if (curStageIdx >= 0 && i < curStageIdx) return 1;
    if (curStageIdx >= 0 && i > curStageIdx) return 0;
    if (curStageIdx < 0) return 0;
    let done = 0;
    for (const t of topics) { if (topicState(t, session, currentId) === "done") done++; }
    const onTopic = topics.some((t) => t.screens.includes(currentId)) || currentId === "S17";
    const add = currentId === "S17" || currentId === "S42" ? 0 : onTopic ? 0.5 : 0;
    return Math.min(1, (done + add) / topics.length);
  });
}

const raw = (id) => {
  if (id === "S42" || id === "S40") return THEMES.life;
  if (id === "S17") return THEMES.start;
  return THEMES[topicOf(id)?.theme] ?? THEMES.start;
};
// main colour, second colour, and the main colour made darker if text in it would fail AA on white
export const themeOf = (id) => { const t = raw(id); return { ...t, text: aa(t.main) }; };

// Which place in the visual world a screen shows
const SCREEN_SCENE = { S01: "launch", S02: "consent", S03: "name", S17: "halfway", S20: "cred", S36: "about", S37: "about", S38: "meet", S39: "look", S40: "postcard", S42: "alive", S43: "study" };
export const sceneFor = (screenId) => SCREEN_SCENE[screenId] || topicOf(screenId)?.id || "name";

// The topics whose landmark now stands in the participant's world: those they have been to and moved past.
// (A detail topic they never opened adds nothing.) The landmark is the same whatever was answered.
export function landmarks(session) {
  const at = reached(session);
  return LANDMARKS.filter((tid) => {
    const t = TOPICS.find((x) => x.id === tid);
    if (!t || (t.detail && !detailOn(session))) return false;
    return at > Math.max(...t.screens.map(idx));
  });
}
