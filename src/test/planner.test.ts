import { describe, expect, it } from "vitest";

import { generatePlan, quadrantOf, sortTasks, type Task } from "@/lib/planner";

const TODAY = "2026-12-14"; // a Monday

function task(over: Partial<Task>): Task {
  return { id: over.title ?? "t", title: "Task", deadline: "", priority: "medium", minutes: 60, done: false, ...over };
}

describe("urgency and importance", () => {
  it("puts an important task due within two days in Do first", () => {
    expect(quadrantOf(task({ priority: "high", deadline: "2026-12-16" }), TODAY)).toBe("do");
    expect(quadrantOf(task({ priority: "high", deadline: "2026-12-10" }), TODAY)).toBe("do");
  });

  it("puts an important task with a distant or no deadline in Schedule", () => {
    expect(quadrantOf(task({ priority: "high", deadline: "2026-12-17" }), TODAY)).toBe("schedule");
    expect(quadrantOf(task({ priority: "medium" }), TODAY)).toBe("schedule");
  });

  it("puts a low-priority task due soon in Quick wins and the rest in Later", () => {
    expect(quadrantOf(task({ priority: "low", deadline: TODAY }), TODAY)).toBe("quick");
    expect(quadrantOf(task({ priority: "low" }), TODAY)).toBe("later");
  });
});

describe("schedule generation", () => {
  const tasks = [
    task({ title: "Tidy inbox", priority: "low" }),
    task({ title: "Board report", priority: "high", deadline: TODAY }),
    task({ title: "Plan Q1", priority: "high", deadline: "2026-12-18" }),
    task({ title: "Finished", priority: "high", deadline: TODAY, done: true }),
  ];

  it("orders urgent and important work first and skips completed tasks", () => {
    expect(sortTasks(tasks.filter((t) => !t.done), TODAY).map((t) => t.title)).toEqual(["Board report", "Plan Q1", "Tidy inbox"]);
    const plan = generatePlan(tasks, "daily", TODAY);
    const titles = plan.days[0]?.blocks.filter((b) => b.kind === "task").map((b) => b.title);
    expect(titles).toEqual(["Board report", "Plan Q1", "Tidy inbox"]);
    expect(plan.days[0]?.blocks[0]?.start).toBe(9 * 60);
  });

  it("spreads a weekly plan over five working days without passing a deadline", () => {
    const heavy = [1, 2, 3, 4].map((n) => task({ title: `Deep work ${n}`, priority: "high", minutes: 180 }));
    const due = task({ title: "Due Tuesday", priority: "low", deadline: "2026-12-15", minutes: 60 });
    const plan = generatePlan([...heavy, due], "weekly", TODAY);
    expect(plan.days).toHaveLength(5);
    const day = plan.days.find((d) => d.blocks.some((b) => b.title === "Due Tuesday"));
    expect(day && day.date <= "2026-12-15").toBe(true);
    expect(plan.unplaced).toEqual([]);
  });
});
