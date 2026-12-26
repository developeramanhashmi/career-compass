/**
 * Reads the text out of a resume file inside the visitor's browser.
 * Nothing is uploaded. This module (and the PDF reader it pulls in) is only
 * downloaded when someone actually picks a file, so it never slows pages down.
 */

export const MAX_RESUME_BYTES = 5 * 1024 * 1024;
export class ResumeFileError extends Error {
  override name = "ResumeFileError";
}

export async function readResumeFile(file: File): Promise<string> {
  if (file.size > MAX_RESUME_BYTES) {
    throw new ResumeFileError(
      "This file is bigger than 5 MB. Please use a smaller PDF or Word file.",
    );
  }
  const name = file.name.toLowerCase();
  let text = "";
  if (name.endsWith(".pdf") || file.type === "application/pdf") text = await readPdf(file);
  else if (name.endsWith(".docx")) text = await readDocx(file);
  else if (name.endsWith(".txt") || file.type.startsWith("text/")) text = await file.text();
  else if (name.endsWith(".doc")) {
    throw new ResumeFileError(
      "Old .doc files can't be read. Save it as PDF or .docx in Word, or paste the text instead.",
    );
  } else throw new ResumeFileError("Please choose a PDF, Word (.docx) or text file.");

  text = text
    .split("\u0000")
    .join("")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (text.split(/\s+/).length < 30) {
    throw new ResumeFileError(
      "We couldn't find enough text in this file. If it is a scanned image, please paste your resume text instead.",
    );
  }
  return text;
}

async function readPdf(file: File): Promise<string> {
  const [pdfjs, worker] = await Promise.all([
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const pages: string[] = [];
  const count = Math.min(doc.numPages, 6);
  for (let p = 1; p <= count; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    let line = "";
    let lastY: number | null = null;
    const lines: string[] = [];
    for (const item of content.items) {
      if (!("str" in item)) continue;
      const y = item.transform[5] as number;
      if (lastY !== null && Math.abs(y - lastY) > 2) {
        lines.push(line);
        line = "";
      }
      line += (line && !line.endsWith(" ") ? " " : "") + item.str;
      lastY = y;
    }
    lines.push(line);
    pages.push(lines.join("\n"));
  }
  void doc.destroy();
  return pages.join("\n\n");
}

/** .docx is a zip file; the text lives in word/document.xml. */
async function readDocx(file: File): Promise<string> {
  const buf = new Uint8Array(await file.arrayBuffer());
  const xml = await unzipEntry(buf, "word/document.xml");
  if (!xml) throw new ResumeFileError("This Word file looks damaged. Try saving it as PDF.");
  const paras = xml
    .replace(/<w:tab\/>/g, " ")
    .replace(/<w:br[^>]*\/>/g, "\n")
    .split(/<\/w:p>/)
    .map((p) => [...p.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join(""));
  return decodeXml(paras.join("\n"));
}

const decodeXml = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&");

async function unzipEntry(buf: Uint8Array, wanted: string): Promise<string | null> {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  // Find the end-of-central-directory record.
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65_557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return null;
  const entries = view.getUint16(eocd + 10, true);
  let p = view.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  for (let n = 0; n < entries && p + 46 <= buf.length; n++) {
    if (view.getUint32(p, true) !== 0x02014b50) return null;
    const method = view.getUint16(p + 10, true);
    const compSize = view.getUint32(p + 20, true);
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const local = view.getUint32(p + 42, true);
    const name = dec.decode(buf.subarray(p + 46, p + 46 + nameLen));
    if (name === wanted) {
      const lNameLen = view.getUint16(local + 26, true);
      const lExtraLen = view.getUint16(local + 28, true);
      const start = local + 30 + lNameLen + lExtraLen;
      const data = buf.subarray(start, start + compSize);
      if (method === 0) return dec.decode(data);
      if (method !== 8 || typeof DecompressionStream === "undefined") return null;
      const stream = new Blob([data.slice() as Uint8Array<ArrayBuffer>])
        .stream()
        .pipeThrough(new DecompressionStream("deflate-raw"));
      return await new Response(stream).text();
    }
    p += 46 + nameLen + extraLen + commentLen;
  }
  return null;
}
