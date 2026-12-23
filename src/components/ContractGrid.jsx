import { useMemo } from 'react';
import { cx } from '../config.js';
import { Section } from './primitives.jsx';
import { Headshot } from './Headshot.jsx';
import { PlayerLink } from './PlayerLink.jsx';
import { getTeamContracts, findContract, capWagesUrl, capHitIn, fmtMillions } from '../data/playerContracts.js';
import { useTeam } from '../teamContext.jsx';
import { calendarStartYear } from '../lib/season.js';

// Year-by-year contract grid for the Roster page. Each row: player, five
// season columns (current + next 4), and what the player becomes at expiry.
const FIRST_SEASON = calendarStartYear();

const seasonHeader = (yearStart) => `${String(yearStart).slice(2)}–${String(yearStart + 1).slice(2)}`;

// What to show for a contract in the season starting at `yearStart`.
const cellFor = (contract, yearStart) => {
  // Signed, but the end date isn't confirmed: only vouch for this season.
  if (contract && !contract.endYear) return yearStart === FIRST_SEASON ? { kind: 'signed', type: contract.contractType } : { kind: 'none' };
  if (!contract) return { kind: 'none' };
  const last = contract.next || contract;
  if (yearStart === last.endYear) return last.expiryStatus ? { kind: 'expired', status: last.expiryStatus } : { kind: 'none' };
  if (yearStart > last.endYear) return { kind: 'none' };
  const amount = capHitIn(contract, yearStart);
  return amount != null ? { kind: 'paid', amount } : { kind: 'signed', type: contract.contractType };
};

const Cell = ({ cell, isFirst, name }) => {
  // Nothing confirmed for this season: point to CapWages instead of a blank.
  if (isFirst && (cell.kind === 'signed' || cell.kind === 'none')) {
    return (
      <a href={capWagesUrl(name)} target="_blank" rel="noopener noreferrer" className="text-[10px] font-mono text-[var(--team-accent)] hover:underline whitespace-nowrap" title="See this contract on CapWages">
        {cell.type ? `${cell.type} ↗` : 'CapWages ↗'}
      </a>
    );
  }
  if (cell.kind === 'paid') {
    return (
      <span className={cx('text-[12px] font-mono tabular-nums',
        isFirst ? 'text-[var(--team-accent)] font-semibold' : 'text-white/85',
      )}>{fmtMillions(cell.amount)}</span>
    );
  }
  if (cell.kind === 'signed') return <span className="text-[10px] font-mono text-white/50" title="Under contract; cap hit not confirmed">{cell.type || 'signed'}</span>;
  if (cell.kind === 'expired') {
    return (
      <span className={cx(
        'inline-flex items-center justify-center px-1.5 h-5 text-[9px] font-mono font-semibold uppercase tracking-wider rounded border',
        cell.status === 'UFA' ? 'border-amber-500/40 bg-amber-500/[0.08] text-amber-300'
          : 'border-sky-400/40 bg-sky-400/[0.08] text-sky-300',
      )}>{cell.status}</span>
    );
  }
  return <span className="text-white/20 text-[12px]">—</span>;
};

const Row = ({ player, contract, seasons }) => {
  const status = (contract?.next || contract)?.expiryStatus;
  return (
  <div className="grid grid-cols-[44px_minmax(170px,1fr)_repeat(5,minmax(74px,1fr))_56px] items-center gap-2 px-3 h-12 border-b border-white/[0.04] last:border-b-0 hover:bg-white/[0.02]">
    <Headshot src={player.headshot} num={player.num} size={32} />
    <div className="min-w-0 flex items-center gap-2">
      <PlayerLink playerId={player.id} className="text-[13px] truncate hover:text-white text-white/85">
        {player.name}
      </PlayerLink>
      <span className="text-[10px] font-mono text-white/30 shrink-0">#{player.num} · {player.pos}</span>
    </div>
    {seasons.map((y, i) => (
      <div key={y} className="text-right tabular-nums">
        <Cell cell={cellFor(contract, y)} isFirst={i === 0} name={player.name} />
      </div>
    ))}
    <div className="text-right">
      {status
        ? (
          <span className={cx(
            'inline-flex items-center justify-center px-1.5 h-5 text-[9px] font-mono font-semibold uppercase tracking-wider rounded border',
            status === 'UFA' ? 'border-amber-500/40 bg-amber-500/[0.08] text-amber-300'
              : 'border-sky-400/40 bg-sky-400/[0.08] text-sky-300',
          )}>{status}</span>
        )
        : <span className="text-white/20 text-[10px]">—</span>}
    </div>
  </div>
);
};

const Group = ({ title, players, totals, seasons, color }) => {
  if (players.length === 0) return null;
  return (
    <div>
      <div className="grid grid-cols-[44px_minmax(170px,1fr)_repeat(5,minmax(74px,1fr))_56px] items-center gap-2 px-3 py-2 border-y border-white/[0.05] bg-white/[0.015]">
        <span />
        <div className="flex items-center gap-2">
          <span className={cx('w-1.5 h-1.5 rounded-full', color)} />
          <span className="text-[11px] font-mono text-white/65 uppercase tracking-wider">{title}</span>
          <span className="text-[10px] font-mono text-white/35">{players.length}</span>
        </div>
        {totals.map((t, i) => (
          <span key={i} className="text-[11px] font-mono tabular-nums text-white/55 text-right hidden md:inline">
            {fmtMillions(t)}
          </span>
        ))}
        <span />
      </div>
      <div>
        {players.map(({ player, contract }) => (
          <Row key={player.id} player={player} contract={contract} seasons={seasons} />
        ))}
      </div>
    </div>
  );
};

export const ContractGrid = ({ roster }) => {
  const { teamAbbr } = useTeam();
  const seasons = useMemo(
    () => Array.from({ length: 5 }, (_, i) => FIRST_SEASON + i),
    [],
  );

  const groups = useMemo(() => {
    if (!roster) return null;
    const teamContracts = getTeamContracts(teamAbbr);
    const tag = (list) => list.map((p) => ({ player: p, contract: findContract(teamContracts, p) }));
    const sortByCap = (a, b) => (b.contract?.capHit || 0) - (a.contract?.capHit || 0);
    const fwd = tag(roster.forwards || []).sort(sortByCap);
    const def = tag(roster.defense  || []).sort(sortByCap);
    const goa = tag(roster.goalies  || []).sort(sortByCap);
    return { fwd, def, goa };
  }, [roster, teamAbbr]);

  const totalsForSeason = (entries, yearStart) => {
    return entries.reduce((sum, { contract }) => {
      const c = cellFor(contract, yearStart);
      return sum + (c.kind === 'paid' ? c.amount : 0);
    }, 0);
  };

  if (!groups) return null;

  return (
    <Section
      title="Year-by-Year Contracts"
      action={<span className="text-[10px] font-mono text-white/40 uppercase tracking-wider">current + next 4 seasons</span>}
    >
      {/* Header scrolls sideways with the rows on phones */}
      <div className="overflow-x-auto"><div className="min-w-[770px]">
      <div className="grid grid-cols-[44px_minmax(170px,1fr)_repeat(5,minmax(74px,1fr))_56px] items-center gap-2 px-3 h-9 border-b border-white/[0.05] text-[10px] font-mono text-white/40 uppercase tracking-wider">
        <span></span>
        <span>Player</span>
        {seasons.map((y) => <span key={y} className="text-right">{seasonHeader(y)}</span>)}
        <span className="text-right">Status</span>
      </div>

      <div>
        <Group
          title="Forwards"
          color="bg-[var(--team-accent)]"
          players={groups.fwd}
          seasons={seasons}
          totals={seasons.map((y) => totalsForSeason(groups.fwd, y))}
        />
        <Group
          title="Defense"
          color="bg-sky-400/80"
          players={groups.def}
          seasons={seasons}
          totals={seasons.map((y) => totalsForSeason(groups.def, y))}
        />
        <Group
          title="Goalies"
          color="bg-emerald-400/80"
          players={groups.goa}
          seasons={seasons}
          totals={seasons.map((y) => totalsForSeason(groups.goa, y))}
        />
      </div>
      </div></div>

      <div className="px-3 py-2 border-t border-white/[0.05] text-[10px] font-mono text-white/35 leading-relaxed">
        Cap hit by season, from team announcements and news reports. Includes signed extensions. ELC = entry-level deal with no confirmed cap hit; the link opens that player on CapWages. UFA / RFA marks the summer a deal expires.
      </div>
    </Section>
  );
};
