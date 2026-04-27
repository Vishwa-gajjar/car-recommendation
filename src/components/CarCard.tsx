"use client";

import type { Car, ShortlistEntry } from "@/lib/types";

interface Props {
  rank: number;
  entry: ShortlistEntry;
  car: Car | undefined;
}

function NcapBadge({ rating }: { rating: number }) {
  if (rating === 0) {
    return (
      <span className="inline-flex items-center rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
        NCAP not tested
      </span>
    );
  }
  const colour =
    rating >= 4
      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
      : rating >= 3
        ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
        : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300";
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${colour}`}>
      NCAP {"★".repeat(rating)}
      <span className="opacity-30">{"★".repeat(5 - rating)}</span>
    </span>
  );
}

export default function CarCard({ rank, entry, car }: Props) {
  if (!car) {
    return (
      <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
        Car id <code>{entry.car_id}</code> not found in dataset.
      </div>
    );
  }

  return (
    <article className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-sm">
      <header className="flex items-start justify-between gap-3 mb-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            #{rank} pick
          </div>
          <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            {car.make} {car.model}
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{car.variant}</p>
        </div>
        <div className="text-right shrink-0">
          <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">₹{car.price_lakh}L</div>
          <div className="text-xs text-zinc-500 dark:text-zinc-500">ex-showroom</div>
        </div>
      </header>

      <div className="flex flex-wrap gap-1.5 mb-3">
        <NcapBadge rating={car.ncap_rating} />
        <Chip>{car.fuel_type}</Chip>
        <Chip>{car.transmission}</Chip>
        <Chip>{car.seats} seats</Chip>
        {car.fuel_type !== "Electric" && <Chip>{car.mileage_kmpl} kmpl</Chip>}
        <Chip>{car.body_type}</Chip>
      </div>

      <div className="rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900 p-3 mb-3">
        <div className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-1">Why it fits you</div>
        <p className="text-sm text-zinc-800 dark:text-zinc-200">{entry.reason}</p>
      </div>

      <details className="group text-sm">
        <summary className="cursor-pointer text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 select-none">
          More details
        </summary>
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <DetailList title="Pros" items={car.pros} tone="positive" />
          <DetailList title="Cons" items={car.cons} tone="negative" />
          <DetailList title="Key features" items={car.key_features} />
          <DetailList title="Ideal for" items={car.ideal_for} />
        </div>
      </details>
    </article>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-xs text-zinc-700 dark:text-zinc-300">
      {children}
    </span>
  );
}

function DetailList({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone?: "positive" | "negative";
}) {
  const colour =
    tone === "positive"
      ? "text-emerald-700 dark:text-emerald-400"
      : tone === "negative"
        ? "text-red-700 dark:text-red-400"
        : "text-zinc-700 dark:text-zinc-300";
  return (
    <div>
      <div className={`font-semibold mb-1 ${colour}`}>{title}</div>
      <ul className="list-disc list-inside space-y-0.5 text-zinc-600 dark:text-zinc-400">
        {items.map((it, i) => (
          <li key={i}>{it}</li>
        ))}
      </ul>
    </div>
  );
}