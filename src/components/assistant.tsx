"use client";

import { useRef, useState, useTransition } from "react";
import { Bot, Loader2, Send, ShieldCheck, User } from "lucide-react";
import { askAssistant, type AssistantResult } from "@/app/actions/assistant";
import { cn } from "@/lib/utils";

type Message = { id: number; role: "user" | "assistant"; text: string; meta?: AssistantResult };

const QUICK = {
  en: ["Flood safety tips", "How do I report an emergency?", "Find a shelter", "What is my incident status?", "Emergency helpline numbers"],
  ta: ["வெள்ள பாதுகாப்பு குறிப்புகள்", "அவசர அறிக்கை எப்படி செய்வது?", "தங்குமிடம் எங்கே?", "என் சம்பவ நிலை என்ன?", "அவசர உதவி எண்கள்"],
};

export function AssistantChat() {
  const [language, setLanguage] = useState<"en" | "ta">("en");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: "assistant",
      text: "Vanakkam! I am the DISASTERSHIELD safety assistant. Ask me about flood, cyclone, landslide or earthquake safety, how to report an emergency, shelters, or your own incident status. I answer from a curated safety library and your authorised records — I cannot issue official warnings.",
      meta: { answer: "", sources: ["DISASTERSHIELD curated safety library"], confidence: "guardrail", followUps: QUICK.en.slice(0, 3) },
    },
  ]);
  const [input, setInput] = useState("");
  const [pending, startTransition] = useTransition();
  const listRef = useRef<HTMLDivElement | null>(null);

  const send = (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || pending) return;
    setInput("");
    setMessages((current) => [...current, { id: Date.now(), role: "user", text: trimmed }]);
    startTransition(async () => {
      const result = await askAssistant(trimmed, language);
      setMessages((current) => [...current, { id: Date.now() + 1, role: "assistant", text: result.answer, meta: result }]);
      setTimeout(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }), 60);
    });
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
      <div className="card flex min-h-[520px] flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal/10 text-teal">
              <Bot className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-navy">DISASTERSHIELD safety assistant</p>
              <p className="text-[0.65rem] text-slateblue/55">Curated safety knowledge · English & Tamil</p>
            </div>
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-line p-0.5">
            {(["en", "ta"] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={cn("rounded-md px-2.5 py-1 text-[0.68rem] font-semibold transition", language === lang ? "bg-navy text-white" : "text-slateblue/70 hover:bg-canvas")}
              >
                {lang === "en" ? "English" : "தமிழ்"}
              </button>
            ))}
          </div>
        </div>

        <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
          {messages.map((message) => (
            <div key={message.id} className={cn("flex gap-2.5", message.role === "user" ? "justify-end" : "justify-start")}>
              {message.role === "assistant" ? (
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-teal/10 text-teal">
                  <Bot className="h-3.5 w-3.5" />
                </span>
              ) : null}
              <div className={cn("max-w-[85%] rounded-xl px-3 py-2 text-[0.78rem] leading-relaxed", message.role === "user" ? "bg-navy text-white" : "border border-line bg-white text-slateblue")}>
                <p>{message.text}</p>
                {message.role === "assistant" && message.meta?.sources?.length ? (
                  <p className="mt-2 border-t border-line pt-1.5 text-[0.6rem] text-slateblue/50">
                    Sources: {message.meta.sources.join(" · ")} · {message.meta.confidence === "application-data" ? "authorised records" : message.meta.confidence === "guardrail" ? "guardrail" : "curated library"}
                  </p>
                ) : null}
              </div>
              {message.role === "user" ? (
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-navy text-white">
                  <User className="h-3.5 w-3.5" />
                </span>
              ) : null}
            </div>
          ))}
          {pending ? (
            <div className="flex items-center gap-2 text-[0.72rem] font-medium text-slateblue/60">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-teal" /> Searching curated safety guidance…
            </div>
          ) : null}
        </div>

        <form
          className="border-t border-line p-3"
          onSubmit={(event) => {
            event.preventDefault();
            send(input);
          }}
        >
          <div className="flex items-center gap-2">
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={language === "ta" ? "பேரிடர் பாதுகாப்பு பற்றிக் கேளுங்கள்…" : "Ask about flood safety, reporting, shelters, your status…"}
              className="field !py-2 !text-xs"
              aria-label="Assistant question"
            />
            <button type="submit" disabled={pending || !input.trim()} className="btn btn-teal !px-3 !py-2" aria-label="Send question">
              {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK[language].map((prompt) => (
              <button key={prompt} type="button" onClick={() => send(prompt)} className="rounded-full border border-line bg-canvas px-2 py-0.5 text-[0.65rem] font-medium text-slateblue/75 transition hover:border-teal/40 hover:text-navy">
                {prompt}
              </button>
            ))}
          </div>
        </form>
      </div>

      <div className="space-y-4">
        <div className="card p-4">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
            <ShieldCheck className="h-4 w-4 text-teal" /> Guardrails
          </p>
          <ul className="mt-2 space-y-1.5 text-[0.74rem] leading-relaxed text-slateblue/75">
            <li>• Answers come from a curated safety library and records you are authorised to see.</li>
            <li>• The assistant cannot issue official warnings, dispatch rescue teams or confirm live shelter availability.</li>
            <li>• It never invents alerts. If a question is outside its knowledge it says so.</li>
            <li>• For a life-threatening emergency call 112 or 1078.</li>
          </ul>
        </div>
        <div className="card p-4">
          <p className="text-sm font-semibold text-navy">Language support</p>
          <p className="mt-1.5 text-[0.74rem] leading-relaxed text-slateblue/70">
            Switch between English and Tamil at any time. Each curated entry is authored in both languages so guidance stays consistent — no machine translation is applied at runtime.
          </p>
        </div>
        <div className="card p-4">
          <p className="text-sm font-semibold text-navy">Records the assistant can reference</p>
          <p className="mt-1.5 text-[0.74rem] leading-relaxed text-slateblue/70">
            Your open incident count and the number of shelters currently marked OPEN. It cannot read other citizens&apos; reports or internal authority notes.
          </p>
        </div>
      </div>
    </div>
  );
}
