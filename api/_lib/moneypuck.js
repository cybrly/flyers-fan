// Shared MoneyPuck fetching for the edge functions. Files are kept in isolate
// memory for 30 minutes so cache misses don't each download them again.
const MP = 'https://moneypuck.com/moneypuck/playerData';
const HEADERS = { 'user-agent': 'flyers.fan analytics (+https://flyers.fan)' };
const MEM_TTL = 30 * 60 * 1000;
const memo = new Map(); // url -> { at, text }

async function getText(url) {
  const hit = memo.get(url);
  if (hit && Date.now() - hit.at < MEM_TTL) return hit.text;
  const r = await fetch(url, { headers: HEADERS });
  if (!r.ok) throw new Error(`MoneyPuck ${r.status} for ${url.replace(MP, '')}`);
  const text = await r.text();
  memo.set(url, { at: Date.now(), text });
  return text;
}

// MoneyPuck labels a season by its starting year (2026 = 2026-27).
// The new season's files appear in early October.
export const currentSeason = () => {
  const d = new Date();
  const y = d.getUTCFullYear();
  return d.getUTCMonth() >= 9 ? y : y - 1;
};

export const seasonFile = (season, name) => getText(`${MP}/seasonSummary/${season}/regular/${name}.csv`);
export const teamGames = (team) => getText(`${MP}/careers/gameByGame/regular/teams/${team}.csv`);
