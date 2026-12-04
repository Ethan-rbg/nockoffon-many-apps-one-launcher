<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Stream chat replies through a typed newline-framed byte stream; render app previews only after completion so partial code cannot repeatedly execute or reload an iframe.

- Read ZIP attachments with the bounded browser-safe ZIP helper; never execute archive content or include dependency folders, repository metadata, or secret files in AI context.

- Keep tab menus in the shared AiTab component and tab-position operations in a browser-safe helper so horizontal and vertical layouts use identical commands.

- Publish only generated HTML through an authenticated server function; share pages render it in an opaque-origin sandbox iframe so generated scripts cannot access app sessions.
- Keep preview assembly in a browser-safe helper shared by chat rendering and publishing so both use the same generated page.
- Share app-generation and publishing guidance across builder personas so they produce complete browser apps and consistently disclose unconnected services.

- Auth session state comes from the single shared store in `src/lib/auth-session.ts`
  (`useAuthState`, `signOut`). Components must not register their own
  `onAuthStateChange` listener: one subscription keeps every reader in sync and
  avoids duplicate work on each mount.
- App control: short commands use the pure parser in src/lib/app-commands.ts instantly; any other wording goes to the AI, which emits validated [[action:{...}]] markers that the client strips and runs (allow-listed only, so a reply can never trigger arbitrary behaviour).
- Historical experiences use the cumulative browser-safe version policy in both the UI and chat server; keep historical chat saves separate from current account chats so switching versions cannot overwrite them. Preserve modern safety fixes and streaming transport in every recreation.
- Render historical failure screens as explicit UI, never by throwing an error or restoring a defect, so visitors can always leave the recreation.
- Export generated app code from the shared completed preview HTML through the browser download helper, so downloads match previews and never include account chats or app secrets.
- Keep archives owner-scoped in Cloud; project archiving preserves public links and chat restores create a new tab without deleting the snapshot.
- Keep latest chat backups scoped by account and version, compare save times before restoring Cloud data, and mark interrupted replies non-previewable until retry completes.
