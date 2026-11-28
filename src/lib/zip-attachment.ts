import { Unzip, UnzipInflate } from "fflate";

export const MAX_ZIP_BYTES = 20_000_000;
const MAX_TEXT_BYTES = 1_000_000;
const MAX_CONTEXT_CHARS = 48_000;
const MAX_ENTRIES = 2_000;
const TEXT_FILE = /\.(txt|md|mdx|csv|json|html?|css|scss|less|[cm]?js|jsx|ts|tsx|py|xml|ya?ml|log|toml|sql|svg|sh|go|rs|java|c|cpp|h|vue|svelte)$/i;

function readablePath(path: string) {
  const parts = path.replace(/\\/g, "/").split("/");
  if (path.startsWith("/") || parts.includes("..")) return false;
  if (parts.some((p) => /^(node_modules|\.git|\.jj|dist|build|\.next|__MACOSX)$/i.test(p))) return false;
  if (parts.some((p) => /^\.env(?:\.|$)/i.test(p)) || /\.(pem|key|p12|pfx)$/i.test(path)) return false;
  return TEXT_FILE.test(path) || /(?:^|\/)(README|LICENSE|Dockerfile|Makefile|\.gitignore)$/i.test(path);
}

/** Read bounded text from a ZIP in memory; never extract to disk or execute code. */
export async function readZipAttachment(bytes: Uint8Array): Promise<{ text: string; notice: string }> {
  if (bytes.length > MAX_ZIP_BYTES) throw new Error("ZIP files must be 20 MB or smaller.");
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new Error("This isn't a readable ZIP file.");
  let entries = 0;
  let expanded = 0;
  let skipped = 0;
  let truncated = false;
  let included = 0;
  let text = "";
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const unzip = new Unzip((file) => {
    entries++;
    if (entries > MAX_ENTRIES) throw new Error("This ZIP has too many entries (maximum 2,000).");
    if (file.name.endsWith("/")) return;
    if (!readablePath(file.name) || text.length >= MAX_CONTEXT_CHARS) { skipped++; return; }
    if ((file.originalSize ?? 0) > MAX_TEXT_BYTES) throw new Error("A text file in this ZIP is too large (maximum 1 MB).");
    const chunks: Uint8Array[] = [];
    let size = 0;
    file.ondata = (error, chunk, final) => {
      if (error) throw error;
      size += chunk.length;
      expanded += chunk.length;
      if (expanded > MAX_TEXT_BYTES) throw new Error("This ZIP contains too much text (maximum 1 MB unpacked).");
      chunks.push(chunk);
      if (!final) return;
      const data = new Uint8Array(size);
      let offset = 0;
      for (const part of chunks) { data.set(part, offset); offset += part.length; }
      let content: string;
      try { content = decoder.decode(data); } catch { skipped++; return; }
      if (content.includes("\0")) { skipped++; return; }
      const section = `\n\n--- ZIP file: ${file.name} ---\n${content}`;
      const remaining = MAX_CONTEXT_CHARS - text.length;
      text += section.slice(0, remaining);
      truncated ||= section.length > remaining;
      included++;
    };
    file.start();
  });
  unzip.register(UnzipInflate);
  try {
    for (let offset = 0; offset < bytes.length; offset += 16_384) {
      unzip.push(bytes.subarray(offset, offset + 16_384), offset + 16_384 >= bytes.length);
      // Yield between compressed chunks so attachment processing doesn't freeze the UI.
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  } catch (error) {
    if (error instanceof Error && /maximum/.test(error.message)) throw error;
    throw new Error("Couldn't open this ZIP. It may be damaged, encrypted, or use unsupported compression.");
  }
  if (!included) throw new Error("No readable text or code in this ZIP. Images, nested archives, dependencies and secret files are skipped.");
  const notice = `${included} text/code file${included === 1 ? "" : "s"} read${skipped ? `; ${skipped} skipped` : ""}${truncated ? "; content shortened" : ""}`;
  return { text: `ZIP attachment summary: ${notice}. Only the text below was read.\n${text}`, notice };
}