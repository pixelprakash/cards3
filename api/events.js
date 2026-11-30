// Events: the conferences and workshops whose links carry a tag (?e=CODE). Deleting one never deletes a response.
//   GET /api/events                      -> { events }
//   POST / PUT   { code, name, held_on, notes }
//   DELETE       { code }
import { createEvent, deleteEvent, listEvents, updateEvent } from "./_db.js";
import { bodyOf, json, researcher, text } from "./_guard.js";

const CODE = /^[A-Za-z0-9_-]{1,40}$/;   // the same rule the study page uses to read ?e=
function eventOf(req, res) {
  const b = bodyOf(req) || {};
  const e = { code: text(b.code, 41), name: text(b.name, 120), held_on: text(b.held_on, 10), notes: text(b.notes, 1000) };
  if (!CODE.test(e.code)) { json(res, 400, { error: "The code may use letters, numbers, - and _ (40 at most), for example AIU-2026-DEL." }); return null; }
  if (e.held_on && !/^\d{4}-\d\d-\d\d$/.test(e.held_on)) { json(res, 400, { error: "Not a valid date." }); return null; }
  return e;
}

export default researcher({
  GET: async (req, res) => json(res, 200, { events: await listEvents() }),
  POST: async (req, res) => { const e = eventOf(req, res); if (!e) return; return (await createEvent(e)) ? json(res, 201, { event: e }) : json(res, 409, { error: "An event with this code already exists." }); },
  PUT: async (req, res) => { const e = eventOf(req, res); if (!e) return; return (await updateEvent(e)) ? json(res, 200, { event: e }) : json(res, 404, { error: "That event is no longer there." }); },
  DELETE: async (req, res) => json(res, 200, { deleted: await deleteEvent(text(bodyOf(req)?.code, 40)) }),
});
