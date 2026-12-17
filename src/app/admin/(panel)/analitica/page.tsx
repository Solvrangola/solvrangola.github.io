import Link from "next/link";
import { analyticsOverview, commentCounts, purgeOldEvents, recentEvents } from "@/lib/analytics";
import type { DayPoint, Metric } from "@/lib/analytics";

export const dynamic = "force-dynamic";

const PERIODS = [7, 30, 90];
const number = new Intl.NumberFormat("pt-PT");

let lastPurge = 0;

function prettyPath(path: string) {
  if (path === "/") return "Início";
  return path;
}

function Kpi({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="metric-card">
      <span className="metric-label">{label}</span>
      <strong>{number.format(value)}</strong>
      {hint && <span className="metric-hint">{hint}</span>}
    </div>
  );
}

function Chart({ points }: { points: DayPoint[] }) {
  const max = Math.max(1, ...points.map((point) => point.views));
  return (
    <div className="bar-chart" role="img" aria-label="Visitas por dia">
      {points.map((point) => (
        <div
          key={point.day}
          className="bar"
          style={{ height: `${Math.max(3, Math.round((point.views / max) * 100))}%` }}
          title={`${point.day} · ${point.views} visitas · ${point.visitors} visitantes · ${point.downloads} downloads`}
        />
      ))}
    </div>
  );
}

function RankTable({ title, rows, empty }: { title: string; rows: Metric[]; empty: string }) {
  return (
    <div className="admin-card">
      <h2 style={{ fontSize: 16, marginBottom: 12 }}>{title}</h2>
      {rows.length ? (
        <div className="table-scroll">
        <table className="admin-table">
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <td>{prettyPath(row.label)}</td>
                <td className="num">{number.format(row.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      ) : (
        <p className="hint" style={{ marginBottom: 0 }}>
          {empty}
        </p>
      )}
    </div>
  );
}

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ d?: string }>;
}) {
  const { d } = await searchParams;
  const days = PERIODS.includes(Number(d)) ? Number(d) : 30;

  if (Date.now() - lastPurge > 3_600_000) {
    lastPurge = Date.now();
    await purgeOldEvents();
  }

  const [overview, events, comments] = await Promise.all([
    analyticsOverview(days),
    recentEvents(20),
    commentCounts(),
  ]);

  const { totals } = overview;
  const empty = totals.views === 0 && totals.clicks === 0 && totals.downloads === 0;

  return (
    <div>
      <div className="admin-top">
        <div>
          <h1>Analítica</h1>
          <p>Interação dos visitantes: visitas, cliques, downloads, pesquisas e comentários.</p>
        </div>
        <div className="admin-actions">
          {PERIODS.map((period) => (
            <Link
              key={period}
              href={`/admin/analitica?d=${period}`}
              className={`btn btn-sm ${period === days ? "btn-primary" : "btn-ghost"}`}
            >
              {period} dias
            </Link>
          ))}
        </div>
      </div>

      {empty && (
        <div className="admin-card" style={{ marginBottom: 18 }}>
          <p className="hint" style={{ marginBottom: 0 }}>
            Ainda não há eventos registados neste período. Os dados começam a aparecer assim que o site
            receber visitas.
          </p>
        </div>
      )}

      <div className="metric-grid">
        <Kpi label="Visitas" value={totals.views} hint={`últimos ${days} dias`} />
        <Kpi label="Visitantes" value={totals.visitors} hint="sessões distintas" />
        <Kpi label="Cliques" value={totals.clicks} hint="botões e chamadas à ação" />
        <Kpi label="Downloads" value={totals.downloads} hint="ficheiros pedidos" />
        <Kpi label="Pesquisas" value={totals.searches} hint="termos usados no site" />
        <Kpi label="Formulários" value={totals.forms} hint="contactos e parcerias" />
        <Link href="/admin/comentarios" className="metric-card metric-link">
          <span className="metric-label">Comentários</span>
          <strong>{number.format(comments.aprovado)}</strong>
          <span className="metric-hint">
            {comments.pendente} à espera de aprovação
          </span>
        </Link>
      </div>

      <div className="admin-card" style={{ marginTop: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
          <h2 style={{ fontSize: 16 }}>Visitas por dia</h2>
          <span className="hint" style={{ marginBottom: 0 }}>
            pico de {number.format(Math.max(...overview.daily.map((point) => point.views), 0))} visitas
          </span>
        </div>
        <Chart points={overview.daily} />
        <div className="bar-legend">
          <span>{overview.daily[0]?.day}</span>
          <span>{overview.daily[overview.daily.length - 1]?.day}</span>
        </div>
      </div>

      <div className="admin-grid-2">
        <RankTable title="Páginas mais vistas" rows={overview.pages} empty="Sem visitas registadas." />
        <RankTable title="Downloads mais pedidos" rows={overview.downloads} empty="Sem downloads registados." />
        <RankTable title="Aplicações mais vistas" rows={overview.apps} empty="Sem visitas às fichas de aplicação." />
        <RankTable title="Pesquisas no site" rows={overview.searches} empty="Sem pesquisas registadas." />
        <RankTable title="Origens do tráfego" rows={overview.referrers} empty="Tráfego direto apenas." />
        <RankTable title="Dispositivos" rows={overview.devices} empty="Sem dados de dispositivo." />
      </div>

      <div className="admin-card">
        <h2 style={{ fontSize: 16, marginBottom: 12 }}>Eventos recentes</h2>
        {events.length ? (
          <div className="table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Hora</th>
                <th>Tipo</th>
                <th>Página</th>
                <th>Elemento</th>
                <th>Dispositivo</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <td className="mono">
                    {new Date(event.createdAt).toLocaleString("pt-PT", {
                      day: "2-digit",
                      month: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  <td>
                    <span className={`event-pill ${event.type}`}>{event.type}</span>
                  </td>
                  <td>{prettyPath(event.path) || "—"}</td>
                  <td>{event.label || "—"}</td>
                  <td>{event.device || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        ) : (
          <p className="hint" style={{ marginBottom: 0 }}>
            Sem eventos registados.
          </p>
        )}
      </div>
    </div>
  );
}
