import { describe, expect, it } from "vitest";
import { createCodeFile } from "@/lib/code-download";
import { latestPreview } from "@/lib/preview";

describe("generated app code downloads", () => {
  it("exports the complete preview as an HTML file without chat text", async () => {
    const html = latestPreview([
      { role: "user", content: "Private conversation" },
      { role: "assistant", content: '```html\n<button id="counter">0</button>\n```\n```css\nbutton { font-size: 24px; }\n```\n```js\ndocument.getElementById("counter").onclick = (event) => event.target.textContent++;\n```' },
    ]);
    if (!html) throw new Error("Missing app preview");
    const file = createCodeFile(html);
    expect(file.name).toBe("ai-mix-app.html");
    expect(file.type).toBe("text/html;charset=utf-8");
    const exported = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsText(file);
    });
    expect(exported).toBe(html);
    expect(exported).toContain('id="counter"');
    expect(exported).toContain("font-size: 24px");
    expect(exported).toContain("onclick");
    expect(exported).not.toContain("Private conversation");
  });
});