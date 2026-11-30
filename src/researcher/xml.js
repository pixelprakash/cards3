// Text made safe to put inside XML (Excel and Word files). Characters XML cannot hold, including half of a broken
// surrogate pair, would make the whole file unreadable, so they are dropped.
// eslint-disable-next-line no-control-regex
export const cleanXml = (s) => String(s ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "").replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "");
export const escapeXml = (s) => cleanXml(s).replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]);
