import crypto from "node:crypto";
import { getPool, postgresEnabled } from "./pg";

export type EventType = "view" | "click" | "download" | "search" | "form" | "outbound";

export type TrackInput = {
  type: EventType;
  path?: string;
  label?: string;
  target?: string;
  referrer?: string;
  device?: string;
  country?: string;
  session?: string;
};

export type Metric = { label: string; total: number };

export type DayPoint = { day: string; views: number; visitors: number; downloads: number };

export type Totals = {
  views: number;
  visitors: number;
  clicks: number;
  downloads: number;
  searches: number;
  forms: number;
  outbound: number;
};

export type Overview = {
  days: number;
  totals: Totals;
  daily: DayPoint[];
  pages: Metric[];
  apps: Metric[];
  downloads: Metric[];
  searches: Metric[];
  referrers: Metric[];
  devices: Metric[];
};

export type CommentStatus = "pendente" | "aprovado" | "rejeitado";

export type CommentRecord = {
  id: string;
  path: string;
  pageTitle: string;
  name: string;
  email: string;
  body: string;
  status: CommentStatus;
  createdAt: string;
};

const clip = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const num = (value: unknown) => Number(value ?? 0) || 0;

const emptyTotals: Totals = {
  views: 0,
  visitors: 0,
  clicks: 0,
  downloads: 0,
  searches: 0,
  forms: 0,
  outbound: 0,
};

export async function trackEvent(input: TrackInput) {
  if (!postgresEnabled()) return;
  try {
    await getPool().query(
      `insert into public.events (type, path, label, target, referrer, device, country, session)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        input.type,
        clip(input.path, 300),
        clip(input.label, 200),
        clip(input.target, 400),
        clip(input.referrer, 300),
        clip(input.device, 40),
        clip(input.country, 8),
        clip(input.session, 64),
      ],
    );
  } catch (error) {
    console.error("Falha ao registar evento:", error);
  }
}

const emptyOverview = (days: number): Overview => ({
  days,
  totals: emptyTotals,
  daily: [],
  pages: [],
  apps: [],
  downloads: [],
  searches: [],
  referrers: [],
  devices: [],
});

export async function analyticsOverview(days = 30): Promise<Overview> {
  const window = Math.min(365, Math.max(1, Math.round(days)));
  if (!postgresEnabled()) return emptyOverview(window);

  const pool = getPool();
  const span = `${window} days`;

  const totalsQuery = pool.query<Record<string, unknown>>(
    `select
       count(*) filter (where type = 'view') as views,
       count(distinct session) filter (where type = 'view' and session <> '') as visitors,
       count(*) filter (where type = 'click') as clicks,
       count(*) filter (where type = 'download') as downloads,
       count(*) filter (where type = 'search') as searches,
       count(*) filter (where type = 'form') as forms,
       count(*) filter (where type = 'outbound') as outbound
     from public.events
     where created_at >= now() - $1::interval`,
    [span],
  );

  const dailyQuery = pool.query<Record<string, unknown>>(
    `select to_char(date_trunc('day', created_at), 'YYYY-MM-DD') as day,
            count(*) filter (where type = 'view') as views,
            count(distinct session) filter (where type = 'view' and session <> '') as visitors,
            count(*) filter (where type = 'download') as downloads
     from public.events
     where created_at >= now() - $1::interval
     group by 1
     order by 1`,
    [span],
  );

  const pagesQuery = pool.query<Metric>(
    `select path as label, count(*)::int as total
     from public.events
     where type = 'view' and path <> '' and created_at >= now() - $1::interval
     group by 1
     order by 2 desc
     limit 8`,
    [span],
  );

  const appsQuery = pool.query<Metric>(
    `select path as label, count(*)::int as total
     from public.events
     where type = 'view' and path like '/aplicacoes/%' and created_at >= now() - $1::interval
     group by 1
     order by 2 desc
     limit 8`,
    [span],
  );

  const downloadsQuery = pool.query<Metric>(
    `select label, count(*)::int as total
     from public.events
     where type = 'download' and label <> '' and created_at >= now() - $1::interval
     group by 1
     order by 2 desc
     limit 8`,
    [span],
  );

  const searchesQuery = pool.query<Metric>(
    `select lower(label) as label, count(*)::int as total
     from public.events
     where type = 'search' and label <> '' and created_at >= now() - $1::interval
     group by 1
     order by 2 desc
     limit 10`,
    [span],
  );

  const referrersQuery = pool.query<Metric>(
    `select referrer as label, count(*)::int as total
     from public.events
     where type = 'view' and referrer <> '' and created_at >= now() - $1::interval
     group by 1
     order by 2 desc
     limit 8`,
    [span],
  );

  const devicesQuery = pool.query<Metric>(
    `select coalesce(nullif(device, ''), 'desconhecido') as label, count(*)::int as total
     from public.events
     where type = 'view' and created_at >= now() - $1::interval
     group by 1
     order by 2 desc`,
    [span],
  );

  const [totals, daily, pages, apps, downloads, searches, referrers, devices] = await Promise.all([
    totalsQuery,
    dailyQuery,
    pagesQuery,
    appsQuery,
    downloadsQuery,
    searchesQuery,
    referrersQuery,
    devicesQuery,
  ]);

  const row = totals.rows[0] ?? {};
  const series = fillDays(
    daily.rows.map((entry) => ({
      day: String(entry.day),
      views: num(entry.views),
      visitors: num(entry.visitors),
      downloads: num(entry.downloads),
    })),
    window,
  );

  return {
    days: window,
    totals: {
      views: num(row.views),
      visitors: num(row.visitors),
      clicks: num(row.clicks),
      downloads: num(row.downloads),
      searches: num(row.searches),
      forms: num(row.forms),
      outbound: num(row.outbound),
    },
    daily: series,
    pages: pages.rows.map((item) => ({ label: item.label, total: num(item.total) })),
    apps: apps.rows.map((item) => ({ label: item.label, total: num(item.total) })),
    downloads: downloads.rows.map((item) => ({ label: item.label, total: num(item.total) })),
    searches: searches.rows.map((item) => ({ label: item.label, total: num(item.total) })),
    referrers: referrers.rows.map((item) => ({ label: item.label, total: num(item.total) })),
    devices: devices.rows.map((item) => ({ label: item.label, total: num(item.total) })),
  };
}

function fillDays(points: DayPoint[], window: number): DayPoint[] {
  const map = new Map(points.map((point) => [point.day, point]));
  const out: DayPoint[] = [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  for (let offset = window - 1; offset >= 0; offset -= 1) {
    const date = new Date(today.getTime() - offset * 86_400_000);
    const key = date.toISOString().slice(0, 10);
    out.push(map.get(key) ?? { day: key, views: 0, visitors: 0, downloads: 0 });
  }
  return out;
}

export type RecentEvent = {
  id: string;
  type: EventType;
  path: string;
  label: string;
  device: string;
  country: string;
  createdAt: string;
};

export async function recentEvents(limit = 20): Promise<RecentEvent[]> {
  if (!postgresEnabled()) return [];
  const { rows } = await getPool().query<Record<string, unknown>>(
    `select id, type, path, label, device, country, created_at
     from public.events
     order by created_at desc
     limit $1`,
    [Math.min(100, Math.max(1, limit))],
  );
  return rows.map((row) => ({
    id: String(row.id),
    type: row.type as EventType,
    path: String(row.path ?? ""),
    label: String(row.label ?? ""),
    device: String(row.device ?? ""),
    country: String(row.country ?? ""),
    createdAt: new Date(row.created_at as string).toISOString(),
  }));
}

export async function purgeOldEvents(days = 365) {
  if (!postgresEnabled()) return;
  try {
    await getPool().query("delete from public.events where created_at < now() - $1::interval", [`${days} days`]);
  } catch (error) {
    console.error("Falha ao limpar eventos antigos:", error);
  }
}

export async function createComment(input: {
  path: string;
  pageTitle?: string;
  name: string;
  email?: string;
  body: string;
}): Promise<CommentRecord | null> {
  if (!postgresEnabled()) return null;
  const record: CommentRecord = {
    id: crypto.randomUUID(),
    path: clip(input.path, 300),
    pageTitle: clip(input.pageTitle, 200),
    name: clip(input.name, 120),
    email: clip(input.email, 160),
    body: clip(input.body, 2000),
    status: "pendente",
    createdAt: new Date().toISOString(),
  };
  await getPool().query(
    `insert into public.comments (id, path, page_title, name, email, body, status)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [record.id, record.path, record.pageTitle, record.name, record.email, record.body, record.status],
  );
  return record;
}

const toComment = (row: Record<string, unknown>): CommentRecord => ({
  id: String(row.id),
  path: String(row.path ?? ""),
  pageTitle: String(row.page_title ?? ""),
  name: String(row.name ?? ""),
  email: String(row.email ?? ""),
  body: String(row.body ?? ""),
  status: row.status as CommentStatus,
  createdAt: new Date(row.created_at as string).toISOString(),
});

export async function approvedComments(path: string): Promise<CommentRecord[]> {
  if (!postgresEnabled()) return [];
  const { rows } = await getPool().query<Record<string, unknown>>(
    `select id, path, page_title, name, email, body, status, created_at
     from public.comments
     where path = $1 and status = 'aprovado'
     order by created_at desc
     limit 50`,
    [path],
  );
  return rows.map(toComment);
}

export async function listComments(status?: CommentStatus): Promise<CommentRecord[]> {
  if (!postgresEnabled()) return [];
  const { rows } = status
    ? await getPool().query<Record<string, unknown>>(
        `select id, path, page_title, name, email, body, status, created_at
         from public.comments where status = $1 order by created_at desc limit 200`,
        [status],
      )
    : await getPool().query<Record<string, unknown>>(
        `select id, path, page_title, name, email, body, status, created_at
         from public.comments order by created_at desc limit 200`,
      );
  return rows.map(toComment);
}

export async function commentCounts(): Promise<Record<CommentStatus, number>> {
  const counts: Record<CommentStatus, number> = { pendente: 0, aprovado: 0, rejeitado: 0 };
  if (!postgresEnabled()) return counts;
  const { rows } = await getPool().query<Record<string, unknown>>(
    "select status, count(*)::int as total from public.comments group by 1",
  );
  for (const row of rows) {
    const status = row.status as CommentStatus;
    if (status in counts) counts[status] = num(row.total);
  }
  return counts;
}

export async function setCommentStatus(id: string, status: CommentStatus) {
  if (!postgresEnabled()) return;
  await getPool().query("update public.comments set status = $2 where id = $1", [id, status]);
}

export async function deleteComment(id: string) {
  if (!postgresEnabled()) return;
  await getPool().query("delete from public.comments where id = $1", [id]);
}
