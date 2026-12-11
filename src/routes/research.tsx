import { createFileRoute } from "@tanstack/react-router";
import { Bookmark, Copy, RefreshCw, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AiNotice, copyText, DemoBadge, fieldClass, PageHeader, Panel, PromptPreview } from "@/components/genie-ui";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { demoResearch, researchPrompt, researchToText, type ResearchResult } from "@/lib/demo-ai";
import { saveOutput } from "@/lib/saved";
import { KEYS, useStored } from "@/lib/storage";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/research")({
  head: () => ({
    meta: [
      { title: "AI Research Assistant | AI Workplace Genie" },
      { name: "description", content: "Ask a research question and get a structured brief: summary, key insights, findings and recommendations." },
      { property: "og:title", content: "AI Research Assistant | AI Workplace Genie" },
      { property: "og:description", content: "Structured research briefs with summaries, insights, findings and recommendations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResearchPage,
});

const examples = [
  "How can we reduce meeting overload in a hybrid team?",
  "Should we move our team to a four-day work week?",
  "Why is employee onboarding taking so long?",
];

const sections = [
  { key: "summary", label: "Summary", rows: "min-h-32" },
  { key: "insights", label: "Key insights", rows: "min-h-40" },
  { key: "findings", label: "Findings", rows: "min-h-64" },
  { key: "recommendations", label: "Recommendations", rows: "min-h-44" },
] as const;

function ResearchPage() {
  const [result, setResult] = useStored<ResearchResult | null>(KEYS.research, null);
  const [question, setQuestion] = useState("");
  const [context, setContext] = useState("");

  function run(e: FormEvent) {
    e.preventDefault();
    if (question.trim().length < 8) {
      toast.error("Enter a full research question.");
      return;
    }
    setResult(demoResearch(question, context, 0));
  }

  return (
    <div>
      <PageHeader
        eyebrow="AI Research Assistant"
        title="Get a structured answer to a research question"
        description="Ask a question about your work, industry or a decision you are weighing up. You get a summary, key insights, findings and recommendations to edit and keep."
      />
      <AiNotice demoNote="Briefs are assembled on your device from your question. They give you a research structure and angles to investigate, not verified facts or sources." />

      <Panel>
        <form onSubmit={run} className="space-y-4">
          <label className="block text-sm font-medium">
            Research question
            <Textarea
              className="mt-1 min-h-24 rounded-xl text-base"
              placeholder="e.g. How can we reduce meeting overload in a hybrid team?"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {examples.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setQuestion(ex)}
                className="rounded-full border border-border bg-secondary px-3 py-1.5 text-left text-xs font-medium text-secondary-foreground hover:border-primary"
              >
                {ex}
              </button>
            ))}
          </div>
          <label className="block text-sm font-medium">
            Context (optional)
            <input
              className={cn(fieldClass, "mt-1")}
              placeholder="Your role, sector or team size. No confidential details."
              value={context}
              onChange={(e) => setContext(e.target.value)}
            />
          </label>
          <Button type="submit" className="h-11 w-full rounded-xl sm:w-auto">
            <Sparkles /> Generate research brief
          </Button>
        </form>
      </Panel>

      {result && (
        <Panel className="mt-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold">Research brief</h2>
                <DemoBadge />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{result.question}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="rounded-lg" onClick={() => setResult(demoResearch(result.question, result.context, result.variant + 1))}>
                <RefreshCw /> Regenerate
              </Button>
              <Button variant="outline" className="rounded-lg" onClick={() => copyText(researchToText(result))}>
                <Copy /> Copy
              </Button>
              <Button
                className="rounded-lg"
                onClick={() => {
                  saveOutput("research", result.question, researchToText(result));
                  toast.success("Saved to Saved outputs");
                }}
              >
                <Bookmark /> Save
              </Button>
            </div>
          </div>
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {sections.map((s) => (
              <label key={s.key} className={cn("block text-sm font-semibold text-foreground", s.key === "findings" && "lg:row-span-2")}>
                <span className="mb-1 inline-block rounded-full bg-sun-soft px-2.5 py-0.5 text-xs text-sun-foreground">{s.label}</span>
                <Textarea
                  className={cn("rounded-xl bg-muted/50 text-sm leading-relaxed font-normal", s.rows, s.key === "findings" && "lg:min-h-[26rem]")}
                  value={result[s.key]}
                  onChange={(e) => setResult({ ...result, [s.key]: e.target.value })}
                />
              </label>
            ))}
          </div>
          <div className="mt-4">
            <PromptPreview prompt={researchPrompt(result.question, result.context)} />
          </div>
        </Panel>
      )}
    </div>
  );
}
