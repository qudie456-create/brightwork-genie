import { ChevronDown, FlaskConical, ShieldCheck, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-sun shadow-soft", className)}>
      <Sparkles className="size-5" fill="currentColor" />
    </span>
  );
}

export function PageHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <div className="mb-6">
      <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">{eyebrow}</p>
      <h1 className="mt-1 text-2xl font-bold text-foreground sm:text-3xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">{description}</p>
    </div>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn("rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-6", className)}>{children}</section>;
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-sun bg-sun-soft px-2.5 py-1 text-xs font-semibold text-sun-foreground",
        className,
      )}
    >
      <FlaskConical className="size-3.5" />
      Demo mode
    </span>
  );
}

/** Shown beside every AI tool: what demo mode means, plus the review and confidentiality reminders. */
export function AiNotice({ demoNote }: { demoNote: string }) {
  return (
    <div className="mb-6 grid gap-3 md:grid-cols-2">
      <div className="flex gap-3 rounded-xl border border-sun bg-sun-soft p-3 text-sm text-sun-foreground">
        <FlaskConical className="mt-0.5 size-4 shrink-0" />
        <p>
          <strong>Demo mode.</strong> No live AI service is connected. {demoNote}
        </p>
      </div>
      <div className="flex gap-3 rounded-xl border border-border bg-secondary p-3 text-sm text-secondary-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" />
        <p>
          <strong>Keep it confidential.</strong> Leave out client names, personal data and sensitive company information. Review every
          output before professional use.
        </p>
      </div>
    </div>
  );
}

export function PromptPreview({ prompt }: { prompt: string }) {
  return (
    <details className="group rounded-xl border border-border bg-muted/60 text-sm">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 font-medium text-muted-foreground">
        View the structured prompt (role, task, context, output)
        <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <pre className="border-t border-border px-3 py-3 font-sans text-xs leading-relaxed whitespace-pre-wrap text-foreground">{prompt}</pre>
    </details>
  );
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  } catch {
    toast.error("Copying is blocked in this browser. Select the text and copy it manually.");
  }
}

export const fieldClass =
  "h-10 w-full min-w-0 rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-hidden transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";
