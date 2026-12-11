import { createFileRoute } from "@tanstack/react-router";
import { Bookmark, Check, Copy, Pencil, RefreshCw, Send, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { toast } from "sonner";

import { AiNotice, copyText, PageHeader, Panel, PromptPreview } from "@/components/genie-ui";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { chatPrompt, demoChatReply, type ChatMessage } from "@/lib/demo-ai";
import { uid } from "@/lib/id";
import { saveOutput } from "@/lib/saved";
import { KEYS, useStored } from "@/lib/storage";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { title: "AI Workplace Chatbot | AI Workplace Genie" },
      { name: "description", content: "Chat with a workplace assistant to draft emails, write reports, brainstorm ideas and work through problems." },
      { property: "og:title", content: "AI Workplace Chatbot | AI Workplace Genie" },
      { property: "og:description", content: "Draft emails, write reports, brainstorm ideas and solve work problems in a chat." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChatPage,
});

const starters = [
  "Draft an email to my manager about moving the project deadline",
  "Write a report on this month's team progress",
  "Brainstorm ideas for improving team communication",
  "How do I handle a conflict with a colleague?",
];

function ChatPage() {
  const [messages, setMessages] = useStored<ChatMessage[]>(KEYS.chat, []);
  const [input, setInput] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  function send(text: string) {
    const content = text.trim();
    if (!content) return;
    setMessages((prev) => {
      const withUser: ChatMessage[] = [...prev, { id: uid(), role: "user", content, variant: 0 }];
      return [...withUser, { id: uid(), role: "assistant", content: demoChatReply(withUser, 0), variant: 0 }];
    });
    setInput("");
  }

  function regenerate() {
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      if (!last || last.role !== "assistant") return prev;
      const history = prev.slice(0, -1);
      const variant = last.variant + 1;
      return [...history, { ...last, content: demoChatReply(history, variant), variant }];
    });
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    send(input);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  }

  const lastId = messages[messages.length - 1]?.id;

  return (
    <div>
      <PageHeader
        eyebrow="AI Workplace Chatbot"
        title="Ask for help with anything at work"
        description="Draft emails, outline reports, brainstorm ideas or talk through a problem. Edit, regenerate, copy or save any answer."
      />
      <AiNotice demoNote="Replies are drafted on your device from templates matched to your request, with [brackets] where your details go." />

      <Panel className="p-0 sm:p-0">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <p className="flex min-w-0 items-center gap-2 text-sm font-semibold">
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary text-sun">
              <Sparkles className="size-4" />
            </span>
            <span className="truncate">Workplace Genie</span>
          </p>
          {messages.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setMessages([])}>
              <Trash2 /> Clear chat
            </Button>
          )}
        </div>

        <div className="max-h-[60vh] min-h-72 space-y-4 overflow-y-auto px-3 py-4 sm:px-5" aria-live="polite">
          {messages.length === 0 && (
            <div className="py-6 text-center">
              <p className="font-display text-lg font-bold">How can I help today?</p>
              <p className="mt-1 text-sm text-muted-foreground">Try one of these to get started.</p>
              <div className="mx-auto mt-4 grid max-w-2xl gap-2 sm:grid-cols-2">
                {starters.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="rounded-xl border border-border bg-secondary p-3 text-left text-sm font-medium text-secondary-foreground hover:border-primary"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => (
            <div key={m.id} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[92%] sm:max-w-[80%]", m.role === "assistant" && "w-full")}>
                {editing === m.id ? (
                  <Textarea
                    autoFocus
                    aria-label="Edit answer"
                    className="min-h-56 rounded-2xl text-sm leading-relaxed"
                    value={m.content}
                    onChange={(e) => setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, content: e.target.value } : x)))}
                  />
                ) : (
                  <div
                    className={cn(
                      "rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap",
                      m.role === "user" ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-muted text-foreground",
                    )}
                  >
                    {m.content}
                  </div>
                )}
                {m.role === "assistant" && (
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    <span className="mr-1 text-xs font-medium text-sun-foreground">Demo answer</span>
                    <Button variant="ghost" size="sm" onClick={() => copyText(m.content)}>
                      <Copy /> Copy
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setEditing(editing === m.id ? null : m.id)}>
                      {editing === m.id ? <Check /> : <Pencil />} {editing === m.id ? "Done" : "Edit"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        saveOutput("chat", m.content.split("\n")[0]?.slice(0, 80) || "Chat answer", m.content);
                        toast.success("Saved to Saved outputs");
                      }}
                    >
                      <Bookmark /> Save
                    </Button>
                    {m.id === lastId && (
                      <Button variant="ghost" size="sm" onClick={regenerate}>
                        <RefreshCw /> Regenerate
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        <form onSubmit={onSubmit} className="border-t border-border p-3 sm:p-4">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
            <Textarea
              aria-label="Message"
              rows={2}
              className="min-h-12 resize-none rounded-xl text-base"
              placeholder="Ask a workplace question. Leave out confidential details."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
            />
            <Button type="submit" aria-label="Send message" className="size-12 rounded-xl" disabled={!input.trim()}>
              <Send />
            </Button>
          </div>
        </form>
      </Panel>

      {messages.length > 0 && (
        <div className="mt-4">
          <PromptPreview prompt={chatPrompt(messages[messages.length - 1]?.role === "assistant" ? messages.slice(0, -1) : messages)} />
        </div>
      )}
    </div>
  );
}
