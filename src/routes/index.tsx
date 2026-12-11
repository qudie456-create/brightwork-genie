import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { ArrowRight, Bookmark, CalendarCheck, CheckCircle2, Clock, ListTodo, MessagesSquare, Search } from "lucide-react";

import { Panel } from "@/components/genie-ui";
import { Progress } from "@/components/ui/progress";
import { daysUntil, formatDay, isUrgent, QUADRANTS, quadrantOf, sortTasks, toISODate, type Task } from "@/lib/planner";
import type { SavedOutput } from "@/lib/saved";
import { KEYS, useStored } from "@/lib/storage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard | AI Workplace Genie" },
      { name: "description", content: "Your productivity overview: open tasks, deadlines and quick access to the planner, research and chat tools." },
      { property: "og:title", content: "Dashboard | AI Workplace Genie" },
      { property: "og:description", content: "Your productivity overview and quick access to the planner, research and chat tools." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const actions = [
  { to: "/planner", icon: CalendarCheck, title: "Plan my day", text: "Turn tasks, deadlines and priorities into a schedule." },
  { to: "/research", icon: Search, title: "Research a question", text: "Get a structured brief with insights and recommendations." },
  { to: "/chat", icon: MessagesSquare, title: "Ask the chatbot", text: "Draft emails and reports, brainstorm and solve problems." },
] as const;

function Dashboard() {
  const hydrated = useHydrated();
  const [tasks, , loaded] = useStored<Task[]>(KEYS.tasks, []);
  const [saved] = useStored<SavedOutput[]>(KEYS.saved, []);

  const now = hydrated ? new Date() : null;
  const today = now ? toISODate(now) : "";
  const hour = now?.getHours() ?? 9;
  const greeting = !now ? "Welcome back" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const open = tasks.filter((t) => !t.done);
  const done = tasks.length - open.length;
  const dueSoon = today ? open.filter((t) => isUrgent(t, today)).length : 0;
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const focus = today ? sortTasks(open, today).slice(0, 4) : [];

  const stats = [
    { label: "Open tasks", value: open.length, icon: ListTodo },
    { label: "Due soon", value: dueSoon, icon: Clock },
    { label: "Completed", value: done, icon: CheckCircle2 },
    { label: "Saved outputs", value: saved.length, icon: Bookmark },
  ];

  return (
    <div className="space-y-6">
      <section className="bg-hero relative overflow-hidden rounded-3xl border border-border p-6 shadow-soft sm:p-10">
        <p className="text-sm font-medium text-secondary-foreground">{today ? formatDay(today) : "\u00a0"}</p>
        <h1 className="mt-2 max-w-xl text-3xl font-bold text-foreground sm:text-4xl">{greeting}. What shall we get done today?</h1>
        <p className="mt-3 max-w-xl text-sm text-foreground/75 sm:text-base">
          {loaded && open.length > 0
            ? `You have ${open.length} open task${open.length === 1 ? "" : "s"}${dueSoon ? `, ${dueSoon} due soon` : ""}. Let the Genie organise them.`
            : "Add your tasks and let the Genie organise your workload, research your questions and draft your documents."}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/planner"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-lift transition-transform hover:-translate-y-0.5"
          >
            Plan my day <ArrowRight className="size-4" />
          </Link>
          <Link
            to="/chat"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
          >
            Ask the chatbot
          </Link>
        </div>
      </section>

      <section aria-label="Productivity overview" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-border bg-card p-4 shadow-soft">
            <div className="flex items-center justify-between gap-2">
              <p className="min-w-0 truncate text-xs font-medium text-muted-foreground sm:text-sm">{s.label}</p>
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-secondary text-primary">
                <s.icon className="size-4" />
              </span>
            </div>
            <p className="mt-2 font-display text-3xl font-bold text-foreground">{s.value}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <Panel className="lg:col-span-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Today's focus</h2>
            <Link to="/planner" className="shrink-0 text-sm font-semibold text-primary hover:underline">
              Open planner
            </Link>
          </div>
          <div className="mt-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Tasks completed</span>
              <span className="font-semibold text-foreground">{percent}%</span>
            </div>
            <Progress value={percent} className="mt-2 h-2.5 bg-secondary" />
          </div>
          {focus.length === 0 ? (
            <p className="mt-5 rounded-xl border border-dashed border-border p-5 text-center text-sm text-muted-foreground">
              No open tasks yet. Add your first task in the Task Planner.
            </p>
          ) : (
            <ul className="mt-5 space-y-2">
              {focus.map((t) => {
                const days = daysUntil(t.deadline, today);
                return (
                  <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl bg-muted/60 px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{t.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {days === null ? "No deadline" : days < 0 ? "Overdue" : days === 0 ? "Due today" : `Due in ${days} day${days === 1 ? "" : "s"}`}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-sun-soft px-2.5 py-1 text-xs font-semibold text-sun-foreground">
                      {QUADRANTS[quadrantOf(t, today)].label}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel className="lg:col-span-2">
          <h2 className="text-lg font-bold">Quick actions</h2>
          <div className="mt-4 space-y-3">
            {actions.map((a) => (
              <Link
                key={a.to}
                to={a.to}
                className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border p-3 transition-colors hover:border-primary hover:bg-secondary"
              >
                <span className="grid size-10 place-items-center rounded-xl bg-sun text-sun-foreground">
                  <a.icon className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">{a.title}</span>
                  <span className="block text-xs text-muted-foreground">{a.text}</span>
                </span>
                <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </Link>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
