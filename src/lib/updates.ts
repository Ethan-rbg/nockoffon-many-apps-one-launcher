// Project history shown on /updates, newest first.
export type Update = { version: string; title: string; summary: string; changes: string[]; before?: string };
export const UPDATES: Update[] = [
  { version: "1.12", title: "Talk to control the app", summary: "Ask in any words and the AI opens tabs, switches themes and more.", changes: ["Commands like \"open Gemini\" or \"dark mode\" work instantly", "Any other wording works too: the AI understands and acts", "Updates page showing how AI Mix grew"], before: "You could only control tabs and settings by clicking." },
  { version: "1.11", title: "Live replies", summary: "Answers appear word by word instead of after a long wait.", changes: ["First words show in seconds", "App previews appear once the code is finished"], before: "You waited for the whole answer, sometimes over two minutes." },
  { version: "1.10", title: "ZIP project files", summary: "Attach a whole project as a ZIP and the AI reads the code.", changes: ["ZIPs up to 20 MB", "Skips secrets, dependencies and non-text files"], before: "Only images and single text files could be attached." },
  { version: "1.9", title: "Chrome-style tabs", summary: "Tab menus and vertical tabs like Chrome.", changes: ["Left-click ⋯ or right-click a tab", "Duplicate, close others, close to the right", "Vertical or horizontal tabs"] },
  { version: "1.8", title: "My Apps & unpublish", summary: "Manage everything you published.", changes: ["My Apps page with open, copy link and unpublish", "Regenerate answers", "Keyboard shortcuts", "Light and dark theme"] },
  { version: "1.7", title: "Publishing", summary: "Generated apps get a public shareable link.", changes: ["Publish button for ChatGPT, Base44, Lovable AI and Bubble AI", "Builders make complete working apps"], before: "Apps only lived inside the chat preview." },
  { version: "1.6", title: "More AIs", summary: "Copilot, Lovable AI and Bubble AI joined.", changes: ["Microsoft Copilot tab", "Lovable AI and Bubble AI tabs", "Fixed tabs overflowing the screen"] },
  { version: "1.5", title: "Live previews", summary: "Generated web code runs right in the chat.", changes: ["Preview shown by default with a Code toggle", "Full-screen preview", "Faster replies"], before: "Code showed only as text." },
  { version: "1.4", title: "Smarter offline answers", summary: "Better at math, science, coding and writing without searching.", changes: ["Answers from its own knowledge when news isn't needed"] },
  { version: "1.3", title: "Accounts & saved chats", summary: "Sign in with Google to keep your tabs.", changes: ["Google sign-in", "Tabs and conversations restore after closing the page"], before: "Closing the page lost every chat." },
  { version: "1.2", title: "Sources, files & code", summary: "Clickable citations, attachments and copyable code.", changes: ["Numbered source links", "Image and text attachments", "Code boxes with Copy"] },
  { version: "1.1", title: "Internet access", summary: "The AIs can look things up online.", changes: ["Current news, weather and sports"], before: "The AIs couldn't look anything up online." },
  { version: "1.0", title: "AI Mix launches", summary: "Many AIs in one browser-style window.", changes: ["ChatGPT, Gemini, Alexa and Base44 tabs", "Open, switch and close tabs like a browser", "Fixed a crash when adding tabs"] },
];
