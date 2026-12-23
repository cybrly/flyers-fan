import { useState } from 'react';
import { Rss } from 'lucide-react';
import { cx, OPP_FULL, SEASON_LABEL, TEAM_ABBR } from '../config.js';
import { Section, Skeleton } from '../components/primitives.jsx';
import { VerdictCard, useSeasonVerdicts } from '../components/VerdictCard.jsx';
import { onDashboard, verdictTally } from '../lib/verdict.js';

const monthName = (m) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const CAUSES = [['chances', 'Chances'], ['finishing', 'Finishing'], ['goaltending', 'Goaltending'], ['shootout', 'Shootout']];

const TallyRow = ({ label, counts, total, color }) => (
  <div>
    <div className="text-[12px] text-white/80">{total} {label}, decided by</div>
    <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
      {CAUSES.map(([key, name]) => (
        <div key={key} className="rounded-md border border-white/[0.08] bg-white/[0.02] px-3 py-2">
          <div className={cx('text-[18px] font-semibold tabular-nums', counts[key] ? color : 'text-white/50')}>{counts[key] || 0}</div>
          <div className="text-[11px] text-white/60">{name}</div>
        </div>
      ))}
    </div>
  </div>
);

// Every verdict this season. The newest game sits under "Latest" while it's
// also on the Dashboard, then drops into its month.
export const Verdicts = ({ schedule }) => {
  const [filter, setFilter] = useState('all');
  const finished = (schedule?.games || []).filter((g) => g.gameType !== 1 && g.date);
  const months = [...new Set(finished.map((g) => g.date.slice(0, 7)))].sort().reverse();
  const { list, failed } = useSeasonVerdicts(months.join(','));

  const latest = list?.[0] && onDashboard(list[0].date) ? list[0] : null;
  const shown = (list || []).filter((v) => v !== latest && (filter === 'all' || v.won === (filter === 'wins')));
  const tally = list?.length ? verdictTally(list) : null;
  const none = schedule?.games && months.length === 0;

  return (
    <div className="p-4 md:p-6 space-y-5 max-w-4xl">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-[20px] font-semibold tracking-tight">Game Verdicts</h1>
          <p className="text-[13px] text-white/60 mt-1">Why the {OPP_FULL[TEAM_ABBR] || TEAM_ABBR} won or lost every game in {SEASON_LABEL}.</p>
        </div>
        {TEAM_ABBR === 'PHI' && (
          <a href="/feed.xml" className="inline-flex items-center gap-1.5 text-[12px] text-white/60 hover:text-white"><Rss size={13} /> Follow by RSS</a>
        )}
      </div>

      {failed && <p className="text-[13px] text-amber-300">Some games couldn't be loaded, so this list and its totals may be incomplete. Try again in a minute.</p>}
      {none && <p className="text-[13px] text-white/60">No finished games yet this season.</p>}
      {!list && !none && <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} height={96} />)}</div>}

      {latest && (
        <div className="space-y-2">
          <h2 className="text-[14px] font-semibold text-white/85">Latest</h2>
          <VerdictCard v={latest} />
        </div>
      )}

      {tally && (
        <Section title="The Season So Far">
          <div className="p-4 space-y-4">
            <TallyRow label={tally.wins === 1 ? 'win' : 'wins'} total={tally.wins} counts={tally.won} color="text-emerald-400" />
            <TallyRow label={tally.losses === 1 ? 'loss' : 'losses'} total={tally.losses} counts={tally.lost} color="text-red-400" />
            {tally.unlucky > 0 && <p className="text-[13px] text-white/80">They had the better chances in {tally.unlucky} of their {tally.losses} losses.</p>}
            <p className="text-[12px] text-white/60 leading-relaxed">
              Chances: who created the better shots. Finishing: whether they scored more than those shots deserved. Goaltending: whether they allowed fewer goals than expected. The three are measured in goals and add up to the final margin. Shootout games count as ties.
            </p>
          </div>
        </Section>
      )}

      {tally && (
        <div className="flex gap-1.5" role="group" aria-label="Filter games">
          {[['all', 'All games'], ['wins', 'Wins'], ['losses', 'Losses']].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} className={cx('h-8 px-3 rounded-md border text-[12px] transition-colors', filter === id ? 'border-[var(--team-primary)]/50 text-[var(--team-accent)]' : 'border-white/10 text-white/60 hover:text-white')}>{label}</button>
          ))}
        </div>
      )}

      {months.map((m) => {
        const games = shown.filter((v) => v.date.startsWith(m));
        if (!games.length) return null;
        const wins = games.filter((v) => v.won).length;
        return (
          <section key={m} className="space-y-3">
            <h2 className="text-[14px] font-semibold text-white/85">
              {monthName(m)} {filter === 'all' && <span className="font-normal text-[12px] text-white/60">· {wins} {wins === 1 ? 'win' : 'wins'}, {games.length - wins} {games.length - wins === 1 ? 'loss' : 'losses'}</span>}
            </h2>
            {games.map((v) => <VerdictCard key={v.id} v={v} />)}
          </section>
        );
      })}
    </div>
  );
};
