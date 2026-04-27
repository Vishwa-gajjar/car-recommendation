"use client";

import { useEffect, useState } from "react";
import ChatPanel from "@/components/ChatPanel";
import CarCard from "@/components/CarCard";
import { getCarById } from "@/lib/cars";
import type { ChatMessage, RecommendApiResponse, ShortlistEntry } from "@/lib/types";

const STORAGE_KEY = "cardekho-shortlist-v1";

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    role: "assistant",
    content:
      "Hi! I'm here to help you build a confident car shortlist. Tell me about your needs — budget, who'll use the car, what kind of driving you do, and what matters most to you (mileage, safety, comfort, performance, off-road, etc.).",
  },
];

const EXAMPLE_PROMPTS = [
  "Family of 4, ₹15 lakh budget, mostly city driving, safety is top priority.",
  "Looking for a fun-to-drive sedan under ₹20L for highway commutes.",
  "Need a 7-seater SUV under ₹25L with great mileage for long road trips.",
  "First car for a college grad, budget ₹8L, fuel economy matters most.",
];

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [shortlist, setShortlist] = useState<ShortlistEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // One-time hydration from localStorage. setState in an effect is intentional here:
    // localStorage isn't available during SSR, so a useState initializer can't read it
    // without causing a hydration mismatch.
    /* eslint-disable react-hooks/set-state-in-effect */
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { messages?: ChatMessage[]; shortlist?: ShortlistEntry[] };
        if (parsed.messages && parsed.messages.length > 0) setMessages(parsed.messages);
        if (parsed.shortlist) setShortlist(parsed.shortlist);
      }
    } catch {
      /* ignore corrupt storage */
    } finally {
      setHydrated(true);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ messages, shortlist }));
    } catch {
      /* ignore quota errors */
    }
  }, [messages, shortlist, hydrated]);

  async function handleSend(text: string) {
    setError(null);
    const next: ChatMessage[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setIsLoading(true);
    try {
      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      if (!res.ok) {
        const detail = await res.json().catch(() => ({}));
        throw new Error(detail.error ?? `Server returned ${res.status}`);
      }
      const data = (await res.json()) as RecommendApiResponse;
      setMessages([...next, { role: "assistant", content: data.assistant_reply }]);
      setShortlist(data.shortlist);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setIsLoading(false);
    }
  }

  function handleReset() {
    setMessages(INITIAL_MESSAGES);
    setShortlist([]);
    setError(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }

  const showExamples = messages.length === 1 && shortlist.length === 0 && !isLoading;

  return (
    <div className="flex-1 flex flex-col h-screen min-h-0">
      <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 sm:px-6 py-3 flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            CarDekho - Let&rsquo;s Pick Your Perfect Car
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            From &ldquo;I don&rsquo;t know what to buy&rdquo; to &ldquo;I&rsquo;m confident about my shortlist&rdquo;.
          </p>
        </div>
        <button
          onClick={handleReset}
          className="text-xs rounded-full border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        >
          Start over
        </button>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-2 min-h-0 divide-y lg:divide-y-0 lg:divide-x divide-zinc-200 dark:divide-zinc-800">
        <section className="flex flex-col h-[60vh] lg:h-auto min-h-0 bg-white dark:bg-zinc-950">
          <ChatPanel messages={messages} isLoading={isLoading} error={error} onSend={handleSend} />
          {showExamples && (
            <div className="border-t border-zinc-200 dark:border-zinc-800 p-3 space-y-2">
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Or try one of these:
              </div>
              <div className="flex flex-wrap gap-2">
                {EXAMPLE_PROMPTS.map((p) => (
                  <button
                    key={p}
                    onClick={() => handleSend(p)}
                    className="text-xs rounded-full border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 text-left text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="overflow-y-auto bg-zinc-50 dark:bg-zinc-900/40 px-4 sm:px-6 py-5">
          {shortlist.length === 0 ? (
            <div className="h-full flex items-center justify-center text-center text-zinc-500 dark:text-zinc-400 text-sm">
              <div className="max-w-xs">
                Your shortlist will appear here once you describe what you&rsquo;re looking for.
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-sm text-zinc-600 dark:text-zinc-400">
                <span className="font-semibold text-zinc-900 dark:text-zinc-50">
                  {shortlist.length} {shortlist.length === 1 ? "car" : "cars"}
                </span>{" "}
                shortlisted from the dataset.
              </div>
              {shortlist.map((entry, i) => (
                <CarCard key={entry.car_id} rank={i + 1} entry={entry} car={getCarById(entry.car_id)} />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}