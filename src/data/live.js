// Facts refreshed by scripts/nightly.mjs. Do not edit live.json by hand.
import data from './live.json';

export const LIVE = data;
// Fallbacks are the league averages on Dec 21, 2026.
export const LEAGUE_SV = data.league?.svPct ?? 0.892;
export const LEAGUE_GAA = data.league?.gaa ?? 2.95;
export const LEAGUE_SH = data.league?.shPct ?? 0.114;
