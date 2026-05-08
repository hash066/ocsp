import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

export async function extractResumeText(buf: Buffer, mime: string, originalName: string): Promise<string> {
  const lower = originalName.toLowerCase();
  if (mime.includes("text/plain") || lower.endsWith(".txt") || lower.endsWith(".md")) {
    return buf.toString("utf8");
  }
  if (mime === "application/pdf" || lower.endsWith(".pdf")) {
    // pdf-parse is CommonJS
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pdfParse = (require("pdf-parse") as any).default ?? require("pdf-parse");
    const data = await pdfParse(buf);
    return String(data.text ?? "").trim();
  }
  throw new Error(`Unsupported resume type: ${mime} (${originalName}). Use .pdf or .txt`);
}
