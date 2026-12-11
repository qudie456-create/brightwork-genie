import { createFileRoute, Link } from "@tanstack/react-router";
import { Copy, Trash2 } from "lucide-react";

import { copyText, PageHeader, Panel } from "@/components/genie-ui";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { SavedKind, SavedOutput } from "@/lib/saved";
import { KEYS, useStored } from "@/lib/storage";

export const Route = createFileRoute("/saved")({
  head: () => ({
    meta: [
      { title: "Saved outputs | AI Workplace Genie" },
      { name: "description", content: "Plans, research briefs and chat answers you saved, stored only in this browser." },
      { property: "og:title", content: "Saved outputs | AI Workplace Genie" },
      { property: "og:description", content: "Plans, research briefs and chat answers you saved, stored only in this browser." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SavedPage,
});

const KIND_LABEL: Record<SavedKind, string> = { plan: "Schedule", research: "Research brief", chat: "Chat answer" };

function SavedPage() {
  const [saved, setSaved, loaded] = useStored<SavedOutput[]>(KEYS.saved, []);

  return (
    <div>
      <PageHeader
        eyebrow="Saved outputs"
        title="Everything you chose to keep"
        description="Saved schedules, research briefs and chat answers. They are stored only in this browser and stay editable."
      />
      {loaded && saved.length === 0 ? (
        <Panel className="text-center">
          <p className="font-display text-lg font-bold">Nothing saved yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Use Save on any schedule, research brief or chat answer and it will appear here.</p>
          <Link to="/planner" className="mt-4 inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground">
            Open the Task Planner
          </Link>
        </Panel>
      ) : (
        <div className="space-y-4">
          {saved.map((item) => (
            <Panel key={item.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="rounded-full bg-sun-soft px-2.5 py-0.5 text-xs font-semibold text-sun-foreground">{KIND_LABEL[item.kind]}</span>
                  <input
                    aria-label="Title"
                    className="mt-2 block w-full min-w-0 rounded-md bg-transparent font-display text-base font-bold outline-hidden focus-visible:bg-muted"
                    value={item.title}
                    onChange={(e) => setSaved((prev) => prev.map((x) => (x.id === item.id ? { ...x, title: e.target.value } : x)))}
                  />
                  <p className="text-xs text-muted-foreground">
                    Saved {new Date(item.savedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => copyText(item.content)}>
                    <Copy /> Copy
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setSaved((prev) => prev.filter((x) => x.id !== item.id))}>
                    <Trash2 /> Delete
                  </Button>
                </div>
              </div>
              <Textarea
                aria-label="Saved content"
                className="mt-3 min-h-48 rounded-xl bg-muted/50 text-sm leading-relaxed"
                value={item.content}
                onChange={(e) => setSaved((prev) => prev.map((x) => (x.id === item.id ? { ...x, content: e.target.value } : x)))}
              />
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
