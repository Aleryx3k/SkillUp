/**
 * Фон приложения: две мягкие однотонные индиго-вспышки с медленной анимацией.
 * Без разноцветных пятен, сетки и прожектора — чистый «SaaS-минимализм».
 * Ничего не перехватывает клики. Ставится в корне (Layout) и на экране входа.
 */
export default function Aurora() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="aurora-blob left-[-12%] top-[-16%] h-[560px] w-[560px] bg-aurora-a animate-aurora-a opacity-60" />
      <div className="aurora-blob right-[-14%] top-[10%] h-[520px] w-[520px] bg-aurora-a animate-aurora-b opacity-40" />
    </div>
  );
}