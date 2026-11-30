// Downloads. Test responses, excluded ones and the bin are left out unless asked for; each row carries its review.
import { useState } from "react";
import { downloadJson, downloadLong, downloadWide, downloadXlsx } from "../exports.js";
import { inScope } from "../records.js";
import { PageHead } from "../ui.jsx";

export default function Export({ sessions, reviews }) {
  const [scope, setScope] = useState("included");
  const list = inScope(sessions, reviews, scope);
  const about = scope === "included" ? "Included responses only" : "Every response except those in the bin (see review_status)";
  return (
    <>
      <PageHead title="Download" sub="Files are made in your browser. Cells that start with = + - or @ are made safe for Excel." />
      <fieldset className="scope"><legend>Which responses?</legend>
        <label><input type="radio" name="scope" checked={scope === "included"} onChange={() => setScope("included")} /> <span><b>Included only</b> ({inScope(sessions, reviews, "included").length}) — what analysis counts</span></label>
        <label><input type="radio" name="scope" checked={scope === "all"} onChange={() => setScope("all")} /> <span><b>All except the bin</b> ({inScope(sessions, reviews, "all").length}) — also excluded and test responses, marked in review_status</span></label>
      </fieldset>
      <div className="download-grid">
        <button type="button" className="download" disabled={!list.length} onClick={() => downloadXlsx(list, reviews, about)}><b>Excel (.xlsx)</b><span>Participants, answers and the spark prompts, on separate sheets</span></button>
        <button type="button" className="download" disabled={!list.length} onClick={() => downloadWide(list, reviews)}><b>CSV: one row per participant</b><span>For SPSS, R or a spreadsheet</span></button>
        <button type="button" className="download" disabled={!list.length} onClick={() => downloadLong(list)}><b>CSV: one row per answer</b><span>For coding text answers</span></button>
        <button type="button" className="download" disabled={!list.length} onClick={() => downloadJson(list, reviews)}><b>JSON</b><span>Everything stored, as it is stored</span></button>
      </div>
      <p className="muted">Codes follow the design spec (GOV_Q1, PEO_MAIN, TOK_P, TRD_OPEN_lean, IDEA_EEA …), with time on each screen, skips, validation taps, the order options were shown, topic jumps, resume events and devices. Emails are never in these files.</p>
    </>
  );
}
