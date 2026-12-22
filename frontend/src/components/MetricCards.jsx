import React, { useEffect, useMemo, useState } from 'react';

const ECONOMY_FILTERS = [
  { key: 'all', label: 'Усі раунди' },
  { key: 'fullbuy', label: 'Full Buy (Збройові)' },
  { key: 'force_eco', label: 'Force / Eco' },
  { key: 'pistol', label: 'Пістолетні' },
];

function getMetricTone(metric, value) {
  if (metric === 'kd') {
    if (value >= 1.2) return 'good';
    if (value < 0.9) return 'danger';
    return 'neutral';
  }
  if (metric === 'adr') {
    if (value >= 80) return 'good';
    if (value < 68) return 'danger';
    return 'neutral';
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

export default function MetricCards({ data }) {
  const { summary = {}, teamScore = 0, totalRounds = 0, rounds = [] } = data || {};
  const [economyFilter, setEconomyFilter] = useState('all');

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

  useEffect(() => {
    setEconomyFilter('all');
  }, [data?.filePath, data?.steamId]);

  useEffect(() => {
    if (economyFilter !== 'all' && (filterCounts[economyFilter] ?? 0) === 0) {
      setEconomyFilter('all');
    }
  }, [economyFilter, filterCounts]);

  const computed = useMemo(() => {
    if (economyFilter === 'all' || rounds.length === 0) {
      const rCount = Math.max(totalRounds || rounds.length, 1);
      const roundWins = rounds.filter((r) => r.won ?? r.result === 'Win').length;
      const wins =
        rounds.length > 0
          ? typeof teamScore === 'number' && teamScore >= 0 && teamScore <= rCount
            ? teamScore
            : roundWins
          : teamScore;
      const kills = summary.kills ?? 0;
      const kpr = kills / rCount;
      const winrate = (wins / rCount) * 100;
      return {
        roundsCount: totalRounds || rounds.length,
        kills,
        deaths: summary.deaths ?? 0,
        assists: summary.assists ?? 0,
        headshots: summary.headshots ?? 0,
        damage: summary.totalDamage ?? 0,
        kdRatio: summary.kdRatio ?? 0,
        adr: summary.adr ?? 0,
        hsPct: summary.headshotPercentage ?? 0,
        kpr,
        winrate,
        wins,
        openKills: summary.openKills ?? 0,
        openDeaths: summary.openDeaths ?? 0,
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
      value: hasRounds ? (computed.kdRatio ?? 0).toFixed(2) : '—',
      sub: `${computed.kills ?? 0} K / ${computed.deaths ?? 0} D / ${computed.assists ?? 0} A`,
      tone: hasRounds ? getMetricTone('kd', computed.kdRatio ?? 0) : 'neutral',
    },
    {
      label: 'ADR',
      value: hasRounds ? (computed.adr ?? 0).toFixed(1) : '—',
      sub: `${(computed.damage ?? 0).toLocaleString('uk-UA')} шкоди за ${computed.roundsCount ?? 0} раундів`,
      tone: hasRounds ? getMetricTone('adr', computed.adr ?? 0) : 'neutral',
    },
    {
      label: 'Headshot %',
      value: (computed.kills ?? 0) > 0 ? `${(computed.hsPct ?? 0).toFixed(1)}%` : '—',
      sub: `${computed.headshots ?? 0} із ${computed.kills ?? 0} кілів у голову`,
      tone: (computed.kills ?? 0) > 0 ? getMetricTone('hs', computed.hsPct ?? 0) : 'neutral',
    },
    {
      label: 'KPR',
      value: hasRounds ? (computed.kpr ?? 0).toFixed(2) : '—',
      sub: `Кілів за раунд · Open: +${computed.openKills ?? 0} / -${computed.openDeaths ?? 0}`,
      tone: hasRounds ? getMetricTone('kpr', computed.kpr ?? 0) : 'neutral',
    },
    {
      label: 'Winrate',
      value: hasRounds ? `${(computed.winrate ?? 0).toFixed(0)}%` : '—',
      sub:
        openTotal > 0
          ? `${computed.wins ?? 0} із ${computed.roundsCount ?? 0} раундів виграно`
          : `${computed.wins ?? 0} перемог у ${computed.roundsCount ?? 0} раундах`,
      tone: hasRounds ? getMetricTone('winrate', computed.winrate ?? 0) : 'neutral',
    },
  ];

  const activeFilterLabel = ECONOMY_FILTERS.find((f) => f.key === economyFilter)?.label || 'Усі раунди';

  return (
    <section className="panel metrics-panel" aria-label="Ключові метрики матчу">
      {/* Economy Buy-Type Quick Filter integrated inside KPI panel */}
      {rounds.length > 0 && (
        <div className="economy-filter-bar">
          <div className="economy-filter-title">
            <span className="economy-filter-label">Метрики за типом закупу</span>
            {economyFilter !== 'all' && (
              <span className="pill pill-muted mono">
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
            <div className="kpi-value display-font tabular">{card.value}</div>
            <div className="kpi-sub">{card.sub}</div>
          </article>
        ))}
      </div>
    </section>
  );
}
