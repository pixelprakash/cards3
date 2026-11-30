import { displayName } from "../state/model.js";

const swap = (t, from, to) => (t && from && to && from !== to ? t.split(from).join(to) : t || "");

// The story the participant is keeping, or none: one they removed, or passed over for the summary, is not used anywhere.
export const keptStory = (s) => (s.ai?.status === "done" && s.ai.text && (s.ai.use || "story") === "story" ? s.ai : null);

// The story as the participant sees it now. The AI's own words are kept exactly as written (for the researcher);
// a name change is applied when the text is shown, and to the participant's own edited copy.
export function storyText(s) {
  const ai = s.ai; if (!ai) return "";
  if (ai.editText?.trim()) return ai.editText;
  return swap(ai.text, ai.generatedFor, displayName(s));
}
export const storyTitle = (s) => swap(s.ai?.title, s.ai?.generatedFor, displayName(s));
export { swap };
