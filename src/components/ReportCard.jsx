import { useEffect, useState } from 'react';
import { cx } from '../config.js';
import { Section } from './primitives.jsx';
import { StatTip } from './StatTip.jsx';
import { ShareButton } from './SharePanel.jsx';

const signed = (v, d) => `${v > 0 ? '+' : ''}${v.toFixed(d)}`;
const FORMAT = {
  rate: (v) => v.toFixed(2),
  signed: (v) => signed(v, 2),
  pct: (v) => `${(v * 100).toFixed(0)}%`,
  points: (v) => signed(v * 100, 0),
  sv: (v) => v.toFixed(3).replace(/^0/, ''),
};
const tone = (p) => (p >= 75 ? 'bg-emerald-400' : p <= 25 ? 'bg-red-400' : 'bg-white/50');

// How a player compares with everyone at the same position this season.
// Data: /api/analytics?player=. Hidden when there's nothing to compare
// (retired players, no games this season, or the feed is down).
export const ReportCard = ({ playerId }) => {
  const [report, setReport] = useState(null);
  useEffect(() => {
    let alive = true;
    fetch(`/api/analytics?player=${playerId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (alive && d?.metrics) setReport(d); })
      .catch(() => {});
    return () => { alive = false; };
  }, [playerId]);
  if (!report) return null;

  return (
    <Section
      branded
      title="Report Card"
      action={report.enough ? <ShareButton type="report" playerId={playerId} label="Copy image link" /> : null}
    >
      {!report.enough ? (
        <p className="p-4 text-[12px] text-white/60">Report cards start at {report.minGp} games. This player has {report.gp} so far.</p>
      ) : (
        <div className="px-4 py-4">
          <p className="text-[12px] text-white/60 mb-3">
            Compared with {report.peers} other NHL {report.group} who have played {report.minGp} or more games this season.
          </p>
          <div className="space-y-3">
            {report.metrics.map((m) => (
              <div key={m.key} className="grid grid-cols-[104px_1fr] sm:grid-cols-[130px_1fr_auto] items-center gap-x-3 gap-y-0.5">
                <span className="text-[11px] font-mono text-white/70">
                  <StatTip stat={m.key} className="text-left">{m.label}</StatTip>
                </span>
                <div className="h-2 rounded-full bg-white/[0.07] overflow-hidden" aria-hidden="true">
                  <div className={cx('h-full rounded-full', tone(m.percentile))} style={{ width: `${Math.max(2, m.percentile)}%` }} />
                </div>
                <span className="col-start-2 sm:col-start-3 sm:w-[190px] sm:text-right text-[11px] text-white/70 tabular-nums">
                  Better than {m.percentile}% <span className="text-white/50 font-mono">({FORMAT[m.format](m.value)})</span>
                </span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[11px] text-white/50">Data: MoneyPuck.com. Updated after games finish.</p>
        </div>
      )}
    </Section>
  );
};
