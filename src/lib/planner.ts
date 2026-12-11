import { uid } from "./id";

export type Priority = "high" | "medium" | "low";
export type Quadrant = "do" | "schedule" | "quick" | "later";
export type PlanMode = "daily" | "weekly";

export interface Task {
  id: string;
  title: string;
  /** yyyy-mm-dd, or "" when there is no deadline */
  deadline: string;
  priority: Priority;
  minutes: number;
  done: boolean;
}

export interface Block {
  id: string;
  title: string;
  /** minutes after midnight */
  start: number;
  minutes: number;
  kind: "task" | "break";
}

export interface PlanDay {
  date: string;
  blocks: Block[];
}

export interface Plan {
  mode: PlanMode;
  generatedAt: string;
  days: PlanDay[];
  unplaced: string[];
  notes: string;
}

/** A task is urgent when it is overdue or due within this many days. */
export const URGENT_WITHIN_DAYS = 2;
const DAY_START = 9 * 60;
const DAY_END = 17 * 60 + 30;
const LUNCH_AFTER = 11 * 60 + 30;
const LUNCH_BY = 13 * 60;
const LUNCH_MINUTES = 45;
const BUFFER = 10;
const WEEKLY_FOCUS_CAPACITY = 6 * 60;

export const QUADRANTS: Record<Quadrant, { label: string; hint: string }> = {
  do: { label: "Do first", hint: "Urgent and important" },
  schedule: { label: "Schedule", hint: "Important, not urgent" },
  quick: { label: "Quick wins", hint: "Urgent, lower importance" },
  later: { label: "Later", hint: "Neither urgent nor important" },
};

export function toISODate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function parseISODate(iso: string): Date {
  const [y = 1970, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function daysUntil(deadline: string, today: string): number | null {
  if (!deadline) return null;
  const ms = parseISODate(deadline).getTime() - parseISODate(today).getTime();
  return Math.round(ms / 86_400_000);
}

export function isUrgent(task: Task, today: string): boolean {
  const days = daysUntil(task.deadline, today);
  return days !== null && days <= URGENT_WITHIN_DAYS;
}

export function isImportant(task: Task): boolean {
  return task.priority !== "low";
}

export function quadrantOf(task: Task, today: string): Quadrant {
  const urgent = isUrgent(task, today);
  const important = isImportant(task);
  if (urgent && important) return "do";
  if (important) return "schedule";
  if (urgent) return "quick";
  return "later";
}

const QUADRANT_RANK: Record<Quadrant, number> = { do: 0, quick: 1, schedule: 2, later: 3 };
const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

/** Most pressing first: quadrant, then deadline, then priority, then shortest. */
export function sortTasks(tasks: Task[], today: string): Task[] {
  return [...tasks].sort((a, b) => {
    const q = QUADRANT_RANK[quadrantOf(a, today)] - QUADRANT_RANK[quadrantOf(b, today)];
    if (q !== 0) return q;
    const da = daysUntil(a.deadline, today) ?? Number.POSITIVE_INFINITY;
    const db = daysUntil(b.deadline, today) ?? Number.POSITIVE_INFINITY;
    if (da !== db) return da - db;
    const p = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (p !== 0) return p;
    return a.minutes - b.minutes;
  });
}

function layoutDay(tasks: Task[]): { blocks: Block[]; leftover: Task[] } {
  const blocks: Block[] = [];
  const leftover: Task[] = [];
  let cursor = DAY_START;
  let lunchTaken = false;

  for (const task of tasks) {
    if (!lunchTaken && cursor >= LUNCH_AFTER && cursor + task.minutes > LUNCH_BY) {
      blocks.push({ id: uid(), title: "Lunch break", start: cursor, minutes: LUNCH_MINUTES, kind: "break" });
      cursor += LUNCH_MINUTES;
      lunchTaken = true;
    }
    const isFirst = !blocks.some((b) => b.kind === "task");
    if (cursor + task.minutes > DAY_END && !isFirst) {
      leftover.push(task);
      continue;
    }
    blocks.push({ id: uid(), title: task.title, start: cursor, minutes: task.minutes, kind: "task" });
    cursor += task.minutes + BUFFER;
  }
  return { blocks, leftover };
}

/** The next five working days, starting today (weekends skipped). */
export function workdaysFrom(today: string, count = 5): string[] {
  const days: string[] = [];
  const d = parseISODate(today);
  while (days.length < count) {
    const weekday = d.getDay();
    if (weekday !== 0 && weekday !== 6) days.push(toISODate(d));
    d.setDate(d.getDate() + 1);
  }
  return days;
}

function buildNotes(mode: PlanMode, ordered: Task[], placed: number, unplaced: string[], today: string): string {
  if (ordered.length === 0) return "No open tasks to plan. Add a task to get started.";
  const lines: string[] = [];
  const totalMin = ordered.reduce((sum, t) => sum + t.minutes, 0);
  const hours = (totalMin / 60).toFixed(1).replace(/\.0$/, "");
  lines.push(
    `${mode === "daily" ? "Today's" : "This week's"} plan covers ${placed} of ${ordered.length} open task${ordered.length === 1 ? "" : "s"} (about ${hours} h of focused work).`,
  );
  const first = ordered[0];
  if (first) {
    const days = daysUntil(first.deadline, today);
    const when =
      days === null ? "it has the highest priority" : days < 0 ? "it is overdue" : days === 0 ? "it is due today" : `it is due in ${days} day${days === 1 ? "" : "s"}`;
    lines.push(`Start with "${first.title}" because ${when}.`);
  }
  const doFirst = ordered.filter((t) => quadrantOf(t, today) === "do").length;
  if (doFirst > 1) lines.push(`${doFirst} tasks are both urgent and important, so they come before everything else.`);
  const later = ordered.filter((t) => quadrantOf(t, today) === "later");
  if (later.length > 0) lines.push(`Lower-value work (${later.map((t) => `"${t.title}"`).join(", ")}) sits at the end and can move if the day slips.`);
  if (unplaced.length > 0) lines.push(`Not enough time for: ${unplaced.join(", ")}. Consider moving, shortening or delegating these.`);
  lines.push("Each block has a 10-minute buffer after it, and lunch is protected.");
  return lines.join("\n");
}

export function generatePlan(tasks: Task[], mode: PlanMode, today: string): Plan {
  const ordered = sortTasks(
    tasks.filter((t) => !t.done && t.title.trim() !== ""),
    today,
  );
  const days: PlanDay[] = [];
  const unplacedTasks: Task[] = [];

  if (mode === "daily") {
    const { blocks, leftover } = layoutDay(ordered);
    days.push({ date: today, blocks });
    unplacedTasks.push(...leftover);
  } else {
    const dates = workdaysFrom(today);
    const buckets = dates.map((date) => ({ date, used: 0, tasks: [] as Task[] }));
    for (const task of ordered) {
      const fits = buckets.filter((b) => b.used + task.minutes <= WEEKLY_FOCUS_CAPACITY || b.tasks.length === 0);
      const beforeDeadline = task.deadline ? fits.filter((b) => b.date <= task.deadline) : fits;
      const target = beforeDeadline[0] ?? fits[0];
      if (!target) {
        unplacedTasks.push(task);
        continue;
      }
      target.tasks.push(task);
      target.used += task.minutes;
    }
    for (const bucket of buckets) {
      const { blocks, leftover } = layoutDay(bucket.tasks);
      days.push({ date: bucket.date, blocks });
      unplacedTasks.push(...leftover);
    }
  }

  const unplaced = unplacedTasks.map((t) => t.title);
  return {
    mode,
    generatedAt: new Date().toISOString(),
    days,
    unplaced,
    notes: buildNotes(mode, ordered, ordered.length - unplaced.length, unplaced, today),
  };
}

export function formatClock(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export function parseClock(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function formatDay(iso: string): string {
  return parseISODate(iso).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });
}

export function planToText(plan: Plan): string {
  const parts: string[] = [`${plan.mode === "daily" ? "Daily" : "Weekly"} plan`, "", plan.notes, ""];
  for (const day of plan.days) {
    parts.push(formatDay(day.date));
    if (day.blocks.length === 0) parts.push("  (nothing scheduled)");
    for (const b of [...day.blocks].sort((x, y) => x.start - y.start)) {
      parts.push(`  ${formatClock(b.start)}-${formatClock(b.start + b.minutes)}  ${b.title}`);
    }
    parts.push("");
  }
  return parts.join("\n").trim();
}
