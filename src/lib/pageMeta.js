// Title and description for every page. Used in the browser (App.jsx), for
// crawlers (middleware.js) and for the sitemap (api/sitemap.js).
// The bare domains redirect to www, so canonical links must use www.
export const SITES = {
  team: { brand: 'flyers.fan', url: 'https://www.flyers.fan', who: 'Philadelphia Flyers', short: 'Flyers' },
  league: { brand: 'scumbag.hockey', url: 'https://www.scumbag.hockey', who: 'NHL', short: 'NHL' },
};
export const siteFor = (host) => (/(^|\.)scumbag\.hockey$/.test((host || '').toLowerCase()) ? SITES.league : SITES.team);

const PAGES = {
  dashboard: ['Live Stats, Scores & Standings', 'Live {who} stats, scores, schedule and standings, with plain-English explanations of why games are won and lost.'],
  verdicts: ['Game Verdicts: Why They Won or Lost', 'Why the {short} won or lost every game this season, in plain English: scoring chances, finishing and goaltending.'],
  game: ['Game Tape: Latest Game', 'Shot map, expected goals, line combinations and the verdict from the latest {short} game.'],
  schedule: ['Schedule & Results', '{who} schedule, results, rest days and travel miles.'],
  standings: ['Standings', 'Current NHL standings with points percentage, goal difference and tiebreakers.'],
  playoffs: ['Playoffs', 'NHL playoff bracket and series results.'],
  roster: ['Roster, Contracts & Cap Hits', '{who} roster, scoring leaders, contracts and salary cap.'],
  goalies: ['Goalie Stats', '{who} goalie stats: save percentage, goals-against average and recent form.'],
  compare: ['Compare Players', 'Compare NHL players side by side.'],
  analytics: ['Advanced Stats Explained', '{who} advanced stats with league averages and plain-English explanations: expected goals, finishing, goaltending and line results.'],
  trends: ['Season Trends', '{who} season trends: scoring, goals against, special teams and monthly results.'],
  forecast: ['Playoff Odds', '{who} playoff odds from thousands of simulated seasons.'],
  coaches: ['NHL Coaches', 'Current NHL head coaches.'],
  draft: ['Draft Rankings', 'NHL draft prospect rankings.'],
  records: ['Franchise Records', '{who} franchise records and history.'],
  definitions: ['Hockey Stats Explained', 'What hockey stats like xG, Corsi, GSAx and save percentage mean, in plain English.'],
};
export const PAGE_IDS = Object.keys(PAGES);

export function pageMeta(page, site = SITES.team) {
  const [title, desc] = PAGES[page] || PAGES.dashboard;
  const fill = (s) => s.replaceAll('{who}', site.who).replaceAll('{short}', site.short);
  const name = page === 'dashboard' || ['schedule', 'roster', 'goalies', 'trends', 'forecast', 'analytics', 'verdicts'].includes(page) ? `${site.who} ` : '';
  return { title: `${name}${fill(title)} | ${site.brand}`, desc: fill(desc) };
}
