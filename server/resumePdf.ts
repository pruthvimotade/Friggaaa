import { inflateSync } from "node:zlib";

// Deliberately narrow text extractor. Never execute embedded actions or open links.
const unsupported = "Cannot read this PDF. Paste the resume text instead.";
function decode(raw: string) {
  const bytes = raw.startsWith("<")
    ? Buffer.from(raw.slice(1, -1).replace(/\s/g, ""), "hex")
    : Buffer.from(raw.slice(1, -1).replace(/\\([0-7]{1,3}|.)/gs, (_, c: string) =>
        /^[0-7]/.test(c) ? String.fromCharCode(parseInt(c, 8)) :
          ({ n: "\n", r: "\n", t: " " } as Record<string, string>)[c] ?? c), "latin1");
  return new TextDecoder(bytes[0] === 254 && bytes[1] === 255 ? "utf-16be" : "windows-1252")
    .decode(bytes);
}

function textOperators(content: string) {
  const lines: string[] = [];
  let inText = false, parts: string[] = [];
  // Tokenize strings before operators so literal text cannot end a text object.
  const tokens = /\((?:\\[\s\S]|[^()\\])*\)|<[a-fA-F0-9\s]+>|[a-zA-Z]+|['"]/g;
  for (const [token] of content.matchAll(tokens)) {
    if (token === "BT") inText = true;
    if (!inText) continue;
    if (token === "ET") {
      parts = [];
      inText = false;
    } else if (token.startsWith("(") || token.startsWith("<")) {
      parts.push(decode(token));
    } else if (["Tj", "TJ", "'", '"'].includes(token)) {
      lines.push(parts.join(""));
      parts = [];
    }
  }
  return lines.join("\n");
}

export function parseResumePdf(bytes: Buffer) {
  if (!bytes.length || bytes.length > 2 * 1024 * 1024) throw Error("Choose a PDF up to 2 MB.");
  const pdf = bytes.toString("latin1");
  if (!pdf.startsWith("%PDF-") || !pdf.includes("%%EOF") || /\/Encrypt\b/.test(pdf))
    throw Error(unsupported);
  const output: string[] = [];
  let remaining = 8 * 1024 * 1024, count = 0;
  const stream = /\bstream\r?\n/g;
  let found;
  while ((found = stream.exec(pdf))) {
    if (++count > 256 || remaining <= 0) throw Error(unsupported);
    const end = pdf.indexOf("endstream", stream.lastIndex);
    if (end < 0) throw Error(unsupported);
    const dict = pdf.slice(Math.max(0, found.index - 2048), found.index).split("endobj").pop()!;
    const data = bytes.subarray(stream.lastIndex, end);
    stream.lastIndex = end + 9;
    if (/\/Subtype\s*\/Image|\/FontFile/.test(dict)) continue;
    if (/\/Filter/.test(dict) && !/\/FlateDecode/.test(dict)) continue;
    let decoded;
    try {
      decoded = /\/FlateDecode/.test(dict)
        ? inflateSync(data, { maxOutputLength: remaining }) : data;
    } catch {
      throw Error(unsupported);
    }
    remaining -= decoded.length;
    if (remaining < 0) throw Error(unsupported);
    const content = decoded.toString("latin1");
    if (/\bBT\b/.test(content)) output.push(textOperators(content));
  }
  const text = output.join("\n").trim();
  if (!text || text.length > 40000 || /[\x00-\x08\x0e-\x1f]/.test(text))
    throw Error(unsupported);
  return text;
}
