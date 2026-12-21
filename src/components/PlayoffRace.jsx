import { useMemo } from 'react';
import { cx, TEAM_ABBR, SEASON_GAMES } from '../config.js';
import { playoffPicture, recordStr } from '../lib/hockey.js';
import { Section } from './primitives.jsx';
import { TeamLogo } from './Logo.jsx';

// Surface the active team's standing relative to the playoff cutline: top 3
// in each division plus two wild cards per conference.

export const PlayoffRace = ({ standings }) => {
  const data = useMemo(() => {
    const us = standings?.east?.find((t) => t.abbr === TEAM_ABBR);
    const picture = playoffPicture(us, standings?.east);
    if (!picture) return null;
    return { us, ...picture, remaining: Math.max(0, SEASON_GAMES - us.gp) };
  }, [standings]);

  if (!data) {
    return (
      <Section branded title="Playoff Race" action={<span className="text-[10px] font-mono text-white/40">Eastern Conference</span>}>
        <div className="p-6 text-center text-[11px] font-mono text-white/35">
          Standings not loaded.
        </div>
      </Section>
    );
  }

  const { us, isIn, wc1, wc2, firstOut, target, gap, remaining, inDivisionTop3 } = data;

  return (
    <Section
      title="Playoff Race"
      action={
        <span className={cx(
          'text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded border tabular-nums',
          isIn ? 'border-emerald-500/40 bg-emerald-500/[0.08] text-emerald-300'
               : 'border-red-500/40 bg-red-500/[0.10] text-red-300'
        )}>
          {isIn ? `In · ${gap >= 0 ? '+' : ''}${gap}` : `Out · ${gap}`}
        </span>
      }
    >
      <div className="p-4 space-y-4">
        {/* Headline number — points cushion or chase distance, with
            games remaining for context. */}
        <div className="flex items-baseline justify-between flex-wrap gap-3">
          <div>
            <div className={cx(
              'text-[36px] font-semibold tabular-nums tracking-tight leading-none',
              isIn ? (gap >= 6 ? 'text-emerald-400' : gap >= 2 ? 'text-amber-300' : 'text-amber-400')
                   : 'text-red-400'
            )}>
              {gap >= 0 && isIn ? '+' : ''}{gap}
            </div>
            <div className="text-[10px] font-mono text-white/40 uppercase tracking-wider mt-1">
              {isIn ? 'point cushion' : 'points behind'}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[20px] font-semibold tabular-nums text-white/85 leading-none">{remaining}</div>
            <div className="text-[10px] font-mono text-white/40 uppercase tracking-wider mt-1">games left</div>
          </div>
        </div>

        {/* Conference cutline strip — the two wild cards and the first team out. */}
        <div className="rounded-md border border-white/[0.05] divide-y divide-white/[0.04]">
          <CutlineRow row={wc1} label="Wild card 1" emphasis={us.abbr === wc1?.abbr} />
          <CutlineRow row={wc2} label="Wild card 2" emphasis={us.abbr === wc2?.abbr} highlightLine />
          <CutlineRow row={firstOut} label="1st out" emphasis={us.abbr === firstOut?.abbr} />
        </div>

        {/* PHI bullet line summarizing position */}
        <div className="text-[11px] font-mono text-white/55 leading-relaxed">
          {TEAM_ABBR} sits <span className="text-white/85 tabular-nums">#{us.confRank}</span> in the East
          {inDivisionTop3 ? ' inside the Metro top 3' : ' outside the Metro top 3'}
          {isIn
            ? `, ${gap} pts ahead of the first team out with ${remaining} games to play.`
            : target
              ? `, ${gap} pts out of a playoff spot with ${remaining} games to play.`
              : '.'}
        </div>
      </div>
    </Section>
  );
};

const CutlineRow = ({ row, label, emphasis, highlightLine }) => {
  if (!row) return (
    <div className="px-3 py-2 flex items-center justify-between text-[11px] font-mono text-white/30">
      <span>{label}</span><span>—</span>
    </div>
  );
  const isUs = row.abbr === TEAM_ABBR;
  return (
    <div className={cx(
      'px-3 py-2 flex items-center gap-3',
      emphasis && 'bg-white/[0.02]',
      isUs && 'bg-[var(--team-primary)]/[0.06]',
      highlightLine && 'border-y border-amber-500/20',
    )}>
      <span className="text-[10px] font-mono text-white/35 uppercase tracking-wider w-32 shrink-0">{label}</span>
      <TeamLogo abbr={row.abbr} size={18} />
      <span className={cx('text-[12px] flex-1 truncate', isUs ? 'text-[var(--team-accent)] font-semibold' : 'text-white/85')}>
        {row.team}
      </span>
      <span className="text-[11px] font-mono tabular-nums text-white/55 shrink-0">{recordStr(row)}</span>
      <span className="text-[12px] font-mono font-semibold tabular-nums text-white/85 shrink-0 w-8 text-right">{row.pts}</span>
    </div>
  );
};
