import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createCodeFile, deliverCodeFile } from "@/lib/code-download";

export function DownloadCode({ html }: { html: string }) {
  return <Button type="button" variant="outline" size="sm" onClick={() => {
    void deliverCodeFile(createCodeFile(html)).catch(() => toast.error("Couldn't download the code. Try again."));
  }}><Download size={14} /> Download code</Button>;
}