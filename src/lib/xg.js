// Expected goals (xG) model — logistic regression on shot location and type.
//
// NHL rink: 200 ft × 85 ft. Goals at x = ±89, y = 0. Fitted in December 2026
// on 16,011 unblocked, goalie-in-net shots from 195 games of the 2026–27
// season; on 65 held-out games it predicted 394 goals against 392 scored.
// This is the only xG model in the app: every panel must go through computeXG
// so the numbers on a page agree with each other.

const INTERCEPT = -0.433;
const COEFF_DISTANCE = -0.05496; // per foot
const COEFF_ANGLE = -0.01788;    // per degree off centre

// Log-odds adjustment by shot type; wrist shots are the baseline.
const SHOT_TYPE_ADJ = {
  'snap': 0.27, 'slap': 0.27,
  'tip-in': -0.88, 'deflected': -0.88, 'bat': -0.88,
  'backhand': -0.56, 'wrap-around': -0.56, 'poke': -0.56, 'between-legs': -0.56,
};

const EMPTY_NET_XG = 0.90;

function sigmoid(x) {
  return 1 / (1 + Math.exp(-x));
}

/**
 * Compute distance (ft) from shot coordinates to the nearest goal.
 * @param {number} x - shot x coordinate
 * @param {number} y - shot y coordinate
 * @returns {number} distance in feet
 */
export function shotDistance(x, y) {
  const goalX = x > 0 ? 89 : -89;
  const dx = goalX - x;
  return Math.sqrt(dx * dx + y * y);
}

/**
 * Compute shot angle (degrees) — how far off-center the shot is relative
 * to the goal line. 0° = straight on, 90° = along the boards.
 * @param {number} x - shot x coordinate
 * @param {number} y - shot y coordinate
 * @returns {number} angle in degrees
 */
export function shotAngle(x, y) {
  const goalX = x > 0 ? 89 : -89;
  const dx = Math.abs(goalX - x);
  return Math.abs(Math.atan2(Math.abs(y), dx) * 180 / Math.PI);
}

/**
 * Compute xG for a single unblocked shot.
 * @param {object} shot
 * @param {number} shot.x - x coordinate (null for shots the model skips)
 * @param {number} shot.y - y coordinate
 * @param {string} [shot.shotType] - NHL shot type string
 * @param {boolean} [shot.emptyNet] - true if the net was empty
 * @returns {number} xG probability (0–1)
 */
export function computeXG(shot) {
  if (shot.emptyNet) return EMPTY_NET_XG;
  if (shot.x == null || shot.y == null) return 0;
  const logOdds = INTERCEPT
    + COEFF_DISTANCE * shotDistance(shot.x, shot.y)
    + COEFF_ANGLE * shotAngle(shot.x, shot.y)
    + (SHOT_TYPE_ADJ[(shot.shotType || '').toLowerCase()] ?? 0);
  return sigmoid(logOdds);
}

/**
 * xG for a raw play-by-play entry. Blocked shots, shootout attempts and shots
 * from the shooter's own zone carry no xG.
 */
export function playXG(play) {
  const det = play?.details || {};
  if (play?.typeDescKey === 'blocked-shot' || play?.periodDescriptor?.periodType === 'SO') return 0;
  const emptyNet = play?.typeDescKey === 'goal' && det.goalieInNetId == null;
  const ownZone = det.zoneCode === 'D';
  return computeXG({ x: ownZone ? null : det.xCoord, y: ownZone ? null : det.yCoord, shotType: det.shotType, emptyNet });
}

/**
 * Sum xG for a list of shot events.
 * @param {object[]} events - shot events with x, y, shotType, emptyNet
 * @returns {number} total xG
 */
export function sumXG(events) {
  return events.reduce((sum, e) => sum + (e.xg ?? computeXG(e)), 0);
}

/**
 * Compute cumulative xG over a chronologically-sorted list of events.
 * Returns an array of { time, period, xg, cumXG, kind, team, us } objects
 * suitable for charting.
 *
 * @param {object[]} events - play-by-play events (chronological, oldest first)
 * @param {string} teamAbbr - our team abbreviation
 * @returns {{ us: object[], them: object[] }} cumulative xG series for each side
 */
export function cumulativeXG(events, teamAbbr = 'PHI') {
  const SHOT_KINDS = new Set(['shot-on-goal', 'goal', 'missed-shot']);
  const us = [];
  const them = [];
  let usCum = 0;
  let themCum = 0;

  for (const e of events) {
    if (!SHOT_KINDS.has(e.kind)) continue;
    const xg = e.xg ?? computeXG(e);
    if (e.us) {
      usCum += xg;
      us.push({ ...e, xg, cumXG: usCum });
    } else {
      themCum += xg;
      them.push({ ...e, xg, cumXG: themCum });
    }
  }

  return { us, them, totalUs: usCum, totalThem: themCum };
}

/**
 * Danger classification matching the existing adapters.js shotQuality()
 * but using the xG value for finer granularity.
 * @param {number} xg - expected goals value
 * @returns {'high'|'medium'|'low'} danger level
 */
export function dangerFromXG(xg) {
  if (xg >= 0.12) return 'high';
  if (xg >= 0.04) return 'medium';
  return 'low';
}
