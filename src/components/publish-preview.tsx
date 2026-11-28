import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Globe, GlobeOff, Copy, ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { useAuthState } from "@/lib/auth-session";
import { deleteMyPreview, publishPreview } from "@/lib/previews.functions";
import { publishSchema } from "@/lib/publish-schema";

export function PublishPreview({ html, open, onOpenChange, hideTrigger = false }: {
  html: string; open?: boolean; onOpenChange?: (open: boolean) => void; hideTrigger?: boolean;
}) {
  const [localOpen, setLocalOpen] = useState(false);
  const [title, setTitle] = useState("My AI Mix app");
  const [confirming, setConfirming] = useState(false);
  const [unpublishing, setUnpublishing] = useState(false);
  const { user } = useAuthState();
  const queryClient = useQueryClient();
  const publish = useServerFn(publishPreview);
  const unpublish = useServerFn(deleteMyPreview);
  const mutation = useMutation({ mutationFn: publish, retry: false });
  const setOpen = onOpenChange ?? setLocalOpen;
  const id = mutation.data?.id;
  const shareUrl = id && typeof window !== "undefined" ? `${window.location.origin}/p/${id}` : "";
  const submit = () => {
    const parsed = publishSchema.safeParse({ title, html });
    if (!parsed.success) { toast.error("Enter a title; this app must be under 1 MB."); return; }
    mutation.mutate({ data: parsed.data });
  };

  /** Take the published page down; the link stops working for everyone. */
  const takeDown = async () => {
    if (!id) return;
    setUnpublishing(true);
    const result = await unpublish({ data: { id } });
    setUnpublishing(false);
    setConfirming(false);
    if (result.error) { toast.error(result.error); return; }
    toast.success("App unpublished — the link no longer works.");
    mutation.reset();
    void queryClient.invalidateQueries({ queryKey: ["my-published-apps"] });
  };

  return <>
    {!hideTrigger && <Button type="button" size="sm" onClick={() => setOpen(true)}><Globe /> Publish</Button>}
    <Dialog open={open ?? localOpen} onOpenChange={setOpen}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-lg whitespace-normal">
        <DialogTitle>{id ? "App published" : "Publish app"}</DialogTitle>
        <DialogDescription>{id ? "Anyone with this link can open and use your published app. Unpublish it any time." : "Host this generated browser app on a public page. Your chat and account details stay private. Generated sign-in, AI services and shared databases are not connected."}</DialogDescription>
        {id ? <>
          <input aria-label="Published preview link" readOnly value={shareUrl} className="w-full min-w-0 rounded-md border bg-muted p-3 text-sm" />
          <div className="flex flex-wrap gap-2">
            <Button onClick={async () => { try { await navigator.clipboard.writeText(shareUrl); toast.success("Link copied"); } catch { toast.error("Select the link to copy it."); } }}><Copy /> Copy link</Button>
            <Button variant="outline" asChild><Link to="/p/$previewId" params={{ previewId: id }} target="_blank" rel="noopener noreferrer"><ExternalLink /> Open page</Link></Button>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t pt-3">
            {confirming ? <>
              <Button variant="destructive" disabled={unpublishing} onClick={takeDown}>
                {unpublishing ? <Loader2 className="animate-spin" /> : <GlobeOff />} {unpublishing ? "Unpublishing…" : "Confirm unpublish"}
              </Button>
              <Button variant="ghost" onClick={() => setConfirming(false)}>Keep published</Button>
            </> : (
              <Button variant="outline" onClick={() => setConfirming(true)}><GlobeOff /> Unpublish</Button>
            )}
            <p className="min-w-0 text-xs text-muted-foreground">Takes the page down right away; the link stops working.</p>
          </div>
        </> : user ? <>
          <label className="grid gap-2 text-sm">Page title<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} className="rounded-md border bg-card p-3" /></label>
          {(mutation.isError || mutation.data?.error) && <p role="alert" className="text-sm text-destructive">{mutation.data?.error ?? "Couldn't publish. Check your connection and try again."}</p>}
          <Button disabled={mutation.isPending || !title.trim()} onClick={submit}>{mutation.isPending ? <Loader2 className="animate-spin" /> : <Globe />}{mutation.isPending ? "Publishing…" : "Publish public page"}</Button>
        </> : <GoogleSignInButton />}
      </DialogContent>
    </Dialog>
  </>;
}
