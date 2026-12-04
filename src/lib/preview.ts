export type Block = { lang: string; code: string };
export const PREVIEWABLE = /^(html?|svg|xml|css|js|javascript|jsx|tsx|react)$/i;
/** Builds one runnable page from every web code block in an answer. */
export function buildPreview(blocks: Block[]): string | null {
  const of = (re: RegExp) => blocks.filter((b) => re.test(b.lang)).map((b) => b.code);
  const html = of(/^(html?|xml)$/i).join("\n") || blocks.filter((b) => !b.lang && /^\s*<(!doctype|html|div|body)/i.test(b.code)).map((b) => b.code).join("\n");
  const svg = of(/^svg$/i).join("\n");
  const css = of(/^css$/i).join("\n");
  const js = of(/^(js|javascript)$/i).join("\n");
  const jsx = of(/^(jsx|tsx|react)$/i).join("\n");
  if (!html && !svg && !css && !js && !jsx) return null;
  const style = css ? `<style>${css}</style>` : "";
  const script = js ? `<script>${js}<\/script>` : "";
  const react = jsx ? `<div id="root"></div><script src="https://unpkg.com/react@18/umd/react.development.js"><\/script><script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"><\/script><script src="https://unpkg.com/@babel/standalone@7/babel.min.js"><\/script><script type="text/plain" id="src">const {useState,useEffect,useRef,useMemo}=React;${jsx.replace(/^import .*$/gm, "").replace(/export default /g, "").replace(/<\/script/gi, "<\\/script")}
const __C=typeof App!=="undefined"?App:${(jsx.match(/(?:function|const|class)\s+([A-Z]\w*)/g) ?? []).map((m) => m.split(/\s+/)[1]).pop() ?? "null"};if(__C)ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(__C));<\/script><script>try{eval(Babel.transform(document.getElementById("src").textContent,{presets:["react"]}).code)}catch(e){document.body.insertAdjacentHTML("beforeend","<pre style=color:red>"+e+"</pre>")}<\/script>` : "";
  if (/<html|<body/i.test(html)) return html.replace(/<\/head>/i, `${style}</head>`).replace(/<\/body>/i, `${script}${react}</body>`) + (/<\/body>/i.test(html) ? "" : script + react);
  return `<!doctype html><html><head><meta charset="utf-8">${style}</head><body${svg && !html ? ' style="margin:0;display:grid;place-items:center;min-height:100vh"' : ""}>${html}${svg}${script}${react}</body></html>`;
}


export function previewFromAnswer(text: string): string | null {
  const blocks = Array.from(text.matchAll(/```([\w+-]*)\n?([\s\S]*?)(?:```|$)/g), (match) => ({ lang: match[1] ?? "", code: match[2] ?? "" }));
  return buildPreview(blocks);
}

export function latestPreview(messages: { role: string; content: string; interrupted?: boolean | undefined }[]): string | null {
  for (const message of [...messages].reverse()) {
    if (message.role !== "assistant" || message.interrupted) continue;
    const html = previewFromAnswer(message.content);
    if (html) return html;
  }
  return null;
}

export function isPublishRequest(text: string): boolean {
  return /^(?:please\s+)?publish(?:\s+(?:this|the|my|above|preview|app|site|website|page|it))*(?:\s+please)?[.!]?$/i.test(text.trim());
}
