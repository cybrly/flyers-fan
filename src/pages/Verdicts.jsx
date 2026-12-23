import { Rss } from 'lucide-react';
import { OPP_FULL, TEAM_ABBR } from '../config.js';
import { Skeleton } from '../components/primitives.jsx';
import { VerdictCard, useVerdicts } from '../components/VerdictCard.jsx';

export const Verdicts = () => {
  const { list, failed } = useVerdicts(20);
  return (
    <div className="p-4 md:p-6 space-y-5 max-w-4xl">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-[20px] font-semibold tracking-tight">Game Verdicts</h1>
          <p className="text-[13px] text-white/60 mt-1">Why the {OPP_FULL[TEAM_ABBR] || TEAM_ABBR} won or lost, newest first.</p>
        </div>
        {TEAM_ABBR === 'PHI' && (
          <a href="/feed.xml" className="inline-flex items-center gap-1.5 text-[12px] text-white/60 hover:text-white"><Rss size={13} /> Follow by RSS</a>
        )}
      </div>
      <p className="text-[13px] text-white/60 leading-relaxed">
        Every final score splits into three parts, measured in goals. Chances: who created the better shots. Finishing: whether they scored more than those shots deserved. Goaltending: whether they allowed fewer than expected. The three add up to the final margin. Shootout games count as ties.
      </p>
      {failed && <p className="text-[13px] text-white/60">Verdicts aren't available right now. Try again in a minute.</p>}
      {!list && !failed && <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} height={96} />)}</div>}
      {list?.length === 0 && <p className="text-[13px] text-white/60">No finished games yet this season.</p>}
      <div className="space-y-3">{list?.map((v) => <VerdictCard key={v.id} v={v} />)}</div>
    </div>
  );
};
