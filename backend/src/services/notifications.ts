import { prisma } from "../prisma";

export interface NotificationInput {
  type: string;
  title: string;
  body?: string | null;
  link?: string | null;
}

export class Notifications {
  // Создать уведомление одному пользователю
  public static async send(userId: string, n: NotificationInput): Promise<void> {
    try {
      await prisma.notification.create({
        data: { userId, type: n.type, title: n.title, body: n.body ?? null, link: n.link ?? null },
      });
    } catch (e) {
      console.error("[notifications] send failed", e);
    }
  }

  // Разослать всем записанным на курс (кроме указанного пользователя)
  public static async sendCourse(courseId: string, n: NotificationInput, excludeUserId?: string): Promise<void> {
    try {
      const enrollments = await prisma.enrollment.findMany({
        where: { courseId, ...(excludeUserId ? { userId: { not: excludeUserId } } : {}) },
        select: { userId: true },
      });
      if (!enrollments.length) return;
      await prisma.notification.createMany({
        data: enrollments.map((e) => ({
          userId: e.userId,
          type: n.type,
          title: n.title,
          body: n.body ?? null,
          link: n.link ?? null,
        })),
      });
    } catch (e) {
      console.error("[notifications] sendCourse failed", e);
    }
  }
}