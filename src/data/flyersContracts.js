// Flyers contracts, compiled by hand from team announcements and news reports.
// Every row has a source. Keyed by NHL player id.
//
//   capHit   — average annual value; null when no reliable figure was published
//   endYear  — summer the deal expires (2030 = runs through 2029–30)
//   clause   — only protection in force this season
//   next     — signed extension that starts when this deal ends
//
// When adding a player, use a team release or news story, not a cap-tracking
// site's compiled data, and record the link.

export const FLYERS_CONTRACTS_CHECKED = '2026-12-22';

const c = (id, name, pos, capHit, termYears, endYear, expiryStatus, source, extra = {}) => ({
  id, name, pos, capHit, aav: capHit, termYears, endYear, expiryStatus, source,
  totalValue: capHit != null ? capHit * termYears : null, ...extra,
});
const ELC = { contractType: 'ELC' };

export const FLYERS_CONTRACTS = [
  // Forwards
  c(8481533, 'Trevor Zegras', 'C', 9_125_000, 4, 2030, 'UFA', 'https://northeasttimes.com/2026/07/16/flyers-lock-up-trevor-zegras-with-four-year-36-5-million-extension/'),
  c(8478439, 'Travis Konecny', 'R', 8_750_000, 8, 2033, 'UFA', 'https://www.nhl.com/flyers/news/flyers-sign-forward-travis-konecny-to-an-eight-year-extension', { clauseType: 'NMC' }),
  c(8476461, 'Sean Couturier', 'C', 7_750_000, 8, 2030, 'UFA', 'https://www.nhl.com/news/sean-couturier-signs-8-year-deal-with-philadelphia-326027622', { clauseType: 'NMC' }),
  c(8480015, 'Owen Tippett', 'R', 6_200_000, 8, 2032, 'UFA', 'https://www.inquirer.com/flyers/owen-tippett-flyers-contract-signed-20240126.html'),
  c(8477989, 'Christian Dvorak', 'C', 5_150_000, 5, 2031, 'UFA', 'https://www.nhl.com/flyers/news/flyers-agree-to-terms-with-center-christian-dvorak-on-a-five-year-contract-extension', { clauseType: 'NTC' }),
  c(8480220, 'Noah Cates', 'L', 4_000_000, 4, 2029, 'UFA', 'https://www.nhl.com/flyers/news/flyers-re-sign-forward-noah-cates-to-a-four-year-contract'),
  c(8482159, 'Tyson Foerster', 'R', 3_750_000, 2, 2027, null, 'https://www.nhl.com/flyers/news/philadelphia-flyers-agree-to-terms-with-forward-tyson-foerster-on-an-eight-year-contract-extension', { next: { capHit: 7_100_000, termYears: 8, endYear: 2035, expiryStatus: 'UFA' } }),
  c(8478569, 'Noel Acciari', 'C', 2_800_000, 2, 2028, 'UFA', 'https://www.nhl.com/flyers/news/philadelphia-flyers-agree-to-terms-with-forward-noel-acciari-on-a-two-year-contract'),
  c(8478047, 'Michael Bunting', 'L', 1_200_000, 1, 2027, 'UFA', 'https://lastwordonsports.com/hockey/2026/10/06/michael-bunting-contract/'),
  c(8483733, 'Nikita Grebenkin', 'R', 1_100_000, 2, 2028, 'RFA', 'https://www.prohockeyrumors.com/2026/08/flyers-sign-nikita-grebenkin-to-two-year-deal.html'),
  c(8484387, 'Matvei Michkov', 'R', 950_000, 3, 2027, 'RFA', 'https://www.nhl.com/flyers/news/transaction-analysis-flyers-sign-michkov', ELC),
  c(8485406, 'Porter Martone', 'R', null, 3, 2028, 'RFA', 'https://www.nhl.com/flyers/news/flyers-sign-porter-martone-to-entry-level-contract', ELC),
  c(8483787, 'Cole Knuble', 'R', null, 2, 2028, 'RFA', 'https://www.nbcsportsphiladelphia.com/nhl/philadelphia-flyers/flyers-sign-prospect-cole-knuble-2-year-entry-level-contract/721451/', ELC),
  c(8484142, 'Denver Barkey', 'C', null, 3, null, 'RFA', 'https://www.nbcsportsphiladelphia.com/nhl/philadelphia-flyers/flyers-sign-prospect-denver-barkey-to-3-year-entry-level-contract/568512/', ELC),
  // Defense
  c(8482142, 'Jamie Drysdale', 'D', 6_500_000, 4, 2030, 'UFA', 'https://www.nhl.com/flyers/news/philadelphia-flyers-agree-to-terms-with-defenseman-jamie-drysdale-on-a-four-year-contract'),
  c(8477948, 'Travis Sanheim', 'D', 6_250_000, 8, 2031, 'UFA', 'https://www.nhl.com/news/flyers-sanheim-signs-eight-year-contract-336335168'),
  c(8481546, 'Cam York', 'D', 5_150_000, 5, 2030, 'UFA', 'https://www.nhl.com/flyers/news/philadelphia-flyers-agree-to-terms-with-defenseman-cam-york-on-a-five-year-contract'),
  c(8477499, 'Rasmus Ristolainen', 'D', 5_100_000, 5, 2027, 'UFA', 'https://www.nhl.com/flyers/news/flyers-re-sign-rasmus-ristolainen-to-five-year-extension-philadelphia--331665110'),
  c(8476372, 'Nick Seeler', 'D', 2_700_000, 4, 2028, 'UFA', 'https://www.nhl.com/news/nick-seeler-signs-four-year-contract-with-philadelphia-flyers'),
  c(8483460, 'David Jiricek', 'D', 1_500_000, 2, 2028, 'RFA', 'https://www.dailyfaceoff.com/news/philadelphia-flyers-david-jiricek-minnesota-wild-contract-extension-two-years-nhl-news-signings'),
  c(8481122, 'Simon Benoit', 'D', 1_350_000, 3, 2027, 'UFA', 'https://flyersnittygritty.com/all-you-need-to-know-about-newly-acquired-depth-defenseman-simon-benoit/'),
  c(8484148, 'Oliver Bonk', 'D', null, 3, 2028, 'RFA', 'https://www.nhl.com/flyers/news/transaction-analysis-explaining-bonk-s-entry-level-deal-345659582', ELC),
  // Goalies
  c(8479361, 'Joseph Woll', 'G', 3_666_667, 3, 2028, 'UFA', 'https://www.nbcsportsphiladelphia.com/nhl/philadelphia-flyers/flyers-acquire-backup-goalie-send-ersson-andrae-to-leafs/737535/', { totalValue: 11_000_000 }),
  c(8478435, 'Dan Vladar', 'G', 3_350_000, 2, 2027, null, 'https://www.nbcsportsphiladelphia.com/nhl/philadelphia-flyers/dan-vladar-signs-5-year-contract-extension-with-flyers/740031/', { next: { capHit: 5_500_000, termYears: 5, endYear: 2032, expiryStatus: 'UFA' } }),
  c(8482783, 'Aleksei Kolosov', 'G', 850_000, 1, 2027, null, 'https://www.cbsnews.com/philadelphia/news/aleksei-kolosov-flyers-contract-extension/'),
];
