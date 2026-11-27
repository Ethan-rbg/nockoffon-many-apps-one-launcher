import { createFileRoute, notFound, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getPublishedPreview } from "@/lib/previews.functions";
import { Button } from "@/components/ui/button";

const previewQuery = (id: string) => queryOptions({
  queryKey: ["published-preview", id],
  queryFn: async () => {
    const row = await getPublishedPreview({ data: { id } });
    if (!row) throw notFound();
    return row;
  },
});

export const Route = createFileRoute("/p/$previewId")({
  loader: ({ params, context }) => context.queryClient.ensureQueryData(previewQuery(params.previewId)),
  head: ({ loaderData }) => ({ meta: [
    { title: `${loaderData?.title ?? "Published preview"} — AI Mix` },
    { name: "description", content: "A generated app preview published with AI Mix." },
    { property: "og:title", content: `${loaderData?.title ?? "Published preview"} — AI Mix` },
    { property: "og:description", content: "Open this interactive app preview, published with AI Mix." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: PublishedPreview,
  notFoundComponent: () => <PreviewUnavailable missing />,
  errorComponent: (_props: ErrorComponentProps) => <PreviewUnavailable />,
});

function PreviewUnavailable({ missing = false }: { missing?: boolean }) {
  return <main className="grid min-h-screen place-content-center gap-4 bg-background p-6 text-center text-foreground"><h1 className="text-xl font-semibold">{missing ? "Preview not found" : "Couldn't load this preview"}</h1><Button asChild><Link to="/">Back to AI Mix</Link></Button></main>;
}

function PublishedPreview() {
  const { previewId } = Route.useParams();
  const { data } = useSuspenseQuery(previewQuery(previewId));
  return <main className="flex h-dvh flex-col bg-background text-foreground">
    <header className="flex h-12 shrink-0 items-center gap-4 border-b px-4"><Link to="/" className="shrink-0 font-display font-bold">AI Mix</Link><h1 className="truncate text-sm">{data.title}</h1></header>
    <iframe title={data.title} sandbox="allow-scripts" referrerPolicy="no-referrer" srcDoc={data.html} className="min-h-0 w-full flex-1 border-0 bg-card" />
  </main>;
}