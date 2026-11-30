// The email list, for the signed-in researcher. Kept apart from the answers: no time, no order, no session id.
//   GET     /api/emails                 -> { emails: [{ id, email }] }, alphabetical
//   POST    { email }    add one         PUT { id, email }    correct one         DELETE { id }    remove one
import { addEmail, deleteEmail, listEmails, updateEmail } from "./_db.js";
import { bodyOf, json, researcher } from "./_guard.js";

const clean = (v) => { const e = typeof v === "string" ? v.trim().toLowerCase() : ""; return e.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) ? e : ""; };
const idOf = (v) => (typeof v === "string" && /^[0-9a-f-]{36}$/.test(v) ? v : "");

export default researcher({
  GET: async (req, res) => json(res, 200, { emails: await listEmails() }),
  POST: async (req, res) => { const email = clean(bodyOf(req)?.email); return email ? json(res, 201, { email: await addEmail(email) }) : json(res, 400, { error: "Not a valid email." }); },
  PUT: async (req, res) => {
    const b = bodyOf(req) || {}, id = idOf(b.id), email = clean(b.email);
    if (!id || !email) return json(res, 400, { error: "Not a valid email." });
    return (await updateEmail(id, email)) ? json(res, 200, { email: { id, email } }) : json(res, 404, { error: "That address is no longer there." });
  },
  DELETE: async (req, res) => { const id = idOf(bodyOf(req)?.id); return id ? json(res, 200, { deleted: await deleteEmail(id) }) : json(res, 400, { error: "Not a valid address." }); },
});
