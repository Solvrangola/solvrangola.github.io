"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PRIZES, type Prize } from "@/lib/prizes";

const SIZE = 520;
const CENTER = SIZE / 2;
const RADIUS = 232;

const STORAGE_KEY = "solvra.roleta.ultimo";
const DAY_MS = 24 * 60 * 60 * 1000;

type Result = { label: string; note: string; code: string };

function polar(angle: number, radius: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return [CENTER + radius * Math.cos(rad), CENTER + radius * Math.sin(rad)];
}

function wedge(start: number, end: number, radius: number) {
  const [x1, y1] = polar(start, radius);
  const [x2, y2] = polar(end, radius);
  const large = end - start > 180 ? 1 : 0;
  return `M ${CENTER} ${CENTER} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
}

/** Distribui os prémios ativos entre os de campanha, para o disco não ficar com blocos iguais juntos. */
function wheelOrder(prizes: Prize[]) {
  const active = prizes.filter((p) => p.kind === "ativo");
  const campaign = prizes.filter((p) => p.kind === "campanha");
  const out: Prize[] = [];
  const max = Math.max(active.length, campaign.length);
  for (let i = 0; i < max; i += 1) {
    if (active[i]) out.push(active[i]);
    if (campaign[i]) out.push(campaign[i]);
  }
  return out;
}

export default function Roleta() {
  const segments = useMemo(() => wheelOrder(PRIZES), []);
  const step = 360 / segments.length;

  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [lockedUntil, setLockedUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  const pending = useRef<Result | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const saved = Number(localStorage.getItem(STORAGE_KEY) || 0);
    if (saved && Date.now() - saved < DAY_MS) setLockedUntil(saved + DAY_MS);
  }, []);

  useEffect(() => {
    if (!lockedUntil) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [lockedUntil]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const remaining = Math.max(0, lockedUntil - now);
  const locked = remaining > 0;
  const hours = Math.floor(remaining / 3600000);
  const minutes = Math.floor((remaining % 3600000) / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);
  const countdown =
    hours > 0 ? `${hours} h ${String(minutes).padStart(2, "0")} min` : `${minutes} min ${String(seconds).padStart(2, "0")} s`;

  const girar = useCallback(async () => {
    if (spinning || locked) return;
    setError("");
    setResult(null);
    setSpinning(true);

    let data: { prize: { id: string; label: string; note: string }; code: string };
    try {
      const response = await fetch("/api/sorteio", { method: "POST", headers: { "Content-Type": "application/json" } });
      const body = await response.json();
      if (!response.ok) throw new Error(body?.error || "Não foi possível girar a roleta.");
      data = body;
    } catch (err) {
      setSpinning(false);
      setError(err instanceof Error ? err.message : "Não foi possível girar a roleta.");
      return;
    }

    const index = Math.max(0, segments.findIndex((p) => p.id === data.prize.id));
    const centre = index * step + step / 2;
    const jitter = (Math.random() - 0.5) * step * 0.5;
    const target = (360 - centre - jitter + 360) % 360;
    const current = ((rotation % 360) + 360) % 360;
    const delta = (target - current + 360) % 360;

    pending.current = { label: data.prize.label, note: data.prize.note, code: data.code };
    setRotation((value) => value + 360 * 5 + delta);

    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const won = pending.current;
      setSpinning(false);
      if (!won) return;
      setResult(won);
      const stamp = Date.now();
      localStorage.setItem(STORAGE_KEY, String(stamp));
      setLockedUntil(stamp + DAY_MS);
      setNow(stamp);
    }, 5200);
  }, [locked, rotation, segments, spinning, step]);

  const copiar = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="roleta-layout">
      <div className="roleta-stage">
        <div className={`roleta-wheel${spinning ? " is-spinning" : ""}`}>
          <div className="roleta-pointer" aria-hidden />
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label="Roleta de prémios SOLVRA">
            <defs>
              <radialGradient id="roleta-hub" cx="50%" cy="42%" r="60%">
                <stop offset="0%" stopColor="#123a74" />
                <stop offset="100%" stopColor="#04102a" />
              </radialGradient>
              <filter id="roleta-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="10" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <circle cx={CENTER} cy={CENTER} r={RADIUS + 10} fill="#04102a" stroke="rgba(255,255,255,.14)" strokeWidth="2" />
            <g
              className="roleta-disc"
              style={{ transform: `rotate(${rotation}deg)`, transitionDuration: spinning ? "5.2s" : "0s" }}
            >
              {segments.map((prize, index) => {
                const start = index * step;
                const end = start + step;
                const mid = start + step / 2;
                const fill = index % 2 === 0 ? "#0c57b8" : "#0a3a7c";
                const labelRadius = RADIUS * 0.72;
                const [tx, ty] = polar(mid, labelRadius);
                return (
                  <g key={prize.id}>
                    <path d={wedge(start, end, RADIUS)} fill={fill} stroke="rgba(255,255,255,.12)" strokeWidth="1" />
                    <text
                      x={tx}
                      y={ty}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="roleta-label"
                    >
                      {prize.short}
                    </text>
                  </g>
                );
              })}
            </g>
            <circle cx={CENTER} cy={CENTER} r={54} fill="url(#roleta-hub)" stroke="rgba(255,255,255,.18)" strokeWidth="1.5" />
            <text x={CENTER} y={CENTER - 4} textAnchor="middle" className="roleta-hub-mark">SOLVRA</text>
            <text x={CENTER} y={CENTER + 16} textAnchor="middle" className="roleta-hub-sub">sorteio</text>
          </svg>
        </div>

        <div className="roleta-actions">
          <button type="button" className="btn btn-primary btn-lg roleta-btn" onClick={girar} disabled={spinning || locked}>
            {spinning ? "A girar…" : locked ? "Já girou hoje" : "Girar grátis"}
          </button>
          <p className="roleta-hint" aria-live="polite">
            {locked
              ? `Uma volta por dia. A próxima abre em ${countdown}.`
              : "Sem pagamento, sem registo. Uma volta por dia, por dispositivo."}
          </p>
          {error && <p className="roleta-error" role="alert">{error}</p>}
        </div>
      </div>

      <aside className="roleta-panel">
        <h2>Prémios em jogo</h2>
        <p className="roleta-panel-lead">
          Saldo, parceria, acesso e equipamento. Uma volta por dia, sempre gratuita.
        </p>

        <ul className="roleta-legend">
          {PRIZES.map((prize) => (
            <li key={prize.id}>
              <span className="dot" aria-hidden />
              <span>{prize.label}</span>
            </li>
          ))}
        </ul>

        <div className="roleta-rules">
          <h3>Regras, em três linhas</h3>
          <p>Participação gratuita, uma volta por dia e por dispositivo. O resultado é sorteado no servidor e confirmado por um código. Prémios em saldo ficam disponíveis após validação do comprovativo.</p>
        </div>

        <Link href="/contactos" className="roleta-claim">
          Reclamar um prémio <span aria-hidden>→</span>
        </Link>
      </aside>

      {result && (
        <div className="roleta-modal" role="dialog" aria-modal="true" aria-labelledby="roleta-result-title">
          <div className="roleta-card">
            <span className="roleta-card-eyebrow">resultado do sorteio</span>
            <h2 id="roleta-result-title">{result.label}</h2>
            <p>{result.note}</p>
            <div className="roleta-code">
              <span>código</span>
              <strong>{result.code}</strong>
            </div>
            <p className="roleta-card-note">
              Guarde o código. Válido por 30 dias. A próxima volta fica disponível amanhã.
            </p>
            <div className="roleta-card-actions">
              <button type="button" className="btn btn-outline" onClick={copiar}>
                {copied ? "Copiado" : "Copiar código"}
              </button>
              <Link href="/contactos" className="btn btn-primary">
                Falar com a equipa
              </Link>
            </div>
            <button type="button" className="roleta-close" onClick={() => setResult(null)} aria-label="Fechar resultado">
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
