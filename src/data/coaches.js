// NHL head coaches — 2026–27 season (verified Dec 2026).
//
// The public NHL API doesn't expose coach data directly (boxscore/right-rail
// includes coach name per game but no league-wide endpoint exists), so this
// is a manually curated table. Keep in mind coaching changes happen often
// mid-season; flag any stale entries via PR.
//
// Fields:
//   name        — current head coach
//   abbr        — team abbreviation (matches NHL API)
//   team        — full team name
//   hired       — year (or 'YYYY-MM') the current coach took the job
//   priorTeams  — short list of prior NHL head-coaching stints
//   highlight   — career notable: "Cup 2014" / "Calder 2018" / etc.
//   biography   — one-line career arc (player + coach mix)

export const COACHES = [
  { abbr: 'ANA', team: 'Anaheim Ducks',         name: 'Joel Quenneville',    hired: '2025', priorTeams: ['STL', 'COL', 'CHI', 'FLA'], highlight: 'Stanley Cup 2010 · 2013 · 2015', biography: 'Second-winningest coach in NHL history; back behind a bench to lead the Ducks\' young core.' },
  { abbr: 'BOS', team: 'Boston Bruins',         name: 'Marco Sturm',         hired: '2025', priorTeams: ['Ontario Reign (AHL)', 'GER national team'], biography: 'Ex-Bruins forward; Olympic silver as German HC.' },
  { abbr: 'BUF', team: 'Buffalo Sabres',        name: 'Lindy Ruff',          hired: '2024', priorTeams: ['BUF (1997–2013)', 'DAL', 'NJD'], highlight: 'Jack Adams 2006', biography: 'Returns to Buffalo after 10+ year exile; franchise wins leader.' },
  { abbr: 'CGY', team: 'Calgary Flames',        name: 'Ryan Huska',          hired: '2023', priorTeams: ['Stockton/Calgary AHL'], biography: 'Promoted from Flames assistant coach in June 2023.' },
  { abbr: 'CAR', team: 'Carolina Hurricanes',   name: "Rod Brind'Amour",     hired: '2018', priorTeams: [], highlight: 'Stanley Cup 2026 · Jack Adams 2021', biography: 'Captained Carolina to the 2006 Stanley Cup; first Hurricanes coach to win the Jack Adams.' },
  { abbr: 'CHI', team: 'Chicago Blackhawks',    name: 'Jeff Blashill',       hired: '2025', priorTeams: ['DET'], biography: 'Ex-Red Wings HC and Lightning assistant; leading the Bedard-era rebuild.' },
  { abbr: 'COL', team: 'Colorado Avalanche',    name: 'Jared Bednar',        hired: '2016', priorTeams: ['Lake Erie (AHL)'], highlight: 'Stanley Cup 2022', biography: 'AHL Calder Cup winner; fast-paced offensive system.' },
  { abbr: 'CBJ', team: 'Columbus Blue Jackets', name: 'Rick Bowness',        hired: '2026-01', priorTeams: ['WPG', 'DAL', 'PHX', 'NYI', 'OTT', 'BOS'], biography: 'Came out of retirement in January 2026 to replace Dean Evason.' },
  { abbr: 'DAL', team: 'Dallas Stars',          name: 'Glen Gulutzan',       hired: '2025', priorTeams: ['DAL (2011–13)', 'CGY (2016–18)'], highlight: '2nd stint with DAL', biography: 'Back in Dallas after seven seasons as an Edmonton assistant.' },
  { abbr: 'DET', team: 'Detroit Red Wings',     name: 'Todd McLellan',       hired: '2024-12', priorTeams: ['SJS', 'EDM', 'LAK'], biography: 'Took over mid-season for Lalonde; Cup Final assistant pedigree from Detroit.' },
  { abbr: 'EDM', team: 'Edmonton Oilers',       name: 'Mike Babcock',        hired: '2026', priorTeams: ['TOR', 'DET', 'ANA'], highlight: 'Stanley Cup 2008', biography: 'Returns to an NHL bench after replacing Knoblauch; Cup winner with Detroit.' },
  { abbr: 'FLA', team: 'Florida Panthers',      name: 'Paul Maurice',        hired: '2022', priorTeams: ['HAR/CAR', 'TOR', 'WPG'], highlight: 'Stanley Cup 2024 · 2025', biography: 'Veteran motivator; back-to-back Cup champion in his fourth NHL stop.' },
  { abbr: 'LAK', team: 'Los Angeles Kings',     name: 'Peter Laviolette',    hired: '2026', priorTeams: ['NYR', 'WSH', 'NSH', 'PHI', 'CAR', 'NYI'], highlight: 'Stanley Cup 2006', biography: 'Veteran bench boss hired after Hiller was fired in March 2026; ex-Flyers coach.' },
  { abbr: 'MIN', team: 'Minnesota Wild',        name: 'John Hynes',          hired: '2023', priorTeams: ['NJD', 'NSH'], biography: 'Defensively responsible coach; long college and AHL background.' },
  { abbr: 'MTL', team: 'Montreal Canadiens',    name: 'Martin St. Louis',    hired: '2022', priorTeams: [], highlight: 'Hart 2004 · Cup 2004 (player)', biography: 'Hall of Fame winger; first NHL head-coaching job.' },
  { abbr: 'NSH', team: 'Nashville Predators',   name: 'Andrew Brunette',     hired: '2023', priorTeams: ['FLA (interim)'], biography: 'Jack Adams runner-up with Florida; modern offensive system.' },
  { abbr: 'NJD', team: 'New Jersey Devils',     name: 'Sheldon Keefe',       hired: '2024', priorTeams: ['TOR'], biography: 'Hughes-era hire after Toronto; structured neutral-zone style.' },
  { abbr: 'NYI', team: 'New York Islanders',    name: 'Pete DeBoer',         hired: '2026-04', priorTeams: ['DAL', 'VGK', 'SJS', 'NJD', 'FLA'], biography: 'Replaced Patrick Roy late in 2025–26; deep-playoff résumé across four franchises.' },
  { abbr: 'NYR', team: 'New York Rangers',      name: 'Mike Sullivan',       hired: '2025', priorTeams: ['BOS', 'PIT'], highlight: 'Stanley Cup 2016 · 2017', biography: 'Two-time Cup winner taking over Broadway after Pittsburgh tenure.' },
  { abbr: 'OTT', team: 'Ottawa Senators',       name: 'Travis Green',        hired: '2024', priorTeams: ['VAN', 'NJD (interim)'], biography: 'Disciplined defensive structure; rebuild-to-contender mandate.' },
  { abbr: 'PHI', team: 'Philadelphia Flyers',   name: 'Rick Tocchet',        hired: '2025', priorTeams: ['TBL (interim)', 'PHX/ARI', 'VAN'], highlight: 'Jack Adams 2024 · Cup 1992 (player)', biography: 'Two-time Flyer as a player; brought back to lead the rebuild after winning Jack Adams with Vancouver.' },
  { abbr: 'PIT', team: 'Pittsburgh Penguins',   name: 'Dan Muse',            hired: '2025', priorTeams: ['Asst. NSH/NYR'], biography: 'First-time NHL HC; Crosby-era continuity hire.' },
  { abbr: 'SJS', team: 'San Jose Sharks',       name: 'Ryan Warsofsky',      hired: '2024', priorTeams: ['Chicago Wolves (AHL)'], biography: 'Promoted from Sharks assistant; previously won in the AHL with the Chicago Wolves.' },
  { abbr: 'SEA', team: 'Seattle Kraken',        name: 'Lane Lambert',        hired: '2025', priorTeams: ['NYI'], biography: 'Third head coach in Kraken history, hired in May 2025.' },
  { abbr: 'STL', team: 'St. Louis Blues',       name: 'Jim Montgomery',      hired: '2024-11', priorTeams: ['DAL', 'BOS'], biography: 'Took over mid-season for Bannister; offensive-system advocate.' },
  { abbr: 'TBL', team: 'Tampa Bay Lightning',   name: 'Jon Cooper',          hired: '2013', priorTeams: ['Norfolk/Syracuse (AHL)'], highlight: 'Stanley Cup 2020 · 2021', biography: 'Longest-tenured active HC; cornerstone of TBL dynasty era.' },
  { abbr: 'TOR', team: 'Toronto Maple Leafs',   name: 'Jim Hiller',          hired: '2026', priorTeams: ['LAK'], biography: 'Hired to replace Berube after the Leafs missed the 2026 playoffs.' },
  { abbr: 'UTA', team: 'Utah Mammoth',          name: 'André Tourigny',      hired: '2021', priorTeams: ['ARI'], biography: 'Brought to Utah from the Coyotes franchise relocation.' },
  { abbr: 'VAN', team: 'Vancouver Canucks',     name: 'Manny Malhotra',      hired: '2026', priorTeams: ['Abbotsford (AHL)'], biography: 'Former Canucks center promoted from the AHL for his first NHL head job.' },
  { abbr: 'VGK', team: 'Vegas Golden Knights',  name: 'Ryan Craig',          hired: '2026', priorTeams: ['Henderson (AHL)'], biography: 'Promoted from the Silver Knights; fifth head coach in franchise history.' },
  { abbr: 'WPG', team: 'Winnipeg Jets',         name: 'Scott Arniel',        hired: '2024', priorTeams: ['CBJ'], biography: 'Promoted from associate; built on Bowness-era foundation.' },
  { abbr: 'WSH', team: 'Washington Capitals',   name: 'Spencer Carbery',     hired: '2023', priorTeams: ['Asst. TOR'], highlight: 'Jack Adams 2025', biography: 'First NHL head-coaching job after two seasons as a Toronto assistant.' },
];

// Quick lookup by team abbreviation.
export const COACH_BY_TEAM = Object.fromEntries(COACHES.map((c) => [c.abbr, c]));
