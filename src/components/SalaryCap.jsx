import { useMemo } from 'react';
import { SEASON, SEASON_LABEL_FULL, fmtDate } from '../config.js';
import { Section } from './primitives.jsx';
import { getTeamContracts, findContract, capWagesUrl, capHitIn, SALARY_CAP_CEILING, fmtMillions, fmtCapPct, CONTRACTS_CHECKED } from '../data/playerContracts.js';
import { useTeam } from '../teamContext.jsx';

// Sum of the reported cap hits for players on the current roster. This is not
// the team's official cap figure: buyouts, retained salary, injured reserve
// and players in the minors aren't included, so cap space isn't shown.
const SEASON_START = Number(SEASON.slice(0, 4));
const GROUPS = [
  { key: 'forwards', label: 'Forwards', color: 'bg-[var(--team-accent)]' },
  { key: 'defense', label: 'Defense', color: 'bg-sky-400/80' },
  { key: 'goalies', label: 'Goalies', color: 'bg-emerald-400/80' },
];

export const SalaryCap = ({ roster }) => {
  const { teamAbbr } = useTeam();
  const data = useMemo(() => {
    const contracts = getTeamContracts(teamAbbr);
    const missing = [];
    const groups = GROUPS.map((g) => ({
      ...g,
      total: (roster?.[g.key] || []).reduce((sum, p) => {
        const hit = capHitIn(findContract(contracts, p), SEASON_START);
        if (hit == null) missing.push(p.name);
        return sum + (hit || 0);
      }, 0),
    }));
    const count = GROUPS.reduce((n, g) => n + (roster?.[g.key]?.length || 0), 0);
    return { groups, missing, count, total: groups.reduce((s, g) => s + g.total, 0) };
  }, [roster, teamAbbr]);

  if (!data.count) return null;
  return (
    <Section
      title={`Roster Cap Hits · ${SEASON_LABEL_FULL}`}
      action={<span className="text-[10px] font-mono text-white/40">{data.count - data.missing.length} of {data.count} players</span>}
    >
      <div className="p-4 space-y-4">
        <div className="flex items-baseline gap-3 flex-wrap">
          <span className="text-[32px] font-semibold tabular-nums tracking-tight text-[var(--team-accent)] leading-none">{fmtMillions(data.total)}</span>
          <span className="text-[12px] font-mono text-white/45">in reported cap hits</span>
          <span className="sm:ml-auto text-[12px] font-mono text-white/55 tabular-nums">
            {fmtCapPct(data.total / SALARY_CAP_CEILING)} of the {fmtMillions(SALARY_CAP_CEILING)} cap
          </span>
        </div>
        <div className="flex h-3 rounded-full overflow-hidden bg-white/[0.05]">
          {data.groups.map((g) => <div key={g.key} className={g.color} style={{ width: `${(g.total / SALARY_CAP_CEILING) * 100}%` }} title={`${g.label} · ${fmtMillions(g.total)}`} />)}
        </div>
        <div className="flex items-center gap-4 text-[10px] font-mono text-white/55 flex-wrap">
          {data.groups.map((g) => (
            <span key={g.key} className="flex items-center gap-1.5"><span className={`w-2 h-2 rounded-sm ${g.color}`} /> {g.label} · {fmtMillions(g.total)}</span>
          ))}
        </div>
        <div className="pt-3 border-t border-white/[0.05] text-[10px] font-mono text-white/40 leading-relaxed">
          Estimate from team announcements and news reports, checked {fmtDate(CONTRACTS_CHECKED)}. Leaves out buyouts, retained salary, injured reserve and players in the minors.
          {data.missing.length > 0 && (
            <> Not included, no confirmed figure (links go to CapWages):{' '}
              {data.missing.map((n, i) => (
                <span key={n}>{i > 0 && ', '}<a href={capWagesUrl(n)} target="_blank" rel="noopener noreferrer" className="text-[var(--team-accent)] hover:underline">{n}</a></span>
              ))}.
            </>
          )}
        </div>
      </div>
    </Section>
  );
};
