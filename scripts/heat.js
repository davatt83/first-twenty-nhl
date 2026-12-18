/* Descriptive first-period totals. Keep this independent of the pricing engine. */
const FirstTwentyHeat = (() => {
  const codes = new Set('ANA BOS BUF CAR CBJ CGY CHI COL DAL DET EDM FLA LAK MIN MTL NJD NSH NYI NYR OTT PHI PIT SEA SJS STL TBL TOR UTA VAN VGK WPG WSH'.split(' '));
  const validScore = x => Number.isInteger(x) && x >= 0 && x <= 20;
  const hit = g => g.hp1 + g.ap1 >= 2;
  function validDate(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const time = Date.parse(s);
    return Number.isFinite(time) && new Date(time).toISOString().slice(0,10) === s;
  }
  function eligible(games, code, venue, before) {
    const rows = [], seen = new Set();
    if (!codes.has(code) || !validDate(before) || !['all','home','away'].includes(venue)) return rows;
    for (const g of games) {
      if (!g || (g.home !== code && g.away !== code) || (venue !== 'all' && g[venue] !== code)) continue;
      if (!codes.has(g.home) || !codes.has(g.away) || g.away === g.home ||
          !validScore(g.hp1) || !validScore(g.ap1) || !validDate(g.date) ||
          g.date < '2026-09-29' || g.date >= '2027-07-01' || g.date >= before) continue;
      // Some verified early-season box scores have no NHL game ID.
      if ((g.gameId != null && !/^202602\d{4}$/.test(String(g.gameId))) ||
          (g.gameType != null && Number(g.gameType) !== 2)) continue;
      if (typeof g.id !== 'string' || !g.id.trim() || seen.has(g.id)) continue;
      seen.add(g.id);
      rows.push(g);
    }
    return rows.sort((a,b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  }
  function stats(games, code) {
    const n = games.length;
    let hits = 0, scored = 0, allowed = 0;
    for (const g of games) {
      if (hit(g)) hits++;
      scored += g.home === code ? g.hp1 : g.ap1;
      allowed += g.home === code ? g.ap1 : g.hp1;
    }
    return {games, n, hits, rate:n ? hits/n : null, gf:n ? scored/n : null, ga:n ? allowed/n : null};
  }
  function summarize(games, code) {
    return stats(eligible(games,code,'all','2027-07-01'),code);
  }
  function team(games, code, {before='2027-07-01',venue='all',window=10,since=''}={}) {
    const rows = eligible(games,code,venue,before);
    const size = [5,10,15,20].includes(Number(window)) ? Number(window) : 10;
    let split = Math.max(0,rows.length-size);
    if (since) {
      const start = validDate(since) ? rows.findIndex(g => g.date >= since) : -1;
      split = start < 0 ? rows.length : start;
    }
    const recent = stats(rows.slice(split),code);
    const earlier = stats(rows.slice(0,split),code);
    const delta = recent.n && earlier.n ? 100*(recent.rate-earlier.rate) : null;
    // The active streak may have begun before the requested window.
    let streak = 0;
    for (let i=rows.length-1; i>=0; --i) {
      const direction = hit(rows[i]) ? 1 : -1;
      if (streak * direction < 0) break;
      streak += direction;
    }
    return {code, recent, earlier, season:stats(rows,code), delta, streak};
  }
  function starter(game, code) {
    const side = game?.home === code ? 'home' : game?.away === code ? 'away' : null;
    const goalie = side && game?.starters?.[side];
    if (!Number.isSafeInteger(goalie?.id) || goalie.id <= 0 ||
        typeof goalie.name !== 'string' || !goalie.name.trim()) return null;
    return {id:goalie.id, name:goalie.name.trim()};
  }
  // Split the team's dates first, then compare like-for-like starts on each side.
  function byStarter(record, id) {
    const {code, recent, earlier} = record;
    const selected = g => starter(g,code)?.id === id;
    const others = g => !!starter(g,code) && !selected(g);
    return {
      recent:stats(recent.games.filter(selected),code),
      earlier:stats(earlier.games.filter(selected),code),
      otherRecent:stats(recent.games.filter(others),code),
      otherEarlier:stats(earlier.games.filter(others),code)
    };
  }
  return {team,summarize,starter,byStarter};
})();
