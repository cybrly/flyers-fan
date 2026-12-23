// Why a finished game went the way it did. The goal difference splits exactly
// into three parts:
//   chances      our xG - their xG
//   finishing    our goals - our xG
//   goaltending  their xG - their goals
const r1 = (v) => Math.round(v * 10) / 10;

/**
 * @param {object} g - { us, them, xgUs, xgThem, shootout } final score and xG
 * @returns {{ headline, parts: {key,label,value,text}[], diff } | null}
 */
export function gameVerdict({ us, them, xgUs, xgThem, shootout = false }, team = 'They') {
  if ([us, them, xgUs, xgThem].some((v) => !Number.isFinite(v)) || us === them || xgUs + xgThem === 0) return null;
  const won = us > them;
  // The shootout winner's extra goal isn't a real goal, so those games are ties.
  const gUs = shootout && won ? us - 1 : us;
  const gThem = shootout && !won ? them - 1 : them;
  const xu = r1(xgUs); const xt = r1(xgThem);
  const chances = r1(xu - xt); const finishing = r1(gUs - xu); const goaltending = r1(xt - gThem);

  const side = chances >= 0.5 ? 'more' : chances <= -0.5 ? 'fewer' : 'even';
  const parts = [
    { key: 'chances', label: 'Chances', value: chances, text: side === 'even' ? 'The scoring chances were about even.' : `They created ${side === 'more' ? 'better' : 'worse'} chances than the other team.` },
    { key: 'finishing', label: 'Finishing', value: finishing, text: Math.abs(finishing) < 0.5 ? 'They scored about as often as their chances deserved.' : `They scored ${finishing > 0 ? 'more' : 'less'} than their chances deserved.` },
    { key: 'goaltending', label: 'Goaltending', value: goaltending, text: Math.abs(goaltending) < 0.5 ? 'The goaltending was about average.' : `They allowed ${goaltending > 0 ? 'fewer' : 'more'} goals than the chances against them deserved.` },
  ];

  // The part that pushed hardest toward the actual result.
  const main = [...parts].sort((a, b) => (won ? b.value - a.value : a.value - b.value))[0].key;
  let headline;
  if (shootout) {
    headline = `${team} ${won ? 'won' : 'lost'} in a shootout after ${side === 'more' ? 'creating the better chances' : side === 'fewer' ? 'being outchanced' : 'an even game'}.`;
  } else if (won) {
    const how = main === 'chances' ? 'by creating the better chances' : main === 'finishing' ? 'on finishing' : 'on goaltending';
    headline = main !== 'chances' && side === 'fewer' ? `${team} were outchanced but won ${how}.` : `${team} won ${how}.`;
  } else {
    const how = main === 'finishing' ? 'on finishing' : 'on goaltending';
    if (main === 'chances') headline = `${team} lost because they were outchanced.`;
    else headline = side === 'more' ? `${team} had the better chances but lost ${how}.` : `${team} lost ${how}.`;
  }
  return { headline, parts, diff: gUs - gThem, cause: shootout ? 'shootout' : main };
}

// "Philadelphia Flyers" -> "Flyers", "Columbus Blue Jackets" -> "Blue Jackets".
export const nickname = (full) => full.match(/(Blue Jackets|Golden Knights|Maple Leafs|Red Wings)$/)?.[0] || full.split(' ').pop();

/** "Why the Flyers lost to the Blue Jackets, 4–3" (winner's score first). */
export const verdictTitle = ({ team, opp, us, them }) =>
  `Why the ${team} ${us > them ? 'beat' : 'lost to'} the ${opp}, ${Math.max(us, them)}–${Math.min(us, them)}`;

export const signedGoals = (v) => `${v > 0 ? '+' : ''}${v.toFixed(1)}`;

/** Ready-to-post text for social apps. */
export const verdictPost = ({ title, headline, parts }) =>
  `${title}:\n\n${headline}\n\n${parts.map((p) => `${p.label} ${signedGoals(p.value)}`).join(' · ')} (in goals)`;

// A verdict stays on the Dashboard until two days after the game (a Monday
// game moves on Wednesday, Eastern time), then lives in the season history.
export const DASHBOARD_DAYS = 2;
export const easternToday = (now = new Date()) => now.toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
export const onDashboard = (date, today = easternToday()) => (Date.parse(today) - Date.parse(date)) / 86400000 < DASHBOARD_DAYS;

/** Season totals: { wins, losses, won: {cause: n}, lost: {cause: n}, unlucky } */
export function verdictTally(list) {
  const t = { wins: 0, losses: 0, won: {}, lost: {}, unlucky: 0 };
  for (const v of list) {
    const side = v.won ? t.won : t.lost;
    if (v.won) t.wins++; else t.losses++;
    side[v.cause] = (side[v.cause] || 0) + 1;
    if (!v.won && v.parts.find((p) => p.key === 'chances').value >= 0.5) t.unlucky++;
  }
  return t;
}
