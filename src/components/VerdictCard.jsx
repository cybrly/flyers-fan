import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { cx, TEAM_ABBR, fmtDate } from '../config.js';
import { onDashboard, signedGoals } from '../lib/verdict.js';
import { gameHref, navigate } from '../router.js';

const load = (query) => fetch(`/api/verdict?${query}&team=${TEAM_ABBR}`)
  .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))));

// The whole season, one request per month. `months` is a comma-separated
// string so it can be compared between renders.
export const useSeasonVerdicts = (months) => {
  const [state, setState] = useState({ list: null, failed: false });
  useEffect(() => {
    if (!months) return undefined;
    let alive = true;
    Promise.allSettled(months.split(',').map((m) => load(`month=${m}`))).then((res) => {
      if (!alive) return;
      const list = res.flatMap((x) => (x.status === 'fulfilled' ? x.value : []));
      setState({ list: list.sort((a, b) => b.date.localeCompare(a.date)), failed: res.some((x) => x.status === 'rejected') });
    });
    return () => { alive = false; };
  }, [months]);
  return state;
};

const tone = (v) => (v >= 0.5 ? 'text-emerald-400' : v <= -0.5 ? 'text-red-400' : 'text-white/70');

// One game's verdict as a real link, so it can be opened in a new tab.
export const VerdictCard = ({ v }) => (
  <a
    href={gameHref(v.id)}
    onClick={(e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); navigate(gameHref(v.id)); } }}
    className="block rounded-lg border border-white/[0.08] bg-ink-panel/[0.60] hover:border-white/20 px-4 py-3.5 transition-colors"
  >
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="text-[12px] text-white/60">{v.title} <span className="whitespace-nowrap">· {fmtDate(v.date)}</span></div>
        <div className="mt-1 text-[15px] font-medium text-white/90 leading-snug">{v.headline}</div>
      </div>
      <ChevronRight size={16} className="shrink-0 mt-1 text-white/40" />
    </div>
    <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-white/60">
      {v.parts.map((p) => (
        <span key={p.key}>{p.label} <span className={cx('font-semibold tabular-nums', tone(p.value))}>{signedGoals(p.value)}</span></span>
      ))}
    </div>
  </a>
);

// Dashboard: the most recent game's verdict, for two days after the game.
export const LatestVerdict = () => {
  const [v, setV] = useState(null);
  useEffect(() => {
    let alive = true;
    load('latest=1').then((list) => alive && setV(list[0] || null)).catch(() => {});
    return () => { alive = false; };
  }, []);
  return v && onDashboard(v.date) ? <VerdictCard v={v} /> : null;
};
