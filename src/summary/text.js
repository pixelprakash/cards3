import { displayName } from "../state/model.js";

const swap = (t, from, to) => (t && from && to && from !== to ? t.split(from).join(to) : t || "");

// The summary as the participant sees it now. The AI's own words are kept exactly as written (for the researcher);
// a name change is applied when the text is shown, and to the participant's own edited copy.
export function summaryText(s) {
  const ai = s.ai; if (!ai) return "";
  if (ai.editText?.trim()) return ai.editText;
  return swap(ai.text, ai.generatedFor, displayName(s));
}
export { swap };
