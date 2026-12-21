// "This day in Flyers history" — curated milestones keyed by MM-DD so the
// Dashboard panel auto-rolls forever without code changes. Entries are
// public-record events: Stanley Cups, retired numbers, captaincy changes,
// notable trades, founder-era milestones. Keep it tight: 1–2 lines max
// per entry; the panel only shows the most notable when multiple match.
//
// Add new entries with the most-notable-first ordering within a date.

export const FLYERS_HISTORY = [
  // Cup wins + Finals appearances
  { md: '05-19', year: 1974, title: 'First Stanley Cup', detail: 'Flyers beat Bruins 1-0 in Game 6, becoming the first expansion team to win the Cup.' },
  { md: '05-27', year: 1975, title: 'Back-to-back Cups', detail: 'Flyers beat the Sabres 2-0 in Game 6 to repeat as Stanley Cup champions.' },
  { md: '05-24', year: 2010, title: 'Reach Stanley Cup Final', detail: 'Flyers beat Montreal 4-2 in Game 5 to reach the Final for the first time since 1997.' },
  { md: '06-09', year: 2010, title: 'Stanley Cup Final Game 6', detail: 'Patrick Kane wins the Cup for Chicago in OT; Flyers fall in 6.' },

  // Captaincy

  { md: '09-17', year: 2008, title: 'Mike Richards named captain', detail: 'Richards inherits the C from Jason Smith for the 2008–09 season.' },
  { md: '01-15', year: 2013, title: 'Claude Giroux named captain', detail: 'Giroux succeeds Chris Pronger to become the 19th captain in franchise history.' },
  { md: '02-14', year: 2024, title: 'Sean Couturier named captain', detail: 'Couturier becomes the 20th captain in franchise history.' },

  // Retired numbers
  { md: '11-15', year: 1984, title: '#16 Bobby Clarke retired', detail: 'Clarke’s number lifted to the rafters at the Spectrum.' },
  { md: '10-11', year: 1990, title: '#7 Bill Barber retired', detail: 'Barber’s number is raised at the Spectrum the same year he enters the Hall of Fame.' },
  { md: '10-11', year: 1979, title: '#1 Bernie Parent retired', detail: 'The two-time Conn Smythe winner has his number raised at the Spectrum.' },

  // Trades + signings
  { md: '06-30', year: 1992, title: 'Lindros awarded to the Flyers', detail: 'An arbitrator rules that Quebec’s trade with the Flyers stands, not its later deal with the Rangers.' },
  { md: '06-23', year: 2011, title: 'Richards and Carter traded', detail: 'The Flyers send Mike Richards to Los Angeles and Jeff Carter to Columbus on the same day.' },
  { md: '03-19', year: 2022, title: 'Giroux traded to Florida', detail: 'Giroux is dealt to the Panthers two days after his 1,000th game as a Flyer. Owen Tippett comes back in the deal.' },

  // On-ice events
  { md: '01-11', year: 1976, title: 'Flyers vs Red Army', detail: 'In one of the most famous exhibitions ever, the Flyers beat the Soviet Red Army team 4-1.' },
  { md: '05-06', year: 1976, title: 'Reggie Leach 5-goal playoff game', detail: 'Leach scores 5 goals in a 6-3 win over Boston, matching the NHL playoff record.' },
  { md: '05-03', year: 2008, title: 'Flyers eliminate Montreal', detail: 'A 6-4 win in Game 5 sends the Flyers to the conference final.' },
  { md: '01-02', year: 2012, title: 'Winter Classic at Citizens Bank Park', detail: 'Flyers fall to the Rangers 3-2 outdoors in Philadelphia.' },

  // Franchise milestones
  { md: '10-11', year: 1967, title: 'First game in franchise history', detail: 'The expansion Flyers open with a 5-1 loss to the Oakland Seals.' },
  { md: '09-24', year: 2018, title: 'Gritty introduced', detail: 'The googly-eyed orange mascot is unveiled and instantly becomes a viral sensation.' },
];

// Returns up to N entries that match today's MM-DD, sorted by year descending
// (most recent first). Returns an empty array on dates with no entries.
export function todaysHistory(now = new Date(), limit = 3) {
  const md = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return FLYERS_HISTORY
    .filter((e) => e.md === md)
    .sort((a, b) => b.year - a.year)
    .slice(0, limit);
}
