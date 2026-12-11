import { createFileRoute } from "@tanstack/react-router";
import { Bookmark, Copy, Plus, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AiNotice, copyText, DemoBadge, fieldClass, PageHeader, Panel, PromptPreview } from "@/components/genie-ui";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { uid } from "@/lib/id";
import {
  formatClock,
  formatDay,
  generatePlan,
  parseClock,
  planToText,
  QUADRANTS,
  quadrantOf,
  sortTasks,
  toISODate,
  type Block,
  type Plan,
  type PlanMode,
  type Priority,
  type Quadrant,
  type Task,
} from "@/lib/planner";
import { buildPrompt } from "@/lib/prompt";
import { saveOutput } from "@/lib/saved";
import { KEYS, useStored } from "@/lib/storage";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/planner")({
  head: () => ({
    meta: [
      { title: "AI Task Planner | AI Workplace Genie" },
      { name: "description", content: "Enter tasks, deadlines and priorities and get an editable daily or weekly schedule organised by urgency and importance." },
      { property: "og:title", content: "AI Task Planner | AI Workplace Genie" },
      { property: "og:description", content: "Editable daily and weekly schedules organised by urgency and importance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlannerPage,
});

const QUADRANT_ORDER: Quadrant[] = ["do", "schedule", "quick", "later"];
const QUADRANT_STYLE: Record<Quadrant, string> = {
  do: "border-primary bg-leaf-soft",
  schedule: "border-border bg-secondary",
  quick: "border-sun bg-sun-soft",
  later: "border-border bg-muted",
};

function PlannerPage() {
  const [tasks, setTasks, loaded] = useStored<Task[]>(KEYS.tasks, []);
  const [daily, setDaily] = useStored<Plan | null>(KEYS.planDaily, null);
  const [weekly, setWeekly] = useStored<Plan | null>(KEYS.planWeekly, null);
  const [mode, setMode] = useState<PlanMode>("daily");
  const [draft, setDraft] = useState({ title: "", deadline: "", priority: "medium" as Priority, minutes: "60" });

  const today = loaded ? toISODate(new Date()) : "";
  const plan = mode === "daily" ? daily : weekly;
  const setPlan = mode === "daily" ? setDaily : setWeekly;
  const openTasks = tasks.filter((t) => !t.done);

  function addTask(e: FormEvent) {
    e.preventDefault();
    const title = draft.title.trim();
    if (!title) {
      toast.error("Give the task a name first.");
      return;
    }
    const minutes = Math.min(480, Math.max(5, Number(draft.minutes) || 60));
    setTasks((prev) => [...prev, { id: uid(), title, deadline: draft.deadline, priority: draft.priority, minutes, done: false }]);
    setDraft((d) => ({ ...d, title: "" }));
  }

  function patchTask(id: string, patch: Partial<Task>) {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }

  function generate() {
    if (openTasks.length === 0) {
      toast.error("Add at least one open task to plan.");
      return;
    }
    setPlan(generatePlan(tasks, mode, toISODate(new Date())));
    toast.success(`${mode === "daily" ? "Daily" : "Weekly"} plan ready`);
  }

  function patchBlock(date: string, id: string, patch: Partial<Block>) {
    setPlan((p) =>
      p ? { ...p, days: p.days.map((d) => (d.date === date ? { ...d, blocks: d.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)) } : d)) } : p,
    );
  }

  function removeBlock(date: string, id: string) {
    setPlan((p) => (p ? { ...p, days: p.days.map((d) => (d.date === date ? { ...d, blocks: d.blocks.filter((b) => b.id !== id) } : d)) } : p));
  }

  function addBlock(date: string) {
    setPlan((p) => {
      if (!p) return p;
      return {
        ...p,
        days: p.days.map((d) => {
          if (d.date !== date) return d;
          const end = d.blocks.reduce((max, b) => Math.max(max, b.start + b.minutes), 9 * 60);
          return { ...d, blocks: [...d.blocks, { id: uid(), title: "New block", start: end + 10, minutes: 30, kind: "task" as const }] };
        }),
      };
    });
  }

  const prompt = buildPrompt({
    role: "You are an experienced productivity coach who plans realistic working days.",
    task: `Build a ${mode} schedule from the task list, ordered by urgency and importance.`,
    context:
      openTasks.length === 0
        ? ""
        : openTasks
            .map((t) => `- ${t.title} | deadline: ${t.deadline || "none"} | priority: ${t.priority} | estimate: ${t.minutes} min`)
            .join("\n"),
    output: "Time blocks between 09:00 and 17:30 with a lunch break and short buffers, plus a brief note explaining the order and anything that did not fit.",
  });

  return (
    <div>
      <PageHeader
        eyebrow="AI Task Planner"
        title="Turn your task list into a realistic schedule"
        description="Add tasks with deadlines and priorities. The Genie sorts them by urgency and importance and builds a daily or weekly plan you can edit."
      />
      <AiNotice demoNote="Schedules are built on your device using clear planning rules: urgent and important work first, a protected lunch break and short buffers." />

      <Panel>
        <h2 className="text-lg font-bold">Add a task</h2>
        <form onSubmit={addTask} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
          <label className="block min-w-0 text-sm font-medium sm:col-span-2 lg:col-span-1">
            Task
            <input
              className={cn(fieldClass, "mt-1")}
              placeholder="e.g. Prepare quarterly report"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            />
          </label>
          <label className="block min-w-0 text-sm font-medium">
            Deadline
            <input type="date" className={cn(fieldClass, "mt-1")} value={draft.deadline} onChange={(e) => setDraft({ ...draft, deadline: e.target.value })} />
          </label>
          <label className="block min-w-0 text-sm font-medium">
            Priority
            <select className={cn(fieldClass, "mt-1")} value={draft.priority} onChange={(e) => setDraft({ ...draft, priority: e.target.value as Priority })}>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </label>
          <label className="block min-w-0 text-sm font-medium">
            Time needed (min)
            <input
              type="number"
              min={5}
              max={480}
              step={5}
              className={cn(fieldClass, "mt-1")}
              value={draft.minutes}
              onChange={(e) => setDraft({ ...draft, minutes: e.target.value })}
            />
          </label>
          <Button type="submit" className="h-10 rounded-lg sm:col-span-2 lg:col-span-1">
            <Plus /> Add task
          </Button>
        </form>
      </Panel>

      <section className="mt-6">
        <h2 className="text-lg font-bold">Your tasks by urgency and importance</h2>
        <p className="mt-1 text-sm text-muted-foreground">Urgent means overdue or due within two days. High and medium priority count as important.</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {QUADRANT_ORDER.map((q) => {
            const list = today ? sortTasks(tasks.filter((t) => quadrantOf(t, today) === q), today) : [];
            return (
              <div key={q} data-testid={`quadrant-${q}`} className={cn("rounded-2xl border p-4", QUADRANT_STYLE[q])}>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-base font-bold text-foreground">{QUADRANTS[q].label}</h3>
                  <span className="text-xs text-muted-foreground">{QUADRANTS[q].hint}</span>
                </div>
                {list.length === 0 ? (
                  <p className="mt-3 text-sm text-muted-foreground">Nothing here.</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {list.map((t) => (
                      <li key={t.id} className="rounded-xl border border-border bg-card p-3 shadow-soft">
                        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
                          <Checkbox checked={t.done} onCheckedChange={(v) => patchTask(t.id, { done: v === true })} aria-label={`Mark ${t.title} as done`} />
                          <input
                            aria-label="Task name"
                            className={cn("min-w-0 rounded-md bg-transparent px-1 py-1 text-sm font-medium outline-hidden focus-visible:bg-muted", t.done && "text-muted-foreground line-through")}
                            value={t.title}
                            onChange={(e) => patchTask(t.id, { title: e.target.value })}
                          />
                          <button
                            type="button"
                            aria-label={`Delete ${t.title}`}
                            onClick={() => setTasks((prev) => prev.filter((x) => x.id !== t.id))}
                            className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                        <div className="mt-2 grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)] gap-2">
                          <input type="date" aria-label="Deadline" className={cn(fieldClass, "h-8 px-2 text-xs")} value={t.deadline} onChange={(e) => patchTask(t.id, { deadline: e.target.value })} />
                          <select aria-label="Priority" className={cn(fieldClass, "h-8 px-2 text-xs")} value={t.priority} onChange={(e) => patchTask(t.id, { priority: e.target.value as Priority })}>
                            <option value="high">High</option>
                            <option value="medium">Medium</option>
                            <option value="low">Low</option>
                          </select>
                          <input
                            type="number"
                            min={5}
                            step={5}
                            aria-label="Minutes needed"
                            className={cn(fieldClass, "h-8 px-2 text-xs")}
                            value={t.minutes}
                            onChange={(e) => patchTask(t.id, { minutes: Math.max(5, Number(e.target.value) || 5) })}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <Panel className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold">Your schedule</h2>
            <DemoBadge />
          </div>
          <div role="tablist" aria-label="Plan type" className="inline-flex rounded-xl bg-muted p-1">
            {(["daily", "weekly"] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={cn("h-9 rounded-lg px-4 text-sm font-semibold capitalize transition-colors", mode === m ? "bg-card text-foreground shadow-soft" : "text-muted-foreground")}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={generate} className="rounded-lg">
            {plan ? <RefreshCw /> : <Sparkles />}
            {plan ? "Regenerate" : "Generate"} {mode} plan
          </Button>
          {plan && (
            <>
              <Button variant="outline" className="rounded-lg" onClick={() => copyText(planToText(plan))}>
                <Copy /> Copy
              </Button>
              <Button
                variant="outline"
                className="rounded-lg"
                onClick={() => {
                  saveOutput("plan", `${mode === "daily" ? "Daily" : "Weekly"} plan, ${formatDay(plan.days[0]?.date ?? toISODate(new Date()))}`, planToText(plan));
                  toast.success("Saved to Saved outputs");
                }}
              >
                <Bookmark /> Save
              </Button>
            </>
          )}
        </div>

        {!plan ? (
          <p className="mt-5 rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            No {mode} plan yet. Add your tasks above, then choose Generate.
          </p>
        ) : (
          <div className="mt-5 space-y-5">
            <label className="block text-sm font-medium">
              Planning notes (editable)
              <Textarea className="mt-1 min-h-32 rounded-xl bg-muted/50 text-sm leading-relaxed" value={plan.notes} onChange={(e) => setPlan({ ...plan, notes: e.target.value })} />
            </label>
            <div className={cn("grid gap-4", plan.mode === "weekly" && "lg:grid-cols-2")}>
              {plan.days.map((day) => (
                <div key={day.date} className="rounded-2xl border border-border p-3 sm:p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold">{formatDay(day.date)}</h3>
                    <Button variant="ghost" size="sm" onClick={() => addBlock(day.date)}>
                      <Plus /> Add block
                    </Button>
                  </div>
                  {day.blocks.length === 0 && <p className="mt-2 text-sm text-muted-foreground">Nothing scheduled.</p>}
                  <ul className="mt-2 space-y-2">
                    {[...day.blocks]
                      .sort((a, b) => a.start - b.start)
                      .map((b) => (
                        <li
                          key={b.id}
                          className={cn(
                            "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border-l-4 py-2 pr-1 pl-2",
                            b.kind === "break" ? "border-sun bg-sun-soft" : "border-primary bg-secondary",
                          )}
                        >
                          <input
                            type="time"
                            aria-label="Start time"
                            className="w-28 rounded-md bg-card px-1.5 py-1 text-sm font-semibold tabular-nums outline-hidden focus-visible:ring-2 focus-visible:ring-ring/40"
                            value={formatClock(b.start)}
                            onChange={(e) => {
                              const start = parseClock(e.target.value);
                              if (start !== null) patchBlock(day.date, b.id, { start });
                            }}
                          />
                          <div className="min-w-0">
                            <input
                              aria-label="Block title"
                              className="w-full min-w-0 rounded-md bg-transparent px-1 py-0.5 text-sm font-medium outline-hidden focus-visible:bg-card"
                              value={b.title}
                              onChange={(e) => patchBlock(day.date, b.id, { title: e.target.value })}
                            />
                            <label className="flex items-center gap-1 px-1 text-xs text-muted-foreground">
                              <input
                                type="number"
                                min={5}
                                step={5}
                                aria-label="Duration in minutes"
                                className="w-11 rounded bg-transparent py-0.5 tabular-nums outline-hidden focus-visible:bg-card"
                                value={b.minutes}
                                onChange={(e) => patchBlock(day.date, b.id, { minutes: Math.max(5, Number(e.target.value) || 5) })}
                              />
                              min, ends {formatClock(b.start + b.minutes)}
                            </label>
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove ${b.title}`}
                            onClick={() => removeBlock(day.date, b.id)}
                            className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-card hover:text-destructive"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
            <PromptPreview prompt={prompt} />
          </div>
        )}
      </Panel>
    </div>
  );
}
