import { prisma } from "../prisma";

/** Запись журнала безопасности. Вызывается из маршрутов, меняющих состояние или права. */
export class Audit {
  public static async log(userId: string | null, actor: string, action: string): Promise<void> {
    try {
      await prisma.auditLog.create({ data: { userId, actor, action } });
    } catch (e) {
      // Журнал не должен ронять основной сценарий: логируем и продолжаем.
      console.error("[audit] write failed:", e instanceof Error ? e.message : e);
    }
  }

  /** Последние события журнала (сначала новые). */
  public static async recent(limit = 30) {
    const rows = await prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: Math.min(Math.max(limit, 1), 100),
    });
    return rows.map((r) => ({
      id: r.id,
      actor: r.actor,
      userId: r.userId,
      action: r.action,
      at: r.createdAt.toISOString(),
      time: new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(r.createdAt),
    }));
  }
}
