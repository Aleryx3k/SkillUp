import { Star } from "lucide-react";

/** Оценка звёздами; для скринридера — текст «4 из 5». */
export default function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-amber-500" role="img" aria-label={`${value} из 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} aria-hidden="true" fill={i <= Math.round(value) ? "currentColor" : "none"} />
      ))}
    </span>
  );
}
