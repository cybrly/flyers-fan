import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, TrendingUp, TrendingDown, Info } from 'lucide-react';
import { cx, TEAM_ABBR, OPP_FULL } from '../config.js';
import { Section, Chip, SectionBand, Skeleton } from '../components/primitives.jsx';
import { KPI } from '../components/KPI.jsx';
import { PlayerLink } from '../components/PlayerLink.jsx';
import { TeamLogo } from '../components/Logo.jsx';
import { StatTip } from '../components/StatTip.jsx';

// Analytics — the "what's actually wrong (or right) with this team" page.
// Everything comes from /api/analytics (MoneyPuck season data, rebuilt a
// few times a day). The flags at the top are generated server-side from
// fixed rules in api/_lib/analytics.js, so they update on their own.

function useAnalytics(team) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  useEffect(() => {
    // The page is keyed by team in App, so a team switch remounts it with
    // fresh loading state; no reset needed here.
    let alive = true;
    fetch(`/api/analytics?team=${team}`)
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.error || `HTTP ${r.status}`);
        return body;
      })
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((e) => alive && setState({ data: null, error: e.message, loading: false }));
    return () => { alive = false; };
  }, [team]);
  return state;
}

const pct = (v, d = 1) => (v == null ? '—' : `${(v * 100).toFixed(d)}%`);
const signed = (v, d = 1) => (v == null ? '—' : `${v > 0 ? '+' : ''}${v.toFixed(d)}`);
const sv = (v) => (v == null ? '—' : v.toFixed(3).replace(/^0/, ''));
const fmtDate = (yyyymmdd) => {
  if (!yyyymmdd) return '—';
  const s = String(yyyymmdd);
  return new Date(`${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

// Rank → tone. Top 8 green, bottom 8 red.
const rankTone = (rank) => (rank == null ? 'default' : rank <= 8 ? 'good' : rank >= 25 ? 'bad' : 'default');
// xG share → text color for table cells.
const shareColor = (v) => (v == null ? 'text-white/40' : v >= 0.54 ? 'text-emerald-400' : v <= 0.45 ? 'text-red-400' : 'text-white/80');
const deltaColor = (v, good = 0.02) => (v == null ? 'text-white/40' : v >= good ? 'text-emerald-400' : v <= -good ? 'text-red-400' : 'text-white/60');

const SEVERITY = {
  3: { tone: 'red', icon: AlertTriangle, ring: 'border-red-500/25 bg-red-500/[0.04]', label: 'Major issue' },
  2: { tone: 'amber', icon: TrendingDown, ring: 'border-amber-500/20 bg-amber-500/[0.03]', label: 'Concern' },
  1: { tone: 'green', icon: TrendingUp, ring: 'border-emerald-500/20 bg-emerald-500/[0.03]', label: 'Strength' },
};

const FlagCard = ({ flag }) => {
  const s = SEVERITY[flag.severity] || SEVERITY[2];
  const Icon = s.icon;
  return (
    <div className={cx('rounded-lg border px-3.5 py-3 flex gap-3', s.ring)}>
      <Icon size={16} className={cx('shrink-0 mt-0.5', flag.severity === 3 ? 'text-red-400' : flag.severity === 2 ? 'text-amber-400' : 'text-emerald-400')} />
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[13px] font-medium text-white/90">{flag.title}</span>
          <Chip tone={s.tone}>{flag.area}</Chip>
        </div>
        <p className="text-[12px] text-white/55 mt-1 leading-relaxed">{flag.detail}</p>
      </div>
    </div>
  );
};

// Rolling 10-game 5v5 xG share vs goal share. SVG, no chart library.
const TrendChart = ({ games }) => {
  const W = 640; const H = 180; const P = { l: 34, r: 10, t: 10, b: 22 };
  // Skip the first few games: a 1-3 game window is mostly noise.
  const pts = games.filter((g) => g.roll?.evXgPct != null && g.roll.n >= 5);
  if (pts.length < 3) return <div className="p-4 text-[12px] text-white/40">Not enough games yet.</div>;
  const vals = pts.flatMap((g) => [g.roll.evXgPct, g.roll.evGfPct]).filter((v) => v != null);
  const lo = Math.min(0.35, ...vals); const hi = Math.max(0.65, ...vals);
  const x = (i) => P.l + (i / (pts.length - 1)) * (W - P.l - P.r);
  const y = (v) => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b);
  const path = (key) => pts.map((g, i) => (g.roll[key] == null ? null : `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(g.roll[key]).toFixed(1)}`)).filter(Boolean).join(' ');
  const ticks = [0.4, 0.5, 0.6].filter((t) => t >= lo && t <= hi);
  const months = [];
  pts.forEach((g, i) => {
    const m = String(g.date).slice(4, 6);
    const prev = months[months.length - 1];
    if ((i === 0 || String(pts[i - 1].date).slice(4, 6) !== m) && (!prev || i - prev.i >= 4)) months.push({ i, label: fmtDate(g.date).split(' ')[0] });
  });
  return (
    <div className="px-2 pt-2 pb-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Rolling 10-game 5v5 expected goal share and goal share">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke={t === 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.06)'} strokeDasharray={t === 0.5 ? '3 3' : undefined} />
            <text x={P.l - 6} y={y(t) + 3} textAnchor="end" fontSize="10" fill="rgba(255,255,255,0.35)" fontFamily="ui-monospace,monospace">{Math.round(t * 100)}%</text>
          </g>
        ))}
        {months.map((m) => (
          <text key={m.i} x={x(m.i)} y={H - 6} fontSize="10" fill="rgba(255,255,255,0.35)" fontFamily="ui-monospace,monospace">{m.label}</text>
        ))}
        <path d={path('evGfPct')} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" strokeLinejoin="round" />
        <path d={path('evXgPct')} fill="none" stroke="var(--team-primary)" strokeWidth="2.25" strokeLinejoin="round" />
      </svg>
      <div className="flex gap-4 px-2 pb-2 text-[10px] font-mono text-white/45">
        <span className="flex items-center gap-1.5"><span className="w-3 h-[2px] bg-[var(--team-primary)]" />xG share (process)</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-[2px] bg-white/40" />Goal share (results)</span>
      </div>
    </div>
  );
};

const Th = ({ children, className = '', stat }) => (
  <th className={cx('px-2 py-2 text-[10px] font-mono uppercase tracking-wide text-white/40 font-normal whitespace-nowrap', className)}>{stat ? <StatTip stat={stat}>{children}</StatTip> : children}</th>
);
const Td = ({ children, className = '' }) => (
  <td className={cx('px-2 py-1.5 text-[12px] tabular-nums whitespace-nowrap', className)}>{children}</td>
);

const SkaterTable = ({ skaters }) => {
  const [sort, setSort] = useState('impact');
  const [minGp, setMinGp] = useState(10);
  const SORTS = {
    impact: { label: 'Impact', fn: (a, b) => (a.impact ?? 0) - (b.impact ?? 0) },
    gax: { label: 'Finishing', fn: (a, b) => a.gax - b.gax },
    toi: { label: 'TOI', fn: (a, b) => b.toi - a.toi },
  };
  const rows = useMemo(() => skaters.filter((s) => s.gp >= minGp).sort(SORTS[sort].fn), [skaters, sort, minGp]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Section
      title="Skaters: who's driving and who's dragging"
      action={
        <div className="flex items-center gap-1">
          {Object.entries(SORTS).map(([k, v]) => (
            <button key={k} onClick={() => setSort(k)} className={cx('px-2 h-6 text-[10px] font-mono rounded border', sort === k ? 'border-[var(--team-primary)]/50 text-[var(--team-accent)]' : 'border-white/10 text-white/45 hover:text-white/70')}>{v.label}</button>
          ))}
          <button onClick={() => setMinGp(minGp ? 0 : 10)} className="px-2 h-6 text-[10px] font-mono rounded border border-white/10 text-white/45 hover:text-white/70">{minGp ? '10+ GP' : 'All'}</button>
        </div>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-white/[0.06]">
            <tr className="text-left">
              <Th className="pl-4">Player</Th>
              <Th className="text-right" stat="impact">Impact</Th>
              <Th className="text-right" stat="gp">GP</Th>
              <Th className="text-right" stat="toi">TOI</Th>
              <Th className="text-right" stat="gIxg">G · ixG</Th>
              <Th className="text-right" stat="finishing">Fin</Th>
              <Th className="text-right" stat="onXgPct">xG%</Th>
              <Th className="text-right" stat="rel">Rel</Th>
              <Th className="text-right pr-4" stat="gfga">GF-GA</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id} className="border-b border-white/[0.03] hover:bg-white/[0.02]">
                <Td className="pl-4">
                  <PlayerLink playerId={s.id} className="text-white/85 hover:text-[var(--team-accent)]">{s.name}</PlayerLink>
                  <span className="ml-1.5 text-[10px] font-mono text-white/30">{s.pos}</span>
                </Td>
                <Td className={cx('text-right font-medium', deltaColor(s.impact, 8))}>{signed(s.impact, 0)}</Td>
                <Td className="text-right text-white/50">{s.gp}</Td>
                <Td className="text-right text-white/70">{s.toi}</Td>
                <Td className="text-right text-white/70">{s.g} · {s.ixg}</Td>
                <Td className={cx('text-right', deltaColor(s.gax, 2))}>{signed(s.gax)}</Td>
                <Td className={cx('text-right', shareColor(s.xgPct))}>{pct(s.xgPct, 0)}</Td>
                <Td className={cx('text-right', deltaColor(s.relXg))}>{s.relXg == null ? '—' : signed(s.relXg * 100)}</Td>
                <Td className="text-right pr-4 text-white/60">{s.evGF}-{s.evGA}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
};

const LineTable = ({ lines, type, title }) => {
  const rows = lines.filter((l) => l.type === type).slice(0, 10);
  return (
    <Section title={title}>
      {rows.length === 0 ? (
        <div className="p-4 text-[12px] text-white/40">No combinations with 30+ minutes yet.</div>
      ) : (
        <div className="overflow-x-auto"><table className="w-full">
          <thead className="border-b border-white/[0.06]">
            <tr className="text-left">
              <Th className="pl-4">{type === 'pair' ? 'Pair' : 'Line'}</Th>
              <Th className="text-right" stat="min">Min</Th>
              <Th className="text-right" stat="onXgPct">xG%</Th>
              <Th className="text-right" stat="cfPct">CF%</Th>
              <Th className="text-right pr-4" stat="gfga">GF-GA</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((l) => (
              <tr key={l.name} className="border-b border-white/[0.03]">
                <Td className="pl-4 text-white/80 whitespace-normal">{l.name.replace(/-/g, ' · ')}</Td>
                <Td className="text-right text-white/55">{l.min}</Td>
                <Td className={cx('text-right font-medium', shareColor(l.xgPct))}>{pct(l.xgPct, 0)}</Td>
                <Td className="text-right text-white/60">{pct(l.cfPct, 0)}</Td>
                <Td className="text-right pr-4 text-white/60">{l.gf}-{l.ga}</Td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </Section>
  );
};

// Fuller bar = better rank among the 32 teams.
const RankBar = ({ rank }) => (
  <div className="mt-1 ml-auto w-16 h-1 rounded-full bg-white/[0.08] overflow-hidden" aria-hidden="true">
    <div className={cx('h-full rounded-full', rank <= 8 ? 'bg-emerald-400' : rank >= 25 ? 'bg-red-400' : 'bg-white/45')} style={{ width: `${((33 - rank) / 32) * 100}%` }} />
  </div>
);

const SituationRow = ({ label, block }) => {
  if (!block) return null;
  const cell = (m, fmt) => (
    <Td className="text-right">
      <span className={m.rank <= 8 ? 'text-emerald-400' : m.rank >= 25 ? 'text-red-400' : 'text-white/75'}>{fmt(m.value)}</span>
      <span className="ml-1 text-[10px] font-mono text-white/30">#{m.rank}</span>
      {m.avg != null && <div className="text-[10px] font-mono text-white/45">avg {fmt(m.avg)}</div>}
      {m.rank != null && <RankBar rank={m.rank} />}
    </Td>
  );
  return (
    <tr className="border-b border-white/[0.03]">
      <Td className="pl-4 text-white/70">{label}</Td>
      {cell(block.xgPct, (v) => pct(v))}
      {cell(block.xgf60, (v) => v.toFixed(2))}
      {cell(block.xga60, (v) => v.toFixed(2))}
      {cell(block.shPct, (v) => pct(v))}
      {cell(block.svPct, sv)}
      {cell(block.finishing, (v) => signed(v))}
      <td className="pr-4" />
    </tr>
  );
};

export const Analytics = () => {
  const team = TEAM_ABBR;
  const { data, error, loading } = useAnalytics(team);

  if (loading) {
    return (
      <div className="p-4 md:p-6 space-y-4">
        <Skeleton className="w-64" height={28} />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} height={84} />)}</div>
        <Skeleton height={220} />
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="p-4 md:p-6">
        <Section title="Analytics">
          <div className="p-4 text-[13px] text-white/60">Couldn't load analytics right now ({error}). MoneyPuck data usually returns within a few minutes.</div>
        </Section>
      </div>
    );
  }

  const { teamStats: t, flags, games, skaters, goalies, lines } = data;
  const all = t.all; const ev = t.ev;
  const xgDiff = all.xgf - all.xga;
  const gDiff = all.gf - all.ga;
  const last = games[games.length - 1];
  const seasonLabel = `${data.season}–${String(data.season + 1).slice(2)}`;

  return (
    <div className="p-4 md:p-6 space-y-5">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <TeamLogo abbr={team} size={34} />
          <div>
            <h1 className="text-[20px] font-semibold tracking-tight">Team Assessment</h1>
            <p className="text-[12px] text-white/45">{OPP_FULL[team] || team} · {seasonLabel} · through {fmtDate(data.throughDate)} ({games.length} GP)</p>
          </div>
        </div>
        <span className="text-[10px] font-mono text-white/35">Data: MoneyPuck.com · rebuilt {new Date(data.generatedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPI label={<StatTip stat="xgPct">5v5 xG share</StatTip>} value={pct(ev.xgPct.value)} rank={ev.xgPct.rank} tone={rankTone(ev.xgPct.rank)} sub="process" />
        <KPI label={<StatTip stat="finishing">Finishing</StatTip>} value={signed(all.finishing.value)} rank={all.finishing.rank} tone={rankTone(all.finishing.rank)} sub="G vs xG" />
        <KPI label={<StatTip stat="goaltending">Goaltending</StatTip>} value={signed(all.saving.value)} rank={all.saving.rank} tone={rankTone(all.saving.rank)} sub="GA saved vs xG" />
        <KPI label={<StatTip stat="diffs">G diff / xG diff</StatTip>} value={`${signed(gDiff, 0)} / ${signed(xgDiff, 0)}`} tone={gDiff < xgDiff - 5 ? 'bad' : gDiff > xgDiff + 5 ? 'good' : 'default'} sub="actual / expected" />
      </div>

      <div>
        <SectionBand label="What the numbers say" color="orange" count={flags.length} sub="Generated from fixed rules, updated as data refreshes" />
        <div className="grid md:grid-cols-2 gap-2.5 mt-3">
          {flags.length ? flags.map((f, i) => <FlagCard key={i} flag={f} />) : (
            <div className="text-[12px] text-white/45">Nothing stands out. This team is playing to its numbers.</div>
          )}
        </div>
      </div>

      <Section title="Process vs results · rolling 10 games, 5v5" branded>
        <TrendChart games={games} />
        {last?.roll && (
          <div className="px-4 pb-3 text-[11px] text-white/45 flex gap-4 flex-wrap font-mono">
            <span>Last 10 finishing: <span className={deltaColor(last.roll.finishing, 1)}>{signed(last.roll.finishing)}</span></span>
            <span>Last 10 goaltending: <span className={deltaColor(last.roll.saving, 1)}>{signed(last.roll.saving)}</span></span>
          </div>
        )}
      </Section>

      <Section title="By situation (rank of 32)">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-white/[0.06]">
              <tr className="text-left">
                <Th className="pl-4">Situation</Th>
                <Th className="text-right" stat="xgPct">xG%</Th>
                <Th className="text-right" stat="xgf60">xGF/60</Th>
                <Th className="text-right" stat="xga60">xGA/60</Th>
                <Th className="text-right" stat="shPct">Sh%</Th>
                <Th className="text-right" stat="svPct">Sv%</Th>
                <Th className="text-right" stat="finishing">Finishing</Th>
                <Th className="pr-4" />
              </tr>
            </thead>
            <tbody>
              <SituationRow label="All" block={t.all} />
              <SituationRow label="5v5" block={t.ev} />
              <SituationRow label="Power play" block={t.pp} />
              <SituationRow label="Penalty kill" block={t.pk} />
            </tbody>
          </table>
        </div>
        <p className="px-4 py-2 border-t border-white/[0.05] text-[11px] text-white/55">
          The fuller the bar, the better the rank. Green is top 8 in the league, red is bottom 8. "avg" is the league average.
        </p>
      </Section>

      <SkaterTable skaters={skaters} />

      <div className="grid lg:grid-cols-2 gap-4">
        <LineTable lines={lines} type="line" title="Forward lines · 5v5" />
        <LineTable lines={lines} type="pair" title="Defense pairs · 5v5" />
      </div>

      <Section title="Goaltending · goals saved above expected">
        <div className="overflow-x-auto"><table className="w-full">
          <thead className="border-b border-white/[0.06]">
            <tr className="text-left">
              <Th className="pl-4">Goalie</Th>
              <Th className="text-right" stat="gp">GP</Th>
              <Th className="text-right" stat="svPct">Sv%</Th>
              <Th className="text-right" stat="gaXga">GA · xGA</Th>
              <Th className="text-right" stat="gsax">GSAx</Th>
              <Th className="text-right pr-4" stat="gsaxRank">League rank</Th>
            </tr>
          </thead>
          <tbody>
            {goalies.map((g) => (
              <tr key={g.id} className="border-b border-white/[0.03]">
                <Td className="pl-4"><PlayerLink playerId={g.id} className="text-white/85 hover:text-[var(--team-accent)]">{g.name}</PlayerLink></Td>
                <Td className="text-right text-white/55">{g.gp}</Td>
                <Td className="text-right text-white/75">{sv(g.svPct)}</Td>
                <Td className="text-right text-white/60">{g.ga} · {g.xga}</Td>
                <Td className={cx('text-right font-medium', deltaColor(g.gsax, 2))}>{signed(g.gsax)}</Td>
                <Td className="text-right pr-4 text-white/50 font-mono text-[11px]">{g.rank ? `#${g.rank} / ${g.rankOf}` : '<10 GP'}</Td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </Section>

      <div className="flex gap-2 text-[11px] text-white/40 leading-relaxed">
        <Info size={13} className="shrink-0 mt-0.5" />
        <p>
          xG share is the percentage of expected goals a team or player is on ice for. Finishing is goals minus expected goals. Impact is a player's 5v5 xG share relative to the team without him, weighted by his 5v5 minutes, so the most negative numbers point at the biggest drags. Expected goals and on-ice data come from MoneyPuck.com.
        </p>
      </div>
    </div>
  );
};

export default Analytics;
