import { useEffect, useRef, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { MessageCircle, Send, Soup, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { chatWithTiffinBot } from "@/lib/tiffinhub.functions";
import type { ChatAction } from "@/lib/tiffinhub.types";

type Message = {
  speaker: "user" | "bot";
  text: string;
  actions: ChatAction[];
};

const STARTER_QUESTIONS = [
  "What's on today's menu?",
  "Show me meal plans",
  "Do you have Jain meals?",
  "Which areas do you serve?",
];

export function TiffinBotWidget() {
  const callChat = useServerFn(chatWithTiffinBot);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [sending, setSending] = useState(false);
  const [questions, setQuestions] = useState(STARTER_QUESTIONS);
  const [messages, setMessages] = useState<Message[]>([
    {
      speaker: "bot",
      text: "Namaste. I can help with the current menu, meal plans, delivery areas, and subscriptions.",
      actions: [],
    },
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stored = window.sessionStorage.getItem("tiffinhub_chat_session");
    const nextSession = stored || `tiffin_${crypto.randomUUID().slice(0, 8)}`;
    window.sessionStorage.setItem("tiffinhub_chat_session", nextSession);
    setSessionId(nextSession);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  async function sendMessage(event?: FormEvent<HTMLFormElement>, override?: string) {
    event?.preventDefault();
    const value = (override ?? text).trim();
    if (!value || sending) return;
    const activeSession = sessionId || `tiffin_${crypto.randomUUID().slice(0, 8)}`;
    setSessionId(activeSession);
    if (!override) setText("");
    setMessages((current) => [...current, { speaker: "user", text: value, actions: [] }]);
    setSending(true);

    try {
      const result = await callChat({ data: { message: value, session_id: activeSession } });
      setMessages((current) => [...current, { speaker: "bot", text: result.reply, actions: result.action_buttons }]);
      if (result.quick_chips.length > 0) setQuestions(result.quick_chips.map((chip) => chip.query));
    } catch {
      setMessages((current) => [
        ...current,
        { speaker: "bot", text: "I couldn't reach the kitchen assistant just now. Please try again.", actions: [] },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {open && (
        <section className="flex h-[min(34rem,calc(100dvh-7rem))] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-md border border-border bg-background shadow-2xl" aria-label="TiffinBot chat">
          <header className="flex items-center justify-between bg-forest px-4 py-3 text-forest-foreground">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-sm bg-forest-foreground/10"><Soup className="h-5 w-5" /></span>
              <div>
                <h2 className="font-semibold">TiffinBot</h2>
                <p className="text-xs text-forest-foreground/75">TiffinHub kitchen assistant</p>
              </div>
            </div>
            <Button variant="ghost" size="icon" aria-label="Close TiffinBot" onClick={() => setOpen(false)} className="text-forest-foreground hover:bg-forest-foreground/10 hover:text-forest-foreground">
              <X />
            </Button>
          </header>

          <div ref={scrollRef} className="custom-scroll flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {messages.map((message, index) => (
              <div key={`${message.speaker}-${index}`} className={`flex ${message.speaker === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[88%] rounded-md px-3 py-2.5 text-sm leading-6 ${message.speaker === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
                  <p className="whitespace-pre-wrap">{message.text}</p>
                  {message.actions.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-border/70 pt-2">
                      {message.actions.map((action) => (
                        <Button key={`${action.to}-${action.label}`} size="sm" variant="outline" asChild>
                          <Link to={action.to}>{action.label}</Link>
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {sending && <p className="text-xs text-muted-foreground">TiffinBot is thinking…</p>}
          </div>

          <div className="border-t border-border bg-background p-3">
            <div className="custom-scroll mb-3 flex gap-2 overflow-x-auto pb-1">
              {questions.map((question) => (
                <Button key={question} size="sm" variant="outline" className="shrink-0" onClick={() => void sendMessage(undefined, question)}>
                  {question}
                </Button>
              ))}
            </div>
            <form onSubmit={(event) => void sendMessage(event)} className="flex items-center gap-2">
              <Input value={text} onChange={(event) => setText(event.target.value)} maxLength={500} placeholder="Ask about a meal…" aria-label="Message TiffinBot" />
              <Button type="submit" size="icon" aria-label="Send message" disabled={sending || !text.trim()}>
                <Send />
              </Button>
            </form>
          </div>
        </section>
      )}
      <Button onClick={() => setOpen((value) => !value)} className="shadow-lg" aria-expanded={open} aria-label={open ? "Close TiffinBot" : "Open TiffinBot"}>
        {open ? <X /> : <MessageCircle />}
        <span className="hidden sm:inline">TiffinBot</span>
      </Button>
    </div>
  );
}