import { DollarSign, ExternalLink } from 'lucide-react';
import { cx, SEASON } from '../config.js';
import { getTeamContracts, findContract, capWagesUrl, fmtMillions, fmtCapPct, SALARY_CAP_CEILING } from '../data/playerContracts.js';
import { useTeam } from '../teamContext.jsx';

// Contract card on the Player Profile hero, with a link to where the terms
// were reported.
const seasonStart = Number(SEASON.slice(0, 4));

const Stat = ({ label, value, tone }) => (
  <div className="border border-white/[0.05] rounded bg-white/[0.02] px-2.5 py-2">
    <div className="text-[9px] font-mono text-white/40 uppercase tracking-wider">{label}</div>
    <div className={cx('text-[14px] font-mono tabular-nums mt-0.5 font-medium',
      tone === 'orange' ? 'text-[var(--team-accent)]'
      : tone === 'amber' ? 'text-amber-300'
      : tone === 'sky' ? 'text-sky-300'
      : 'text-white/85',
    )}>{value}</div>
  </div>
);

const CapWagesLink = ({ name }) => (name ? (
  <a href={capWagesUrl(name)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--team-accent)] hover:underline" title="See this contract on CapWages">
    See full details on CapWages <ExternalLink size={10} />
  </a>
) : null);

export const ContractPanel = ({ playerId, fullName }) => {
  const { teamAbbr } = useTeam();
  const found = findContract(getTeamContracts(teamAbbr), { id: playerId, name: fullName });
  // Ignore deals that ended before this season.
  const c = found && (found.endYear == null || found.endYear > seasonStart) ? found : null;

  return (
    <div className="border border-white/[0.08] bg-ink-panel/[0.60] rounded-md p-4">
      <div className="flex items-center gap-2 mb-3">
        <DollarSign size={12} className="text-white/55" />
        <span className="text-[10px] font-mono text-white/55 uppercase tracking-wider">Contract</span>
        {c?.source && (
          <a
            href={c.source}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto inline-flex items-center gap-1 text-[10px] font-mono text-white/45 hover:text-white"
            title="Where these terms were reported"
          >
            Source <ExternalLink size={9} />
          </a>
        )}
      </div>

      {c ? (
        <div className="space-y-2.5">
          {/* Headline AAV + cap-hit % */}
          <div className="flex items-baseline gap-3">
            <span className="text-[28px] font-semibold tabular-nums tracking-tight text-[var(--team-accent)] leading-none">
              {c.capHit != null ? fmtMillions(c.capHit) : 'Entry-level'}
            </span>
            <span className="text-[11px] font-mono text-white/45">{c.capHit != null ? 'cap hit' : 'cap hit not confirmed'}</span>
            {c.capHit != null && (
              <span className="ml-auto text-[11px] font-mono text-white/55 tabular-nums">
                {fmtCapPct(c.capHit / SALARY_CAP_CEILING)} <span className="text-white/30">of cap</span>
              </span>
            )}
          </div>

          {(c.capHit == null || c.endYear == null) && <CapWagesLink name={fullName} />}

          {/* Term + years remaining */}
          <div className="grid grid-cols-2 gap-2">
            {c.termYears != null && (
              <Stat label="Term" value={`${c.termYears} yr${c.termYears === 1 ? '' : 's'}`} />
            )}
            {c.endYear != null && (
              <Stat label="Yrs Left" value={c.endYear - seasonStart} tone={c.endYear - seasonStart === 1 ? 'amber' : 'sky'} />
            )}
            {c.totalValue != null && (
              <Stat label="Total" value={fmtMillions(c.totalValue)} />
            )}
            {c.endYear != null && (
              <Stat label="Expires" value={`Summer ${c.endYear}`} />
            )}
          </div>

          {c.next && (
            <div className="text-[11px] font-mono text-white/60 leading-relaxed">
              Extension signed: {fmtMillions(c.next.capHit)} a year for {c.next.termYears} years, through summer {c.next.endYear}.
            </div>
          )}

          {/* Clauses + status row */}
          {(c.clauseType || c.expiryStatus || c.contractType) && (
            <div className="flex items-center flex-wrap gap-1.5 pt-2 border-t border-white/[0.05]">
              {c.contractType && (
                <span className="px-1.5 h-5 inline-flex items-center text-[9px] font-mono font-semibold uppercase tracking-wider rounded border border-white/[0.10] text-white/65">
                  {c.contractType}
                </span>
              )}
              {c.clauseType && (
                <span
                  title={c.clauseDetail || ''}
                  className={cx(
                    'px-1.5 h-5 inline-flex items-center text-[9px] font-mono font-semibold uppercase tracking-wider rounded border',
                    c.clauseType === 'NMC' ? 'border-amber-500/45 bg-amber-500/[0.10] text-amber-300'
                    : c.clauseType === 'NTC' ? 'border-orange-500/40 bg-orange-500/[0.08] text-orange-300'
                    : 'border-sky-400/40 bg-sky-400/[0.08] text-sky-300',
                  )}
                >
                  {c.clauseType}
                </span>
              )}
              {c.expiryStatus && (
                <span className="px-1.5 h-5 inline-flex items-center text-[9px] font-mono font-semibold uppercase tracking-wider rounded border border-white/[0.10] text-white/55">
                  → {c.expiryStatus}
                </span>
              )}
            </div>
          )}

        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="rounded bg-white/[0.02] border border-dashed border-white/[0.08] p-5 flex flex-col items-center justify-center gap-1.5 min-h-[100px]">
            <DollarSign size={18} className="text-white/25" />
            <span className="text-[11px] font-mono text-white/45">No contract on file</span>
          </div>
          <div className="text-[10px] font-mono text-white/40 leading-relaxed">
            We only list terms confirmed by a team announcement or news report.
          </div>
          <CapWagesLink name={fullName} />
        </div>
      )}
    </div>
  );
};

export { SALARY_CAP_CEILING };
