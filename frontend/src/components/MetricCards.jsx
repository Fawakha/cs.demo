import React from 'react';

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
  if (metric === 'open') {
    if (value >= 55) return 'good';
    if (value >= 45) return 'neutral';
    return 'danger';
  }
  return 'neutral';
}

export default function MetricCards({ data, isMockMode }) {
  const { summary, playerName, mapName, teamScore, opponentScore, totalRounds, steamId } = data;
  const openTotal = summary.openKills + summary.openDeaths;
  const isWin = teamScore > opponentScore;
  const isDraw = teamScore === opponentScore;

  const cards = [
    {
      label: 'K/D Ratio',
      value: summary.kdRatio.toFixed(2),
      sub: `${summary.kills} K / ${summary.deaths} D / ${summary.assists} A`,
      tone: getMetricTone('kd', summary.kdRatio),
    },
    {
      label: 'ADR',
      value: summary.adr.toFixed(1),
      sub: `${summary.totalDamage.toLocaleString('uk-UA')} шкоди за ${totalRounds} раундів`,
      tone: getMetricTone('adr', summary.adr),
    },
    {
      label: 'Headshot %',
      value: `${summary.headshotPercentage.toFixed(1)}%`,
      sub: `${summary.headshots} із ${summary.kills} кілів у голову`,
      tone: getMetricTone('hs', summary.headshotPercentage),
    },
    {
      label: 'Open Duels Winrate',
      value: openTotal > 0 ? `${summary.openDuelsWinrate.toFixed(1)}%` : '—',
      sub: `${summary.openKills} Open Kills · ${summary.openDeaths} Open Deaths`,
      tone: openTotal > 0 ? getMetricTone('open', summary.openDuelsWinrate) : 'neutral',
    },
  ];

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

      <div className="kpi-grid">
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
