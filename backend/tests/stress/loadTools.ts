import WebSocket from "ws";

export type Msg = Record<string, any>;

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// --- Метрики задержек ---

export interface LatencyStats {
  count: number;
  min: number;
  p50: number;
  p95: number;
  p99: number;
  max: number;
  avg: number;
}

const round = (n: number) => Math.round(n * 10) / 10;

/** Сводная статистика по массиву задержек (мс). */
export function stats(values: number[]): LatencyStats {
  if (!values.length) return { count: 0, min: 0, p50: 0, p95: 0, p99: 0, max: 0, avg: 0 };
  const sorted = [...values].sort((a, b) => a - b);
  const at = (p: number) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))];
  const sum = sorted.reduce((a, b) => a + b, 0);
  return {
    count: sorted.length,
    min: round(sorted[0]),
    p50: round(at(50)),
    p95: round(at(95)),
    p99: round(at(99)),
    max: round(sorted[sorted.length - 1]),
    avg: round(sum / sorted.length),
  };
}

export const fmtStats = (s: LatencyStats): string =>
  `n=${s.count} p50=${s.p50}ms p95=${s.p95}ms p99=${s.p99}ms max=${s.max}ms`;

/** Текущий RSS процесса в МБ (для отчёта об утечках/росте памяти). */
export const rssMb = (): number => Math.round(process.memoryUsage().rss / 1048576);

// --- WS-клиент под нагрузкой ---

/**
 * Управляемый WS-клиент стресс-теста: считает события по типам,
 * запоминает полученные чаты (text → время получения) и держит
 * последний roster/presence для проверок присутствия.
 */
export class StressClient {
  readonly counts = { roster: 0, presence: 0, chat: 0, error: 0, other: 0 };
  /** Уникальные тексты чата → момент получения (для замера фанаута). */
  readonly chats = new Map<string, number>();
  readonly errorTexts: string[] = [];
  lastRoster: Msg | null = null;
  lastPresence: Msg | null = null;
  /** Когда был отправлен join — для замера join-латентности. */
  joinSentAt: number | null = null;
  /** Сколько ждали roster после join (мс), null — ещё не пришёл. */
  rosterMs: number | null = null;
  readonly ws: WebSocket;

  constructor(url: string, readonly label: string) {
    this.ws = new WebSocket(url);
    this.ws.on("message", (data) => this.onMessage(data));
    // Ошибки сокета не должны ронять процесс: закрытие фиксируется событием close.
    this.ws.on("error", () => undefined);
  }

  open(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.ws.readyState === WebSocket.OPEN) return resolve();
      this.ws.once("open", () => resolve());
      this.ws.once("error", reject);
    });
  }

  send(payload: Record<string, unknown>): void {
    this.ws.send(JSON.stringify(payload));
  }

  join(room: string, opts: { token?: string; name?: string } = {}): void {
    this.joinSentAt = Date.now();
    this.send({ type: "join", room, ...opts });
  }

  chat(room: string, text: string): void {
    this.send({ type: "message", room, text });
  }

  close(): void {
    try {
      this.ws.close();
    } catch {
      /* уже закрыт */
    }
  }

  private onMessage(data: unknown): void {
    let m: Msg;
    try {
      m = JSON.parse(String(data));
    } catch {
      return;
    }
    switch (String(m.type || "")) {
      case "roster":
        this.counts.roster++;
        this.lastRoster = m;
        if (this.joinSentAt !== null && this.rosterMs === null) this.rosterMs = Date.now() - this.joinSentAt;
        break;
      case "presence":
        this.counts.presence++;
        this.lastPresence = m;
        break;
      case "chat":
        this.counts.chat++;
        this.chats.set(String(m.text), Date.now());
        break;
      case "error":
        this.counts.error++;
        this.errorTexts.push(String(m.text || ""));
        break;
      default:
        this.counts.other++;
    }
  }
}

// --- Волны клиентов и ожидания ---

/** Подключает n клиентов волнами по waveSize (параллельный handshake внутри волны). */
export async function connectWave(url: string, n: number, waveSize = 50): Promise<StressClient[]> {
  const clients: StressClient[] = [];
  for (let i = 0; i < n; i += waveSize) {
    const batch: StressClient[] = [];
    for (let j = i; j < Math.min(n, i + waveSize); j++) {
      batch.push(new StressClient(url, `c${j}`));
    }
    await Promise.all(batch.map((c) => c.open()));
    clients.push(...batch);
  }
  return clients;
}

/**
 * Отправляет join всем клиентам разом и ждёт, пока у каждого придёт roster
 * (точка, в которой сервер подтвердил участие).
 */
export async function joinAll(
  clients: StressClient[],
  room: string,
  opts: (i: number) => { token?: string; name?: string },
  timeoutMs = 90_000
): Promise<void> {
  clients.forEach((c, i) => c.join(room, opts(i)));
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const pending = clients.filter((c) => c.rosterMs === null);
    if (!pending.length) return;
    if (Date.now() > deadline) {
      const sample = pending.slice(0, 5).map((c) => c.label).join(", ");
      throw new Error(`joinAll: не дождались roster ${pending.length}/${clients.length} (например: ${sample})`);
    }
    await sleep(50);
  }
}

/** Ожидание условия по каждому клиенту (поллинг). */
export async function waitAll(
  clients: StressClient[],
  done: (c: StressClient) => boolean,
  label: string,
  timeoutMs = 60_000
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const pending = clients.filter((c) => !done(c));
    if (!pending.length) return;
    if (Date.now() > deadline) {
      throw new Error(`${label}: не дождались ${pending.length}/${clients.length} клиентов`);
    }
    await sleep(50);
  }
}

// --- HTTP-нагрузка ---

/** Задача одного HTTP-запроса: возвращает статус ответа (или -1 при сетевой ошибке). */
export interface LoadTask {
  name: string;
  run: () => Promise<number>;
}

export interface LoadResult {
  total: number;
  ok: number;
  failed: number;
  elapsedMs: number;
  rps: number;
  all: LatencyStats;
  byName: Map<string, { count: number; failed: number; statuses: Map<number, number>; latency: LatencyStats }>;
}

/** Прогоняет задачи по кругу до total запросов с ограниченной конкурентностью. */
export async function httpLoad(tasks: LoadTask[], total: number, concurrency: number): Promise<LoadResult> {
  const started = Date.now();
  const latAll: number[] = [];
  const per = new Map<string, { lat: number[]; failed: number; statuses: Map<number, number> }>();
  for (const t of tasks) per.set(t.name, { lat: [], failed: 0, statuses: new Map() });

  let issued = 0;
  let failed = 0;

  const worker = async (): Promise<void> => {
    for (;;) {
      const idx = issued++;
      if (idx >= total) return;
      const task = tasks[idx % tasks.length];
      const box = per.get(task.name)!;
      const t0 = Date.now();
      let status = 0;
      try {
        status = await task.run();
      } catch {
        status = -1;
      }
      const dt = Date.now() - t0;
      latAll.push(dt);
      box.lat.push(dt);
      box.statuses.set(status, (box.statuses.get(status) || 0) + 1);
      if (status < 200 || status >= 300) {
        failed++;
        box.failed++;
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, total) }, () => worker()));

  const elapsedMs = Math.max(1, Date.now() - started);
  return {
    total: latAll.length,
    ok: latAll.length - failed,
    failed,
    elapsedMs,
    rps: Math.round((latAll.length / elapsedMs) * 1000),
    all: stats(latAll),
    byName: new Map([...per].map(([k, v]) => [k, { count: v.lat.length, failed: v.failed, statuses: v.statuses, latency: stats(v.lat) }])),
  };
}

/** Печать отчёта по HTTP-нагрузке в консоль. */
export function printHttpReport(title: string, r: LoadResult): void {
  console.log(`\n=== ${title} ===`);
  console.log(
    `всего=${r.total} ok=${r.ok} ошибок=${r.failed} · ${r.elapsedMs}ms · ${r.rps} RPS · задержка: ${fmtStats(r.all)}`
  );
  for (const [name, box] of r.byName) {
    const statuses = [...box.statuses].map(([s, n]) => `${s}×${n}`).join(" ");
    console.log(
      `  ${name.padEnd(36)} n=${String(box.count).padStart(4)} p50=${String(box.latency.p50).padStart(6)}ms ` +
        `p95=${String(box.latency.p95).padStart(6)}ms max=${String(box.latency.max).padStart(6)}ms [${statuses}]` +
        (box.failed ? ` FAILED=${box.failed}` : "")
    );
  }
}

/** Минимальный HTTP-клиент на fetch: возвращает статус, тело читается до конца. */
export function http(baseUrl: string) {
  const get = async (path: string, token?: string): Promise<number> => {
    const res = await fetch(baseUrl + path, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    await res.arrayBuffer();
    return res.status;
  };
  const post = async (path: string, body: unknown, token?: string): Promise<number> => {
    const res = await fetch(baseUrl + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body ?? {}),
    });
    await res.arrayBuffer();
    return res.status;
  };
  /** POST без тела и токена — например, логин. */
  const postJson = async (path: string, body: unknown): Promise<number> => {
    const res = await fetch(baseUrl + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    await res.arrayBuffer();
    return res.status;
  };
  return { get, post, postJson };
}


