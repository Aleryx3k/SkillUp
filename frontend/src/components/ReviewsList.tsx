import { useEffect, useState } from "react";
import { api } from "../api";
import Stars from "./Stars";

export type PublicReview = { id: string; rating: number; text: string; author: string; course: { id: string; title: string } | null; createdAt: string };

export function ReviewCard({ r }: { r: PublicReview }) {
  return (
    <figure className="card h-full p-5">
      <Stars value={r.rating} />
      <blockquote className="mt-3 text-slate-700">{r.text}</blockquote>
      <figcaption className="mt-3 text-sm text-slate-500">
        <span className="font-semibold text-slate-900">{r.author}</span>
        {r.course && <span> · {r.course.title}</span>}
      </figcaption>
    </figure>
  );
}

/** Одобренные отзывы на главной (ТЗ FR-30). Нет отзывов — блока нет: пустую витрину не показываем. */
export default function ReviewsList({ limit = 6 }: { limit?: number }) {
  const [items, setItems] = useState<PublicReview[]>([]);
  useEffect(() => {
    api<PublicReview[]>(`/public/reviews?limit=${limit}`).then(setItems).catch(() => {});
  }, [limit]);
  if (items.length === 0) return null;
  return (
    <section id="reviews" className="mx-auto max-w-[1160px] scroll-mt-20 px-5 py-16 md:py-20">
      <h2 className="font-display text-[clamp(1.6rem,3.4vw,2.3rem)] font-bold leading-tight">Отзывы студентов</h2>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((r) => (
          <ReviewCard key={r.id} r={r} />
        ))}
      </div>
    </section>
  );
}
