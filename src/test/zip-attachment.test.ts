import { describe, expect, it } from "vitest";
import { strToU8, zipSync } from "fflate";
import { MAX_ZIP_BYTES, readZipAttachment } from "@/lib/zip-attachment";

describe("ZIP attachments", () => {
  it("reads code and text from a project ZIP", async () => {
    const result = await readZipAttachment(zipSync({ "app/src/main.ts": strToU8("export const score = 42;"), "app/README.md": strToU8("Counter project") }));
    expect(result.text).toContain("app/src/main.ts");
    expect(result.text).toContain("export const score = 42;");
    expect(result.text).toContain("Counter project");
  });
  it("skips secrets, repository metadata, dependencies and unsafe paths", async () => {
    const result = await readZipAttachment(zipSync({ "index.html": strToU8("<button>Play</button>"), ".env": strToU8("PRIVATE_TOKEN=hidden"), "node_modules/a.js": strToU8("dependency"), ".git/config": strToU8("metadata"), "../bad.js": strToU8("unsafe") }));
    expect(result.text).toContain("<button>Play</button>");
    for (const value of ["PRIVATE_TOKEN", "dependency", "metadata", "unsafe"]) expect(result.text).not.toContain(value);
  });
  it("rejects oversized uploads before decompression", async () => {
    await expect(readZipAttachment(new Uint8Array(MAX_ZIP_BYTES + 1))).rejects.toThrow("20 MB");
  });
  it("rejects excessive expanded text", async () => {
    await expect(readZipAttachment(zipSync({ "large.txt": strToU8("a".repeat(1_000_001)) }))).rejects.toThrow("maximum 1 MB");
  });
  it("reports shortened content instead of pretending to read everything", async () => {
    const result = await readZipAttachment(zipSync({ "long.txt": strToU8("a".repeat(60_000)) }));
    expect(result.notice).toContain("content shortened");
    expect(result.text.length).toBeLessThan(49_000);
  });
  it("rejects invalid files and binary-only archives", async () => {
    await expect(readZipAttachment(strToU8("not a zip"))).rejects.toThrow("readable ZIP");
    await expect(readZipAttachment(zipSync({ "photo.png": new Uint8Array([1, 2, 3]) }))).rejects.toThrow("No readable text or code");
  });
});