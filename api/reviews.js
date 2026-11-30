// Reviews: the research team's decision about each response (include, exclude, test, bin), with tags and a note.
// They are kept beside the answers, which are never changed.
//   GET /api/reviews                                    -> { reviews }
//   PUT /api/reviews   { ids: [...], status }           the same decision for several responses
//   PUT /api/reviews   { ids: [one], status?, tags?, note? }
//   DELETE /api/reviews { ids: [...] }                    back to "not reviewed" (only the review goes; used by Undo)
import { deleteReviews, listReviews, saveReview } from "./_db.js";
import { bodyOf, json, researcher, text } from "./_guard.js";

export const STATUSES = ["include", "exclude", "test", "bin"];
const SESSION = /^[a-z0-9_-]{6,40}$/;
const idsOf = (b) => { const ids = Array.isArray(b.ids) ? [...new Set(b.ids)] : []; return ids.length && ids.length <= 500 && ids.every((i) => typeof i === "string" && SESSION.test(i)) ? ids : null; };

export default researcher({
  GET: async (req, res) => json(res, 200, { reviews: await listReviews() }),
  PUT: async (req, res) => {
    const b = bodyOf(req) || {};
    const ids = idsOf(b);
    if (!ids) return json(res, 400, { error: "Choose between 1 and 500 responses." });
    const status = b.status === undefined ? null : STATUSES.includes(b.status) ? b.status : false;
    if (status === false) return json(res, 400, { error: "Not a known status." });
    const tags = b.tags === undefined ? null : Array.isArray(b.tags) ? [...new Set(b.tags.map((t) => text(t, 30)).filter(Boolean))].slice(0, 12) : false;
    const note = b.note === undefined ? null : typeof b.note === "string" ? b.note.slice(0, 4000) : false;
    if (tags === false || note === false) return json(res, 400, { error: "Not a valid review." });
    if ((tags !== null || note !== null) && ids.length > 1) return json(res, 400, { error: "Tags and notes are saved one response at a time." });
    if (status === null && tags === null && note === null) return json(res, 400, { error: "Nothing to change." });
    const reviews = [];
    for (const id of ids) reviews.push(await saveReview(id, { status, tags, note }));
    return json(res, 200, { reviews });
  },
  DELETE: async (req, res) => {
    const ids = idsOf(bodyOf(req) || {});
    if (!ids) return json(res, 400, { error: "Choose between 1 and 500 responses." });
    return json(res, 200, { removed: await deleteReviews(ids) });
  },
});
