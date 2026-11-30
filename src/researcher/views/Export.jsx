// Downloads, by what they are for: documents to read and share, and data for analysis. Test responses, excluded ones
// and the bin are left out unless asked for; each row carries its review.
import { useContext, useState } from "react";
import { guideDoc, responsesDoc, wordsDoc } from "../documents.js";
import { downloadJson, downloadLong, downloadWide, downloadXlsx } from "../exports.js";
import { words } from "../metrics.js";
import { inScope, refOf } from "../records.js";
import { DocButtons, PageHead, ToastContext } from "../ui.jsx";

const Doc = ({ title, children, ...buttons }) => <li className="doc-row"><div><h4>{title}</h4><p className="muted small">{children}</p></div><DocButtons small={false} {...buttons} /></li>;

export default function Export({ rows, sessions, reviews, report }) {
  const [scope, setScope] = useState("included");
  const [review, setReview] = useState(true);
  const { say } = useContext(ToastContext);
  const list = inScope(sessions, reviews, scope);
  const ids = new Set(list.map((s) => s.id)), chosen = rows.filter((r) => ids.has(r.id));
  const about = scope === "included" ? "Included responses only" : "Every response except those in the bin";
  const none = !list.length;
  const written = () => words(list).filter((w) => !w.ai).map((w) => ({ ...w, ref: refOf(w.id) })).sort((a, b) => a.label.localeCompare(b.label));
  const data = (make, name) => async () => { try { await make(); say.ok(`Downloaded the ${name}.`); } catch (e) { console.error("[download]", e); say.bad("Could not make the file. Please try again."); } };
  return (
    <>
      <PageHead title="Download" sub="Files are made in your browser, from the data loaded on this page." />
      <fieldset className="scope"><legend>1. Which responses?</legend>
        <label><input type="radio" name="scope" checked={scope === "included"} onChange={() => setScope("included")} /> <span><b>Included only</b> ({inScope(sessions, reviews, "included").length}): what analysis counts, with any not yet reviewed</span></label>
        <label><input type="radio" name="scope" checked={scope === "all"} onChange={() => setScope("all")} /> <span><b>All except the bin</b> ({inScope(sessions, reviews, "all").length}): also excluded and test responses, each marked</span></label>
      </fieldset>

      <h3 className="part">2. Documents to read and share</h3>
      <ul className="doc-list">
        <Doc title="Summary report" what="the summary report" make={report}>Every count and table from the analysis pages. Always counts <b>included responses only</b>, whatever is chosen above. Its lists of own answers can name people or places.</Doc>
        <Doc title="Responses in full" what="the responses in full" disabled={none} make={() => ({ doc: responsesDoc(chosen, { scope: about, review }), name: "responses-in-full" })}>One person after another, in the words and order of the exercise. {list.length} {list.length === 1 ? "response" : "responses"}.
          <label className="switch"><input type="checkbox" checked={review} onChange={(e) => setReview(e.target.checked)} />Include our review, tags and notes</label></Doc>
        <Doc title="Written answers, by question" what="the written answers" disabled={none} make={() => ({ doc: wordsDoc(written(), { scope: about }), name: "written-answers" })}>For reading across people and for coding. AI-written text is left out.</Doc>
        <Doc title="Column guide" what="the column guide" make={() => ({ doc: guideDoc(), name: "column-guide" })}>What every column in the data files means.</Doc>
      </ul>
      <p className="muted small">Word files can be edited and imported into coding software. In a PDF, English text can be searched and copied. Text in other scripts, such as Telugu or Hindi, and emoji appear correctly but as pictures, so use Word if you need to search or code them. Written answers can name people or places: read a file before sharing it.</p>

      <h3 className="part">3. Data for analysis</h3>
      <div className="download-grid">
        <button type="button" className="download" disabled={none} onClick={data(() => downloadXlsx(list, reviews, about), "Excel file")}><b>Excel (.xlsx)</b><span>Participants, answers, column guide and spark prompts, on separate sheets</span></button>
        <button type="button" className="download" disabled={none} onClick={data(() => downloadWide(list, reviews), "CSV with one row per participant")}><b>CSV: one row per participant</b><span>For SPSS, R or a spreadsheet</span></button>
        <button type="button" className="download" disabled={none} onClick={data(() => downloadLong(list), "CSV with one row per answer")}><b>CSV: one row per answer</b><span>For coding text answers. Includes AI_text, which is not the participant’s words</span></button>
        <button type="button" className="download" disabled={none} onClick={data(() => downloadJson(list, reviews), "JSON file")}><b>JSON</b><span>Everything stored, as it is stored</span></button>
      </div>
      <p className="muted small">Codes follow the design spec (GOV_Q1, PEO_MAIN, TOK_P, TRD_OPEN_lean, IDEA_EEA …), with time on each screen, skips, validation taps, the order options were shown, topic jumps, resume events and devices. Cells that start with = + - or @ are made safe for Excel. Emails are never in any of these files.</p>
    </>
  );
}
