import React, { useMemo, useState } from 'react';

const ECONOMY_FILTERS = [
  { key: 'all', label: 'Усі раунди' },
  { key: 'fullbuy', label: 'Full Buy (Збройові)' },
  { key: 'force_eco', label: 'Force / Eco' },
  { key: 'pistol', label: 'Пістолетні' },
];

function getMetricTone(metric, value) {
  if (metric === 'kd') {
    if (value >= 1.2) return 'good';
    if (value >= 0.95) return 'neutral';
    return 'danger';
  }
  if (metric === 'adr') {
    if (value >= 85) return 'good';
    if (value >= 70) return 'neutral';
    return 'danger';
  }
  if (metric === 'hs') {
    if (value >= 50) return 'good';
    if (value >= 35) return 'neutral';
    return 'warning';
  }
  if (metric === 'kpr') {
    if (value >= 0.8) return 'good';
    if (value >= 0.65) return 'neutral';
    return 'danger';
  }
  if (metric === 'winrate') {
    if (value >= 55) return 'good';
    if (value >= 45) return 'neutral';
    return 'danger';
  }
  return 'neutral';
}

function normalizeBuyType(round) {
  if (round.buyType) return round.buyType;
  if (round.roundNumber === 1 || round.roundNumber === 13) return 'Pistol';
  return 'FullBuy';
}

function matchesEconomyFilter(round, filterKey) {
  if (filterKey === 'all') return true;
  const bt = normalizeBuyType(round).toLowerCase();
  if (filterKey === 'fullbuy') return bt === 'fullbuy';
  if (filterKey === 'force_eco') return bt === 'force' || bt === 'eco';
  if (filterKey === 'pistol') return bt === 'pistol';
  return true;
}

export default function MetricCards({ data, isMockMode }) {
  const { summary, playerName, mapName, teamScore, opponentScore, totalRounds, steamId, rounds = [] } = data;
  const [economyFilter, setEconomyFilter] = useState('all');

  const isWin = teamScore > opponentScore;
  const isDraw = teamScore === opponentScore;

  const filterCounts = useMemo(() => {
    const counts = { all: rounds.length, fullbuy: 0, force_eco: 0, pistol: 0 };
    for (const r of rounds) {
      const bt = normalizeBuyType(r).toLowerCase();
      if (bt === 'fullbuy') counts.fullbuy++;
      else if (bt === 'force' || bt === 'eco') counts.force_eco++;
      else if (bt === 'pistol') counts.pistol++;
    }
    return counts;
  }, [rounds]);

  const computed = useMemo(() => {
    if (economyFilter === 'all' || rounds.length === 0) {
      const rCount = Math.max(totalRounds || rounds.length, 1);
      const wins = rounds.length > 0 ? rounds.filter((r) => r.won ?? r.result === 'Win').length : teamScore;
      const kpr = summary.kills / rCount;
      const winrate = (wins / rCount) * 100;
      return {
        roundsCount: totalRounds || rounds.length,
        kills: summary.kills,
        deaths: summary.deaths,
        assists: summary.assists,
        headshots: summary.headshots,
        damage: summary.totalDamage,
        kdRatio: summary.kdRatio,
        adr: summary.adr,
        hsPct: summary.headshotPercentage,
        kpr,
        winrate,
        wins,
        openKills: summary.openKills,
        openDeaths: summary.openDeaths,
      };
    }

    const filtered = rounds.filter((r) => matchesEconomyFilter(r, economyFilter));
    const rCount = filtered.length;
    if (rCount === 0) {
      return {
        roundsCount: 0,
        kills: 0,
        deaths: 0,
        assists: 0,
        headshots: 0,
        damage: 0,
        kdRatio: 0,
        adr: 0,
        hsPct: 0,
        kpr: 0,
        winrate: 0,
        wins: 0,
        openKills: 0,
        openDeaths: 0,
      };
    }

    let kills = 0;
    let deaths = 0;
    let assists = 0;
    let headshots = 0;
    let damage = 0;
    let wins = 0;
    let openKills = 0;
    let openDeaths = 0;

    for (const r of filtered) {
      kills += r.kills || 0;
      deaths += r.deaths ?? (r.died ? 1 : 0);
      assists += r.assists || 0;
      const roundHs =
        r.headshots != null
          ? r.headshots
          : (r.events || []).filter((e) => e.type === 'Kill' && e.headshot).length;
      headshots += roundHs;
      damage += r.damage || 0;
      if (r.won ?? r.result === 'Win') wins++;
      if (r.isOpenKill) openKills++;
      if (r.isOpenDeath) openDeaths++;
    }

    const kdRatio = deaths > 0 ? kills / deaths : kills;
    const adr = damage / rCount;
    const hsPct = kills > 0 ? (headshots * 100) / kills : 0;
    const kpr = kills / rCount;
    const winrate = (wins * 100) / rCount;

    return {
      roundsCount: rCount,
      kills,
      deaths,
      assists,
      headshots,
      damage,
      kdRatio,
      adr,
      hsPct,
      kpr,
      winrate,
      wins,
      openKills,
      openDeaths,
    };
  }, [economyFilter, rounds, summary, totalRounds, teamScore]);

  const hasRounds = computed.roundsCount > 0;
  const openTotal = computed.openKills + computed.openDeaths;

  const cards = [
    {
      label: 'K/D Ratio',
      value: hasRounds ? computed.kdRatio.toFixed(2) : '—',
      sub: `${computed.kills} K / ${computed.deaths} D / ${computed.assists} A`,
      tone: hasRounds ? getMetricTone('kd', computed.kdRatio) : 'neutral',
    },
    {
      label: 'ADR',
      value: hasRounds ? computed.adr.toFixed(1) : '—',
      sub: `${computed.damage.toLocaleString('uk-UA')} шкоди за ${computed.roundsCount} раундів`,
      tone: hasRounds ? getMetricTone('adr', computed.adr) : 'neutral',
    },
    {
      label: 'Headshot %',
      value: computed.kills > 0 ? `${computed.hsPct.toFixed(1)}%` : '—',
      sub: `${computed.headshots} із ${computed.kills} кілів у голову`,
      tone: computed.kills > 0 ? getMetricTone('hs', computed.hsPct) : 'neutral',
    },
    {
      label: 'KPR',
      value: hasRounds ? computed.kpr.toFixed(2) : '—',
      sub: `Кілів за раунд · Open: +${computed.openKills} / -${computed.openDeaths}`,
      tone: hasRounds ? getMetricTone('kpr', computed.kpr) : 'neutral',
    },
    {
      label: 'Winrate',
      value: hasRounds ? `${computed.winrate.toFixed(0)}%` : '—',
      sub:
        openTotal > 0
          ? `${computed.wins} із ${computed.roundsCount} раундів виграно`
          : `${computed.wins} перемог у ${computed.roundsCount} раундах`,
      tone: hasRounds ? getMetricTone('winrate', computed.winrate) : 'neutral',
    },
  ];

  const activeFilterLabel = ECONOMY_FILTERS.find((f) => f.key === economyFilter)?.label || 'Усі раунди';

  return (
    <div className="metrics-wrapper">
      <div className="match-banner">
        <div className="match-identity">
          <div className="player-badge">{playerName?.slice(0, 2).toUpperCase() || 'CS'}</div>
          <div>
            <div className="match-player-row">
              <h2 className="player-name">{playerName || 'Невідомий гравець'}</h2>
              {isMockMode && <span className="pill pill-amber">MOCK DATA</span>}
            </div>
            <div className="match-meta mono">
              <span>SteamID64: {steamId}</span>
              <span className="meta-dot">•</span>
              <span>Мапа: {mapName || 'Unknown'}</span>
              <span className="meta-dot">•</span>
              <span>Раундів: {totalRounds}</span>
            </div>
          </div>
        </div>

        <div className="match-score-group">
          <div className={`score-pill ${isDraw ? 'draw' : isWin ? 'win' : 'loss'}`}>
            <span className="score-label">{isDraw ? 'НІЧИЯ' : isWin ? 'ПЕРЕМОГА' : 'ПОРАЗКА'}</span>
            <span className="score-value mono">
              {teamScore} : {opponentScore}
            </span>
          </div>

          <div className="early-death-chip" title="Смерті в перші 25 секунд після завершення freeze time">
            <span className="early-dot" />
            <span>
              Ранні смерті (&lt;25с): <strong className="mono">{summary.earlyDeathsCount}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Economy Buy-Type Quick Filter */}
      {rounds.length > 0 && (
        <div className="economy-filter-bar">
          <div className="economy-filter-title">
            <span className="economy-filter-label">Фільтр економіки раундів:</span>
            {economyFilter !== 'all' && (
              <span className="pill pill-crimson mono">
                {activeFilterLabel} · {computed.roundsCount} р.
              </span>
            )}
          </div>
          <div className="filter-tabs economy-tabs" role="tablist" aria-label="Фільтр економіки раундів">
            {ECONOMY_FILTERS.map((f) => {
              const count = filterCounts[f.key] ?? 0;
              return (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={economyFilter === f.key}
                  className={`filter-tab ${economyFilter === f.key ? 'active' : ''}`}
                  onClick={() => setEconomyFilter(f.key)}
                  disabled={f.key !== 'all' && count === 0}
                >
                  {f.label} <span className="mono">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="kpi-grid kpi-grid-5">
        {cards.map((card) => (
          <article key={card.label} className={`kpi-card tone-${card.tone}`}>
            <div className="kpi-top">
              <span className="kpi-label">{card.label}</span>
              <span className={`kpi-indicator tone-${card.tone}`} />
            </div>
            <div className="kpi-value mono">{card.value}</div>
            <div className="kpi-sub">{card.sub}</div>
          </article>
        ))}
      </div>
    </div>
  );
}
