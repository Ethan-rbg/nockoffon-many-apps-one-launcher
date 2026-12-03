import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { LATEST_VERSION } from "@/lib/app-version";

/** Deliberately rendered history, not a thrown error or restored defect. */
export function EarlyVersion() {
  return <main className="flex h-dvh flex-col bg-background text-foreground">
    <header className="flex shrink-0 flex-wrap items-center gap-2 border-b bg-muted px-4 py-2 text-xs">
      <span className="font-semibold">AI Mix v0.1 · early development</span>
      <span className="text-muted-foreground">Historical recreation · not a real crash</span>
      <Button asChild size="sm" variant="outline" className="ml-auto h-7 text-xs"><Link to="/updates" search={{ v: "0.1" }}>Updates</Link></Button>
    </header>
    <section className="flex flex-1 items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">This page didn&apos;t load</h1>
        <p className="mt-2 text-sm text-muted-foreground">Something went wrong on our end. You can try refreshing or head back home.</p>
        <div className="mt-6 flex justify-center gap-2">
          <Button type="button" onClick={() => { /* The old retry returned to the same error screen. */ }}>Try again</Button>
          <Button asChild variant="outline"><Link to="/" search={{ v: LATEST_VERSION }}>Go home</Link></Button>
        </div>
      </div>
    </section>
  </main>;
}