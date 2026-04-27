# CarDekho — Let's Pick Your Perfect Car

An AI advisor that helps a confused car buyer go from *"I don't know what to buy"* to *"I'm confident about my shortlist."* Built as the take-home for the **CarDekho Software Engineer — AI-Native** role.

## Live at

**https://car-recommendation-seven.vercel.app**

Open it, type something like *"family of 4, 15 lakh budget, mostly city driving, safety is top priority"* — or click one of the example prompts — and get a ranked shortlist of 3-5 cars with one-sentence reasoning per car, grounded in real specs, NCAP ratings, and use-case tags.

## Local setup

```bash
git clone https://github.com/Vishwa-gajjar/car-recommendation.git
cd car-recommendation
npm install
cp .env.local.example .env.local
# paste your Gemini API key after GEMINI_API_KEY=
# (free tier works fine — get one at https://aistudio.google.com/apikey)
npm run dev
# open http://localhost:3000
```

Requires Node 18.18+ (tested on 22.17).

---

## The 4 questions

### 1. What did you build and why? What did you deliberately cut?

**Built:** A **chat-driven shortlist builder**. The buyer describes their needs in natural language; 
- The app extracts structured constraints
- Filters a curated 40-car dataset on hard criteria (budget, seats, fuel, transmission, segment)
- Then asks a second LLM call to rank the top 3-5 candidates with one-sentence reasoning per car that cites specific fields (price in lakhs, NCAP rating, mileage, ideal-for tags). 
- The buyer can refine the request and the shortlist updates.

**Why this and not a faceted-filter UI:** The brief's arc is *"confused → confident shortlist."* A confused buyer doesn't yet know which filter knobs matter. They know their *situation* — *"family of 4, mostly city, safety matters."* An AI-native chat lets them express that situation in their own words and gets back a curated, *explained* result, which is the actual mental shift from confusion to confidence. A traditional filter UI would have been more "complete" but would have rebuilt the conventional UX the brief was implicitly trying to replace.

**Deliberately cut:**

| Cut | Why |
|---|---|
| Real database (SQLite/Postgres) | 40 rows, read-only, single-table, no joins. In-memory `Array.filter()` is the correct abstraction; DB plumbing would be ceremony. The filter is a pure function — swapping in SQLite later is one file change. |
| Vector search / embeddings | Filter-then-rank handles MVP queries. Vector is the v2 evolution for fuzzy intent like *"premium and fun to drive"* — documented in the next-4-hours section. |
| Faceted filter UI | Would dilute the AI-native positioning. Saying one thing ("chat your way") and doing another ("...also use these filters") is the opposite of opinionated. |
| User accounts / auth | `localStorage` handles single-user persistence. Auth would be 2+ hours for zero rubric value. |
| Dealer contact / test-drive booking | Out of brief. |
| Admin UI for dataset entry | Out of brief; internal tool. |
| Tests beyond types | Rubric explicitly says *"only if fast, not ceremonial."* Type-checking + Zod runtime validation at the API boundary are the high-leverage guards. |

### 2. What's your tech stack and why did you pick it?

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js 16** (App Router) + TypeScript | Full-stack in one deployable; Vercel one-click deploy; types catch shape mismatches between LLM JSON output and the UI. |
| Styling | **Tailwind v4** | Decent-looking UI in zero design time. v4's CSS-first config means no separate `tailwind.config.ts` to maintain. |
| LLM SDK | **`@google/genai`** |I have a Gemini API key. Mature SDK; structured-output via `responseSchema` + `responseMimeType: "application/json"` (Gemini's equivalent of tool-use). |
| Models | **`gemini-2.5-flash`** for *both* extraction and ranking | Fast, cheap, supports structured output natively. Pro is overkill for ranking 20-40 candidates. If reasoning prose feels weak in real testing, the ranker call is a one-line swap to Pro. |
| Validation | **Zod** | Parses-and-validates LLM JSON output at the API boundary. Defends against schema drift — if Gemini ever returns slightly off JSON, the API fails loud with a 500 instead of crashing the UI with a runtime type error. |
| Data | **In-memory `cars.json`** loaded at module init | 40 rows, read-only — `Array.filter()` is correct. The filter is a pure function so swapping to SQLite/Postgres later doesn't change the API contract. |
| Persistence | **`localStorage`** | Survives refresh. No DB or auth needed for a single-user demo. |
| Deploy | **Vercel** Hobby tier | Free, GitHub auto-deploy on push, env var management for `GEMINI_API_KEY`, live URL in <90s. |

**Architecture: filter-then-rank**

```
chat
    │
    ▼
┌─────────────────────────────────┐
│ LLM call #1 (gemini-2.5-flash)  │  Extract structured constraints
│ Constraint extractor            │  via responseSchema:
│                                 │  { budget, seats, fuel, transmission,
└─────────────────────────────────┘    segment, soft_intent }
    │
    ▼
┌─────────────────────────────────┐
│ Pure JS filter                  │  Hard constraints only
│ filterCars(constraints)         │  40 rows → ~10-30 candidates
└─────────────────────────────────┘
    │
    ▼
┌─────────────────────────────────┐
│ LLM call #2 (gemini-2.5-flash)  │  Rank top 3-5 + write reasoning
│ Recommender                     │  per car citing real fields.
│ temperature 0.3                 │  Plus a short conversational reply.
└─────────────────────────────────┘
    │
    ▼
JSON response → React renders cards
```

**Why this design:** the LLM does what LLMs are good at (intent extraction, explanation), the database does what databases are good at (precise hard-constraint matching). Hard constraints like *budget* are enforced by code, not trusted to the model — Gemini can hallucinate a price but it can't hallucinate the filtered candidate set. Total prompt cost stays flat as the dataset grows because the recommender only ever sees the post-filter subset, not the full DB.

### 3. What did you delegate to AI tools vs. do manually? Where did the tools help most? Where did they get in the way?

I used **Claude Code** for this build.

**Delegated to AI:**

- Project scaffolding (`create-next-app`, dependency installs, file layout)
- Tailwind utility classes for the chat bubbles, card layout, NCAP badge colour-coding
- First-pass React component boilerplate (forms, scroll-to-bottom effects, message list)
- Drafting the system prompts for both the extractor and the ranker
- Generating the seed dataset (40 cars × 18 fields each — covers all major Indian-market segments from ₹5L to ₹33L with realistic specs and publicly-reported NCAP ratings)
- The Gemini SDK wrapper (after I had it explore the SDK's type definitions in `node_modules` to ground itself)
- Empty-candidates UX logic (the dynamic relax-constraints message that mentions the user's actual constraints by name)
- The two-Zod-schema validation at the API boundary

**Did manually (the decisions that mattered most):**

- **The architecture itself.** The first AI proposal was *"stuff all 40 cars into every prompt."* I rejected that, asked "what about real-world scale?", and we redesigned to **filter-then-rank** before writing any code. This is documented in the dataset notes I kept locally; it was the single most important decision in the build.
- **Dataset schema.** Specifically choosing `pros`, `cons`, and `ideal_for` as fields — these are LLM-friendly soft tags that give the ranker text to ground its reasoning in. Generic schemas like the Kaggle CarDekho dump don't have these and would have made the recommender's reasoning much weaker.
- **Scoping cuts.** Saying NO to filters, DB, vector search, auth, admin UI, images — explicit in this README. The AI repeatedly suggested "we could also add X" and I pushed back each time because the rubric weights *smart scoping* at 35%.
- **Commit hygiene** — keeping `DATASET_NOTES.md`, `CLAUDE.md`, `AGENTS.md` (auto-generated by the scaffold) out of the public repo via `.gitignore`.

**Where AI helped most:**

- **SDK exploration.** The AI read Gemini's `.d.ts` files in `node_modules` to confirm the exact `responseSchema` shape (which is OpenAPI-3-style with a custom `Type` enum, not vanilla JSON Schema) before writing any code. That's something I'd have spent 20+ minutes hunting through docs for.
- **Tailwind ergonomics.** Iterating on UI without consulting class refs.
- **Boilerplate React patterns.** The `useEffect`/`useRef` scroll-to-bottom, the localStorage hydrate-then-persist pattern, controlled form handling — all standard but tedious to type out.
- **Catching the hidden Next.js 16 surprise.** The scaffold installed Next.js 16 (not 15 as planned — released after my mental model was last updated). The AI noticed `AGENTS.md`'s breaking-changes warning and read the route-handler doc before writing the API route, which prevented a quiet API-shape mismatch.

**Where AI got in the way:**

- **Wanted to over-engineer.** First architecture proposal involved a real DB and a vector search layer. Required explicit pushback that 40 rows + 2-3 hour budget = in-memory is correct.
- **Suggested filters as an "obvious feature."** Would have undermined the AI-native positioning. Said no, listed them in the next-4-hours section instead.
- **Generated a default Next.js README, `CLAUDE.md`, and `AGENTS.md`** as scaffold artifacts. Had to explicitly remove from the initial commit.

The honest summary: the AI was a fast junior pair-programmer. Useful for boilerplate, dangerous when left to make architecture decisions unsupervised, and most useful when given a tight constraint and asked to execute within it. The rubric calls out *"how do you recover when the tool gives you garbage?"* — the answer is: by having a strong prior on what the right answer looks like and pushing back when the tool's first instinct is wrong.

### 4. If you had another 4 hours, what would you add?

In priority order:

1. **Car images + thumbnails on each card.** Visual polish is the single biggest perceived-quality lift for the smallest architecture change. Would source from a public images API or scrape a small set.
2. **Redirect links to CarDekho's actual model pages** ("View full specs on CarDekho →") — closes the loop from the AI shortlist to deeper research, which is the natural next user action.
3. **Vector / embeddings layer** for fuzzy intent. Today the soft intent (*"premium and fun to drive"*) goes straight to the recommender as text. With pre-computed embeddings of `pros + cons + ideal_for + key_features`, I'd vector-rank the post-filter candidates by cosine similarity to the soft intent before passing the top-20 to the ranker. Handles queries the current system can't, like *"a family SUV under 20L that feels premium."*
4. **Faceted filters as a refinement layer** *on top of* the AI shortlist (not replacing it). Explicitly framed as *"AI gets you to 5, filters narrow further if you want to compare specifically."* This is where filters actually belong in the architecture — they were rejected as a *replacement* for chat, not as a complement.
5. **Server-side chat persistence + shareable shortlist URLs.** Today `localStorage` is per-browser. A real buyer wants to send their shortlist to a partner or family member — `/s/<slug>` URLs that resolve to a stored shortlist would unlock that.
6. **Swap `cars.json` for a real DB seeded from the Kaggle CarDekho dump** + a separately scraped NCAP table. The architecture is filter-first so this is largely a data-loader change; the API contract stays identical.
7. **Stream the assistant reply text** (Server-Sent Events). Two sequential LLM calls feel slow at ~14s; streaming the second call's text would make the perceived latency much better even if the cards arrive at the same moment.
8. **A "why NOT this car" panel** for the cars just outside the shortlist. Helps the buyer trust the recommendation by understanding what was rejected.
9. **Tests at the API boundary** — Zod schemas covering both LLM call shapes, plus unit tests for `filterCars()`. Right now the type system + runtime Zod parse catch most issues, but explicit tests would document the contract.
10. **Admin UI for dataset entry.** Internal tool, lowest end-user value, but useful for a real ops team.

---

## Repository structure

```
src/
├── app/
│   ├── api/recommend/route.ts   POST handler: extract → filter → rank
│   ├── layout.tsx                root layout, fonts, metadata
│   ├── page.tsx                  client component, chat + shortlist UI
│   └── globals.css               tailwind v4 + theme tokens
├── components/
│   ├── ChatPanel.tsx             message bubbles + input
│   └── CarCard.tsx               shortlisted car with grounded reasoning
├── data/
│   └── cars.json                 40 curated Indian-market cars
└── lib/
    ├── cars.ts                   ALL_CARS + filterCars() pure fn
    ├── gemini.ts                 SDK wrapper for both LLM calls
    ├── prompts.ts                system prompts + responseSchema definitions
    └── types.ts                  Car, Constraints, Recommendation, ChatMessage
```