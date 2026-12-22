// Plain-English explanations behind the stat tooltips (components/StatTip.jsx).
// The Analytics and report-card entries also feed the Definitions page.
// Formulas must match api/_lib/analytics.js and api/_lib/report.js.
//   desc: what it is, no jargon    read: how to tell good from bad
export const ANALYTICS_GLOSSARY = {
  xgPct: { term: 'Expected goals share', abbr: 'xG%', desc: 'Of all the scoring chances in a game, weighted by how dangerous they were, the share that belonged to this team.', read: 'Above 50% means they out-chanced the opponent. On a power play it should be far above 50%, on a penalty kill far below.' },
  xgf60: { term: 'Expected goals for per 60 minutes', abbr: 'xGF/60', desc: 'How many goals the team\'s chances would normally produce in 60 minutes of play. It measures chance creation, whether or not the puck went in.', read: 'Higher is better.' },
  xga60: { term: 'Expected goals against per 60 minutes', abbr: 'xGA/60', desc: 'How many goals the chances they give up would normally produce in 60 minutes. It measures team defense separately from the goalie.', read: 'Lower is better.' },
  shPct: { term: 'Shooting percentage', abbr: 'Sh%', desc: 'The share of shots on goal that went in.', read: 'Higher is better, but it swings with luck. Very high or very low numbers usually drift back toward average.' },
  svPct: { term: 'Save percentage', abbr: 'Sv%', desc: 'The share of shots on goal that were stopped. .900 means 90 saves on every 100 shots.', read: 'Higher is better. It doesn\'t account for how hard the shots were.' },
  finishing: { term: 'Finishing', abbr: 'Finishing / Fin', desc: 'Actual goals minus expected goals. It shows whether the team or player is scoring more or less than their chances usually produce.', read: '+5 means five more goals than expected. A minus means chances are being missed, or goalies are stealing them.' },
  goaltending: { term: 'Goaltending', abbr: 'Goaltending', desc: 'Goals the team was expected to allow minus goals it actually allowed.', read: 'Plus means the goalies are bailing the team out. Minus means they let in more than they should.' },
  diffs: { term: 'Goal difference vs expected', abbr: 'G diff / xG diff', desc: 'Goals scored minus goals allowed, next to what that number would be if every chance paid off at a normal rate.', read: 'If the first number is much lower than the second, results are worse than the play. Much higher, and they may be running hot.' },
  impact: { term: 'Impact', abbr: 'Impact', desc: 'How much better or worse the team\'s share of chances is with this player on the ice at 5-on-5, scaled up by how much they play.', read: 'Plus helps, minus hurts. Linemates and tough matchups affect it too.' },
  gp: { term: 'Games played', abbr: 'GP', desc: 'Games this player has appeared in this season.', read: 'Fewer games means the other numbers are less reliable.' },
  toi: { term: 'Time on ice', abbr: 'TOI', desc: 'Average minutes played per game, in all situations.', read: 'More minutes usually means more trust from the coach.' },
  gIxg: { term: 'Goals and individual expected goals', abbr: 'G · ixG', desc: 'Goals the player scored, then the goals a typical shooter would score on the same shots.', read: 'First number higher: finishing well. Second number higher: getting chances but not scoring.' },
  onXgPct: { term: 'On-ice expected goals share', abbr: 'xG% (player or line)', desc: 'While this player or group is on the ice at 5-on-5, the share of dangerous chances that go the team\'s way.', read: 'Above 50% means they get more than they give up. Here, 54% or more is green and 45% or less is red.' },
  rel: { term: 'Relative expected goals share', abbr: 'Rel', desc: 'The team\'s share of chances with this player on the ice minus its share when they\'re on the bench, at 5-on-5.', read: '+3 means the team\'s share is 3 percentage points better with them out there.' },
  gfga: { term: 'Goals for and against', abbr: 'GF-GA', desc: 'Goals scored by the team, then goals allowed, while this player or group was on the ice at 5-on-5.', read: 'First number higher is good, though a few bounces can swing it.' },
  min: { term: 'Minutes together', abbr: 'Min', desc: 'Total 5-on-5 minutes this group has played together this season.', read: 'Be careful with small numbers. Under 100 minutes is a small sample.' },
  cfPct: { term: 'Shot attempt share (Corsi)', abbr: 'CF%', desc: 'Of all shot attempts at 5-on-5, including misses and blocks, the share taken by this team while the group is on the ice. A stand-in for who has the puck.', read: 'Above 50% means they shoot more than they\'re shot at.' },
  gaXga: { term: 'Goals against and expected against', abbr: 'GA · xGA', desc: 'Goals the goalie allowed, then the goals expected from the shots they faced.', read: 'First number lower is good: they\'re stopping shots that usually go in.' },
  gsax: { term: 'Goals saved above expected', abbr: 'GSAx', desc: 'Expected goals against minus actual goals against. It credits goalies for the difficulty of the shots, which save percentage doesn\'t.', read: '+5 means five goals saved beyond what was expected. Minus means they allowed extra.' },
  gsaxRank: { term: 'League rank', abbr: 'League rank', desc: 'Where this goalie\'s GSAx ranks among NHL goalies with at least 10 games.', read: '#1 is best.' },
};

// Player report cards. All rates are per 60 minutes of ice time.
export const REPORT_GLOSSARY = {
  points60: { term: 'Points per 60 minutes', abbr: 'Points', desc: 'Goals plus assists for every 60 minutes on the ice, so players with different ice time can be compared fairly.', read: 'Higher is better.' },
  goals60: { term: 'Goals per 60 minutes', abbr: 'Goals', desc: 'Goals scored for every 60 minutes on the ice.', read: 'Higher is better.' },
  ixg60: { term: 'Expected goals per 60 minutes', abbr: 'Getting chances', desc: 'How many goals a typical shooter would score on this player\'s shots, per 60 minutes. It measures getting into good spots.', read: 'Higher is better, even when the puck isn\'t going in.' },
  finishing60: { term: 'Finishing per 60 minutes', abbr: 'Finishing', desc: 'Goals scored minus expected goals, per 60 minutes.', read: 'Plus means scoring more than the chances usually produce. It moves around a lot from season to season.' },
  onXga60: { term: 'Chances allowed per 60 minutes', abbr: 'Limiting chances', desc: 'Expected goals the team gives up at 5-on-5 while this player is on the ice, per 60 minutes.', read: 'A lower number is better, so a fuller bar means fewer chances allowed.' },
  gsax60: { term: 'Goals saved above expected per 60', abbr: 'Goals saved', desc: 'Goals stopped beyond what was expected from the shots faced, per 60 minutes.', read: 'Plus is better than expected, minus is worse.' },
  hdGsax60: { term: 'Saves on the toughest shots', abbr: 'Toughest shots', desc: 'Goals saved above expected on high-danger shots only, per 60 minutes.', read: 'Plus means they stop more of the hardest shots than expected.' },
};

// Everyday stats, for table headers. Definitions has its own longer entries.
const BASIC_GLOSSARY = {
  teamGp: { term: 'Games played', desc: 'Games the team has played so far.', read: 'Compare this before comparing points: a team with fewer games has more chances left.' },
  wins: { term: 'Wins', desc: 'Games won, including overtime and shootouts.', read: 'Each win is worth 2 points in the standings.' },
  losses: { term: 'Losses', desc: 'Games lost in regulation time.', read: 'Worth 0 points in the standings.' },
  otl: { term: 'Overtime losses', desc: 'Games lost in overtime or a shootout.', read: 'Worth 1 point in the standings.' },
  teamPts: { term: 'Standings points', desc: '2 for a win, 1 for an overtime or shootout loss.', read: 'Points decide who makes the playoffs.' },
  row: { term: 'Regulation and overtime wins', desc: 'Wins that didn\'t need a shootout.', read: 'Used to break ties in the standings.' },
  ptsPct: { term: 'Points percentage', desc: 'Points earned out of the most possible so far.', read: 'The fairest comparison when teams have played different numbers of games.' },
  goalDiff: { term: 'Goal difference', desc: 'Goals scored minus goals allowed.', read: 'Plus is good. Over a season it\'s a solid sign of how strong a team is.' },
  ptsShare: { term: 'Points share', desc: 'This team\'s points drawn as a bar against the leader in this table.', read: 'A full bar is the team with the most points.' },
  goals: { term: 'Goals', desc: 'Goals scored.', read: 'Shootout goals don\'t count.' },
  assists: { term: 'Assists', desc: 'Passes that led to a goal. Up to two players get one on each goal.', read: 'Higher is better.' },
  points: { term: 'Points', desc: 'Goals plus assists.', read: 'A point a game is star-level scoring.' },
  plusMinus: { term: 'Plus/minus', desc: 'Goals for minus goals against while the player is on the ice, leaving out power-play goals.', read: 'Plus is good, but it depends heavily on teammates.' },
  sog: { term: 'Shots on goal', desc: 'Shots that went in or would have without the goalie.', read: 'Misses and blocked shots don\'t count.' },
  pim: { term: 'Penalty minutes', desc: 'Total minutes of penalties.', read: 'A minor penalty is 2 minutes, a fight is 5.' },
  ppp: { term: 'Power-play points', desc: 'Goals and assists while the other team is short a player.', read: 'Higher is better.' },
  shifts: { term: 'Shifts', desc: 'Times the player came onto the ice in this game.', read: 'Most shifts last less than a minute.' },
  gameToi: { term: 'Time on ice', desc: 'Minutes and seconds played.', read: 'More ice time usually means more trust from the coach.' },
  atoi: { term: 'Average time on ice', desc: 'Average minutes and seconds played per game.', read: 'More ice time usually means more trust from the coach.' },
  gaa: { term: 'Goals-against average', desc: 'Goals allowed per 60 minutes played.', read: 'Lower is better. It depends on the defense as well as the goalie.' },
  shutouts: { term: 'Shutouts', desc: 'Games finished without allowing a goal.', read: 'Higher is better.' },
  sa: { term: 'Shots against', desc: 'Shots on goal the goalie faced.', read: 'A big number means a busy night.' },
  saves: { term: 'Saves', desc: 'Shots on goal the goalie stopped.', read: 'Compare it with shots against.' },
  ga: { term: 'Goals against', desc: 'Goals allowed.', read: 'Lower is better.' },
  gf: { term: 'Goals for', desc: 'Goals the team scored.', read: 'Higher is better.' },
  decision: { term: 'Decision', desc: 'Whether the goalie was credited with the win (W), loss (L) or overtime loss (O).', read: 'Blank means another goalie got the decision.' },
  winPct: { term: 'Win percentage', desc: 'Share of games won.', read: '50% means winning as often as not.' },
  qsPct: { term: 'Quality start percentage', desc: 'Share of games where the goalie\'s save percentage was at least league average.', read: 'Higher means more dependable from night to night.' },
  fcNow: { term: 'Points now', desc: 'Points in the standings today.', read: 'The starting point for the forecast.' },
  fcExp: { term: 'Expected final points', desc: 'Average point total at the end of the season across all the simulations.', read: 'Higher is better.' },
  fcDiv: { term: 'Chance to win the division', desc: 'Share of simulated seasons where this team finishes first in its division.', read: 'Shown as a percentage.' },
  fcTop3: { term: 'Chance of a top-three finish', desc: 'Share of simulated seasons where this team finishes in its division\'s top three.', read: 'The top three in each division make the playoffs.' },
  fcWc: { term: 'Chance of a wild card', desc: 'Share of simulated seasons where this team misses the top three but still gets one of the conference\'s two extra playoff spots.', read: 'The second way into the playoffs.' },
  fcPlayoff: { term: 'Chance to make the playoffs', desc: 'Share of simulated seasons where this team gets in, by either route.', read: 'Top-three chance plus wild-card chance.' },
  gameDiff: { term: 'Goal difference', desc: 'Our goals minus theirs in this game.', read: 'Plus is a win, minus is a loss.' },
  rest: { term: 'Rest', desc: 'Full days off before this game.', read: 'B2B means back-to-back: they also played the day before.' },
  travel: { term: 'Travel', desc: 'Straight-line miles from the last game\'s arena.', read: '1,500 miles or more is highlighted as a long trip.' },
  fatigue: { term: 'Fatigue', desc: 'A 1 to 5 score based on rest days and miles traveled.', read: '1 is fresh, 5 is a long trip with no day off. "3in4" means a third game in four nights.' },
};

export const STAT_GLOSSARY = { ...ANALYTICS_GLOSSARY, ...REPORT_GLOSSARY, ...BASIC_GLOSSARY };
