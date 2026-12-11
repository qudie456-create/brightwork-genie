/**
 * Demo responder. No AI service is connected, so these functions build structured
 * drafts on the device from what the user typed. Every screen labels them as demo output.
 */
import { uid } from "./id";
import { buildPrompt } from "./prompt";

function pick<T>(items: readonly T[], index: number): T {
  const item = items[((index % items.length) + items.length) % items.length];
  if (item === undefined) throw new Error("pick() needs a non-empty list");
  return item;
}

function cap(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// ---------- Research ----------

export interface ResearchResult {
  id: string;
  question: string;
  context: string;
  createdAt: string;
  variant: number;
  summary: string;
  insights: string;
  findings: string;
  recommendations: string;
}

type QuestionKind = "compare" | "how" | "why" | "decide" | "explore";

function questionKind(q: string): QuestionKind {
  const s = q.toLowerCase();
  if (/\b(vs\.?|versus|compare|comparison|better than|difference between)\b/.test(s)) return "compare";
  if (/^\s*should\b|\bworth\b|\bshould (we|i)\b/.test(s)) return "decide";
  if (/^\s*how\b|\bways to\b|\bimprove\b|\breduce\b|\bincrease\b/.test(s)) return "how";
  if (/^\s*why\b|\bcauses?\b|\breasons?\b/.test(s)) return "why";
  return "explore";
}

const DOUBLE_LAST = new Set(["run", "get", "cut", "set", "plan", "stop", "begin", "win", "ship"]);

function gerund(verb: string): string {
  const v = verb.toLowerCase();
  if (v.endsWith("ing")) return v;
  if (DOUBLE_LAST.has(v)) return `${v}${v.slice(-1)}ing`;
  if (v.endsWith("ie")) return `${v.slice(0, -2)}ying`;
  if (v.endsWith("e") && !v.endsWith("ee")) return `${v.slice(0, -1)}ing`;
  return `${v}ing`;
}

/** "How can we reduce meeting overload?" becomes "reducing meeting overload". */
export function researchTopic(question: string): string {
  const original = question.trim().replace(/[?.!\s]+$/, "");
  const action = /^(how|should|can|could)\s+(?:(?:can|do|should|could|would|might)\s+)?(?:we|i|you|to|a team|teams|companies|managers)\s+(?:best\s+)?([a-z]+)\s+(.+)$/i.exec(original);
  if (action?.[2] && action[3]) return `${gerund(action[2])} ${action[3]}`;
  const lead =
    /^(what|how|why|should|can|could|is|are|does|do|which|when|where|who|would)\b\s*(is|are|do|does|can|should|would|could|the best way to|the best ways to|the)?\s*/i;
  const t = original.replace(lead, "");
  return t.length >= 4 ? t : original;
}

interface Lens {
  name: string;
  insight: (t: string) => string;
  finding: (t: string) => string;
  rec: (t: string) => string;
}

const LENSES: readonly Lens[] = [
  {
    name: "People and adoption",
    insight: (t) => `Results from ${t} usually depend more on how people adopt it than on the idea itself.`,
    finding: (t) => `Check who is affected by ${t}, what changes in their day, and where resistance or skills gaps are likely.`,
    rec: (t) => `Interview three to five people closest to ${t} before committing to a direction.`,
  },
  {
    name: "Process and workflow",
    insight: (t) => `The impact of ${t} tends to show up at hand-offs between people or teams, not within one step.`,
    finding: (t) => `Map the current workflow around ${t} end to end and mark delays, rework and duplicated effort.`,
    rec: () => `Pick the single biggest bottleneck and test one change there first.`,
  },
  {
    name: "Cost and value",
    insight: (t) => `The real cost of ${t} includes time, training and maintenance, not only the visible price.`,
    finding: (t) => `Estimate the time and money ${t} costs today, and what a realistic improvement would be worth per month.`,
    rec: () => `Write a one-page business case with a best, expected and worst scenario.`,
  },
  {
    name: "Risk and compliance",
    insight: (t) => `Risks around ${t} are easier to manage when they are named early and given an owner.`,
    finding: (t) => `List what could go wrong with ${t}: data privacy, quality, dependency on one person or supplier, and regulation in your sector.`,
    rec: () => `Agree the two or three risks that would stop the work, and how you would spot them.`,
  },
  {
    name: "Evidence and measurement",
    insight: (t) => `Opinions about ${t} vary widely, so decide up front what evidence would change your mind.`,
    finding: (t) => `Look for recent, credible sources on ${t}: industry surveys, peer-reviewed studies and case studies from organisations similar to yours.`,
    rec: () => `Choose two measures of success and record a baseline before changing anything.`,
  },
  {
    name: "Tools and technology",
    insight: (t) => `Tools can speed up ${t}, but only when the underlying process is already clear.`,
    finding: (t) => `Review which tools you already have that support ${t} before considering new ones, and how well they are used.`,
    rec: () => `Run a small, time-boxed trial with a clear owner and review date.`,
  },
];

const SUMMARY: Record<QuestionKind, (t: string) => string> = {
  compare: (t) => `This brief sets out how to compare the options in "${t}" fairly: agree the criteria that matter to your team, weigh each option against them, and test the leading option on a small scale before deciding.`,
  decide: (t) => `This brief frames the decision on ${t}: what you would gain, what it would cost, what could go wrong, and what evidence would make the choice clear.`,
  how: (t) => `This brief breaks down how to approach ${t}: understand the current situation, find the biggest lever, try a small change and measure whether it worked.`,
  why: (t) => `This brief explores the likely causes behind ${t}, separating symptoms from root causes and showing how to confirm each one with evidence.`,
  explore: (t) => `This brief gives a structured overview of ${t}: the angles worth investigating, what to look for under each, and practical next steps.`,
};

export function researchPrompt(question: string, context: string): string {
  return buildPrompt({
    role: "You are a careful workplace research analyst who separates evidence from opinion.",
    task: `Research this question and report what you find: ${question.trim()}`,
    context: context.trim(),
    output: "Four sections: Summary (3-4 sentences), Key insights (bullets), Findings (grouped by theme), Recommendations (numbered, practical). Flag anything uncertain.",
  });
}

export function demoResearch(question: string, context: string, variant = 0): ResearchResult {
  const topic = researchTopic(question);
  const kind = questionKind(question);
  const lenses = [0, 1, 2, 3].map((i) => pick(LENSES, variant * 2 + i));
  const who = context.trim() ? ` Context considered: ${context.trim()}.` : "";

  return {
    id: uid(),
    question: question.trim(),
    context: context.trim(),
    createdAt: new Date().toISOString(),
    variant,
    summary: `${SUMMARY[kind](topic)}${who}\n\nDemo mode cannot look up live facts or sources, so treat this as a research plan to fill in with real evidence.`,
    insights: lenses.map((l) => `• ${l.insight(topic)}`).join("\n"),
    findings: lenses.map((l) => `${l.name}\n${l.finding(topic)}`).join("\n\n"),
    recommendations: [...lenses.map((l) => l.rec(topic)), "Review the findings with a colleague and note what is still uncertain."]
      .map((r, i) => `${i + 1}. ${cap(r)}`)
      .join("\n"),
  };
}

export function researchToText(r: ResearchResult): string {
  return [
    `Research question: ${r.question}`,
    "",
    "SUMMARY",
    r.summary,
    "",
    "KEY INSIGHTS",
    r.insights,
    "",
    "FINDINGS",
    r.findings,
    "",
    "RECOMMENDATIONS",
    r.recommendations,
  ].join("\n");
}

// ---------- Chat ----------

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  variant: number;
}

type Intent = "email" | "report" | "brainstorm" | "agenda" | "problem" | "refine" | "general";

function intentOf(text: string, hasPrevious: boolean): Intent {
  const s = text.toLowerCase();
  if (hasPrevious && /\b(shorter|shorten|more formal|friendlier|more friendly|rewrite|rephrase|more concise)\b/.test(s)) return "refine";
  if (/\b(e-?mail|reply to|follow[- ]up message|message to)\b/.test(s)) return "email";
  if (/\b(agenda|meeting plan)\b/.test(s)) return "agenda";
  if (/\b(report|status update|summary|write-?up|memo)\b/.test(s)) return "report";
  if (/\b(brainstorm|ideas?|suggestions?)\b/.test(s)) return "brainstorm";
  if (/\b(problem|issue|struggl|conflict|stuck|overwhelm|how (do|can|should) i|deal with|handle)\b/.test(s)) return "problem";
  return "general";
}

function chatTopic(text: string): string {
  const about = /\b(?:about|regarding|on|for|around)\s+(.+?)[.?!\s]*$/i.exec(text)?.[1];
  if (about && about.length > 2) return about;
  const stripped = text
    .trim()
    .replace(/[.?!\s]+$/, "")
    .replace(/^(please\s+)?(can|could|would) you\s+/i, "")
    .replace(/^(please\s+)?(help me( to)?\s+)?/i, "")
    .replace(/^(draft|write|create|brainstorm|give me|prepare|make|suggest|how (do|can|should) i)\s+/i, "")
    .replace(/^(an?|some|me|the)\s+/i, "")
    .replace(/^(e-?mail|report|ideas?|list|agenda|summary)\s*(of|to|that|which)?\s*/i, "");
  return stripped || "this";
}

function recipient(text: string): string | null {
  const m = /\bto\s+(my\s+[a-z]+|the\s+[a-z]+(?:\s+team)?|our\s+[a-z]+|[A-Z][a-z]+)\b/.exec(text);
  return m?.[1] ?? null;
}

export function chatPrompt(history: ChatMessage[]): string {
  const users = history.filter((m) => m.role === "user");
  const last = users[users.length - 1]?.content ?? "";
  const earlier = history
    .slice(-5, -1)
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content.slice(0, 140)}`)
    .join("\n");
  return buildPrompt({
    role: "You are a practical, professional workplace assistant.",
    task: last,
    context: earlier ? `Earlier in this conversation:\n${earlier}` : "",
    output: "A ready-to-use answer in clear business English with short paragraphs or bullets. Mark anything the user must fill in with [brackets].",
  });
}

export function demoChatReply(history: ChatMessage[], variant = 0): string {
  const users = history.filter((m) => m.role === "user");
  const last = users[users.length - 1];
  if (!last) return "Tell me what you are working on and I will help you draft, plan or think it through.";
  const lastIndex = history.lastIndexOf(last);
  const previousAnswer = [...history.slice(0, lastIndex)].reverse().find((m) => m.role === "assistant");
  const text = last.content;
  const intent = intentOf(text, Boolean(previousAnswer));
  const topic = chatTopic(text);

  switch (intent) {
    case "refine": {
      const lines = (previousAnswer?.content ?? "").split("\n").filter((l) => l.trim() !== "");
      if (/shorter|shorten|concise/i.test(text)) {
        const keep = lines.slice(0, Math.max(3, Math.ceil(lines.length / 2)));
        return `Here is a shorter version:\n\n${keep.join("\n")}`;
      }
      return `Here is the previous draft again for you to adjust. Demo mode cannot rewrite tone, so use Edit to change the wording:\n\n${lines.join("\n")}`;
    }
    case "email": {
      const to = recipient(text);
      const greeting = to ? `Hi ${/^(my|the|our)\s/i.test(to) ? "[name]" : to},` : "Hi [name],";
      const opening = pick(
        [
          `I hope you are well. I am getting in touch about ${topic}.`,
          `Thanks for your time. I wanted to follow up on ${topic}.`,
        ],
        variant,
      );
      const ask = pick(
        [
          "Could you let me know your thoughts by [date]? I am happy to talk it through on a short call if that is easier.",
          "Would [date] work for you to confirm next steps? Let me know if you need anything from me before then.",
        ],
        variant,
      );
      return `Subject: ${cap(topic)}\n\n${greeting}\n\n${opening}\n\n[One or two sentences with the key details: what has happened, what you need, and why it matters.]\n\n${ask}\n\nKind regards,\n[Your name]`;
    }
    case "agenda":
      return `Meeting agenda: ${cap(topic)}\n\n1. Purpose and desired outcome (5 min)\n2. Where things stand today (10 min)\n3. Open questions and blockers (15 min)\n4. Decisions needed (10 min)\n5. Actions, owners and dates (5 min)\n\nBefore the meeting: share any background reading and ask attendees to add blockers in advance.`;
    case "report":
      return `Report outline: ${cap(topic)}\n\n1. Summary\n[Two or three sentences: the main message and what you need from the reader.]\n\n2. Progress since last update\n• [Achievement and its result]\n• [Achievement and its result]\n\n3. Issues and risks\n• [Issue] and its impact, with the proposed action\n\n4. Next steps\n• [Action], [owner], [date]\n\n5. Decisions or support needed\n• [What you need and by when]`;
    case "brainstorm": {
      const angles = [
        `Quick win: the smallest change to ${topic} you could try this week.`,
        `Remove a step: what in ${topic} could stop altogether without anyone noticing?`,
        `Ask the people closest to it: run a 20-minute session on ${topic} with those who do the work.`,
        `Borrow an approach: how does another team or industry handle ${topic}?`,
        `Automate the repeatable part of ${topic} with a template or checklist.`,
        `Flip it: what would make ${topic} worse? Then do the opposite.`,
        `Set a constraint: how would you tackle ${topic} with half the time or budget?`,
      ];
      const chosen = [0, 1, 2, 3, 4].map((i) => pick(angles, variant * 2 + i));
      return `Ideas for ${topic}:\n\n${chosen.map((a, i) => `${i + 1}. ${a}`).join("\n")}\n\nPick the two that feel most practical and I can help you shape them further.`;
    }
    case "problem":
      return `Here is a way to work through ${topic}:\n\n1. Define it in one sentence. What exactly is happening, and how often?\n2. Separate facts from assumptions. What do you know for certain?\n3. Find the cause. Ask "why" until you reach something you can act on.\n4. List two or three options, including doing nothing, with the upside and risk of each.\n5. Choose the smallest step that tests your preferred option, and set a date to review it.\n\nIf other people are involved, raise it early and describe the impact rather than the person.`;
    default:
      return `Here is how I would approach "${text.trim().replace(/[.?!\s]+$/, "")}":\n\n• Goal: what a good outcome looks like, in one sentence.\n• Audience: who it is for and what they already know.\n• Key points: the three things that must come across.\n• Next step: the first action and who owns it.\n\nTell me whether you want an email, a report, a list of ideas or a plan, and I will draft it.`;
  }
}
