import { cx, TEAM_ABBR, OPP_FULL } from '../config.js';
import { gameVerdict } from '../lib/verdict.js';
import { Section } from './primitives.jsx';

const signed = (v) => `${v > 0 ? '+' : ''}${v.toFixed(1)}`;

// Plain-English "why they won or lost" for a finished game.
export const GameVerdict = ({ game, recap, xg }) => {
  const name = (OPP_FULL[TEAM_ABBR] || TEAM_ABBR).split(' ').pop();
  const v = gameVerdict({
    us: game.score.us, them: game.score.them, xgUs: xg.us, xgThem: xg.them,
    shootout: game.periodDescriptor?.periodType === 'SO',
  }, `The ${name}`);
  if (!v) return recap ? <p className="text-[13px] text-white/70 leading-relaxed px-1">{recap}</p> : null;
  return (
    <Section title={game.score.us > game.score.them ? 'Why They Won' : 'Why They Lost'}>
      <div className="px-4 py-4 space-y-4">
        <div>
          <p className="text-[15px] font-medium text-white/90 leading-snug">{v.headline}</p>
          {recap && <p className="mt-1 text-[12px] text-white/60 leading-relaxed">{recap}</p>}
        </div>
        <div className="grid sm:grid-cols-3 gap-2.5">
          {v.parts.map((p) => (
            <div key={p.key} className="rounded-md border border-white/[0.08] bg-white/[0.02] px-3 py-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[12px] text-white/80">{p.label}</span>
                <span className={cx('text-[16px] font-semibold tabular-nums', p.value >= 0.5 ? 'text-emerald-400' : p.value <= -0.5 ? 'text-red-400' : 'text-white/70')}>{signed(p.value)}</span>
              </div>
              <p className="mt-1 text-[11px] text-white/60 leading-relaxed">{p.text}</p>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-white/50 leading-relaxed">
          Each number is in goals. Together they add up to the final margin{v.diff === 0 ? ', which is zero because a shootout game was tied through overtime' : ''}. Based on expected goals, which rate each shot by how often shots like it go in.
        </p>
      </div>
    </Section>
  );
};
