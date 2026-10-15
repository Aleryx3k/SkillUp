import type { NextFunction, Response } from "express";
import type { AuthRequest } from "./auth";

/**
 * Обёртка async-обработчика для Express 4: отклонённый промис уходит в общий
 * обработчик ошибок (JSON 500), а не оставляет запрос висеть без ответа.
 */
export const safe =
  (handler: (req: AuthRequest, res: Response) => Promise<unknown>) =>
  (req: AuthRequest, res: Response, next: NextFunction) => {
    handler(req, res).catch(next);
  };
