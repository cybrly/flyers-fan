import { useState } from 'react';
import { cx, TEAM_ABBR, OPP_FULL } from '../config.js';
import { gameVerdict, nickname, signedGoals, verdictPost, verdictTitle } from '../lib/verdict.js';
import { useDocTitle } from '../lib/useDocTitle.js';
import { getHostMeta } from '../host.js';
import { Section } from './primitives.jsx';
import { ShareGameButton } from './ShareGame.jsx';

const BTN = 'inline-flex items-center h-7 px-2.5 border border-white/[0.08] hover:border-white/20 bg-white/[0.02] rounded-md text-[11px] font-mono text-white/65 hover:text-white transition-colors';

// Opens a pre-written post in the visitor's own account; nothing is sent
// until they press post.
const SharePost = ({ game, post }) => {
  const [copied, setCopied] = useState(false);
  const url = `${getHostMeta().url}game/${game.id}`;
  const full = `${post}\n\n${url}`;
  const copy = () => navigator.clipboard?.writeText(full).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }).catch(() => {});
  return (
    <div className="flex items-center flex-wrap gap-2">
      <a className={BTN} target="_blank" rel="noopener noreferrer" href={`https://x.com/intent/post?text=${encodeURIComponent(post)}&url=${encodeURIComponent(url)}`}>Post on X</a>
      <a className={BTN} target="_blank" rel="noopener noreferrer" href={`https://bsky.app/intent/compose?text=${encodeURIComponent(full)}`}>Post on Bluesky</a>
      <button type="button" className={BTN} onClick={copy}>{copied ? 'Copied' : 'Copy post'}</button>
      <ShareGameButton game={game} />
      <span className="text-[11px] text-white/50">Free to use anywhere with credit to {getHostMeta().brand}.</span>
    </div>
  );
};

// Plain-English "why they won or lost" for a finished game.
export const GameVerdict = ({ game, recap, xg }) => {
  const team = nickname(OPP_FULL[TEAM_ABBR] || TEAM_ABBR);
  const { us, them } = game.score;
  const v = gameVerdict({
    us, them, xgUs: xg.us, xgThem: xg.them,
    shootout: game.periodDescriptor?.periodType === 'SO',
  }, `The ${team}`);
  const title = v && verdictTitle({ team, opp: nickname(OPP_FULL[game.oppAbbr] || game.oppName || game.oppAbbr), us, them });
  useDocTitle(title);
  if (!v) return recap ? <p className="text-[13px] text-white/70 leading-relaxed px-1">{recap}</p> : null;
  return (
    <Section title={us > them ? 'Why They Won' : 'Why They Lost'}>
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
                <span className={cx('text-[16px] font-semibold tabular-nums', p.value >= 0.5 ? 'text-emerald-400' : p.value <= -0.5 ? 'text-red-400' : 'text-white/70')}>{signedGoals(p.value)}</span>
              </div>
              <p className="mt-1 text-[11px] text-white/60 leading-relaxed">{p.text}</p>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-white/50 leading-relaxed">
          Each number is in goals. Together they add up to the final margin{v.diff === 0 ? ', which is zero because a shootout game was tied through overtime' : ''}. Based on expected goals, which rate each shot by how often shots like it go in.
        </p>
        <SharePost game={game} post={verdictPost({ title, headline: v.headline, parts: v.parts })} />
      </div>
    </Section>
  );
};
