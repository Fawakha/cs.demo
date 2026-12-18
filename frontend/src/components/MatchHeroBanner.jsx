import React, { useEffect, useRef, useState } from 'react';
import { MAP_RADAR_CONFIG } from './RadarMap.jsx';
import { exportMatchCardPng } from '../utils/matchCardExporter.js';

function normalizeMapKey(mapName) {
  if (!mapName) return '';
  return mapName.trim().toLowerCase().replace(/^maps[\\/]/, '').replace(/\.bsp$/, '');
}

export default function MatchHeroBanner({ data, isMockMode }) {
  const [isExporting, setIsExporting] = useState(false);
  const [exportDone, setExportDone] = useState(false);
  const exportDoneTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (exportDoneTimerRef.current) {
        clearTimeout(exportDoneTimerRef.current);
      }
    };
  }, []);

  if (!data) return null;

  const handleSharePng = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      await exportMatchCardPng(data);
      setExportDone(true);
      if (exportDoneTimerRef.current) {
        clearTimeout(exportDoneTimerRef.current);
      }
      exportDoneTimerRef.current = setTimeout(() => {
        setExportDone(false);
        exportDoneTimerRef.current = null;
      }, 2400);
    } finally {
      setIsExporting(false);
    }
  };

  const {
    summary = {},
    playerName,
    mapName,
    teamScore = 0,
    opponentScore = 0,
    totalRounds = 0,
    steamId,
    advancedAnalytics,
  } = data;

  const isWin = teamScore > opponentScore;
  const isDraw = teamScore === opponentScore;
  const statusKey = isDraw ? 'draw' : isWin ? 'win' : 'loss';
  const statusLabel = isDraw ? 'DRAW' : isWin ? 'VICTORY' : 'DEFEAT';

  const mapKey = normalizeMapKey(mapName);
  const mapConfig = MAP_RADAR_CONFIG[mapKey] || null;
  const mapLabel = mapConfig ? mapConfig.label : mapName || 'Unknown Map';
  const radarBgUrl = mapConfig ? `/radars/${mapKey}.png` : null;

  const kdRatio = summary.kdRatio ?? 0;
  const adr = summary.adr ?? 0;
  const kastPct = advancedAnalytics?.gameSenseAnalytics?.kastPercent;

  const kdTone = kdRatio >= 1.15 ? 'good' : kdRatio < 0.95 ? 'danger' : 'neutral';
  const adrTone = adr >= 85 ? 'good' : adr < 68 ? 'danger' : 'neutral';
  const kastTone =
    kastPct == null
      ? 'neutral'
      : kastPct >= 72
        ? 'good'
        : kastPct >= 60
          ? 'warning'
          : 'danger';

  return (
    <section
      className={`match-hero-banner hero-${statusKey}`}
      aria-label="Підсумок матчу"
    >
      {/* Blurred darkened map radar backdrop + dark esports gradient */}
      <div className="hero-bg-layer" aria-hidden="true">
        {radarBgUrl ? (
          <div
            className="hero-bg-radar"
            style={{ backgroundImage: `url(${radarBgUrl})` }}
          />
        ) : (
          <div className="hero-bg-grid" />
        )}
        <div className="hero-bg-gradient" />
      </div>

      <div className="hero-content">
        {/* Left: Player Identity & Meta */}
        <div className="hero-identity">
          <div className="hero-avatar display-font">
            {playerName?.slice(0, 2).toUpperCase() || 'CS'}
          </div>
          <div className="hero-identity-text">
            <div className="hero-player-row">
              <h2 className="hero-player-name">{playerName || 'Невідомий гравець'}</h2>
              {isMockMode && <span className="pill pill-amber">MOCK</span>}
            </div>
            <div className="hero-meta mono">
              <span>{steamId}</span>
              <span className="meta-dot">·</span>
              <span>{totalRounds} р.</span>
              {(summary.earlyDeathsCount ?? 0) > 0 && (
                <>
                  <span className="meta-dot">·</span>
                  <span
                    className="hero-early-inline"
                    title="Смерті в перші 25 секунд після завершення freeze time"
                  >
                    &lt;25с: {summary.earlyDeathsCount}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Center: VICTORY / DEFEAT + Big Chakra Petch Score + Map Name */}
        <div className="hero-center">
          <span className={`hero-result-badge badge-${statusKey} display-font`}>
            {statusLabel}
          </span>
          <div className="hero-score display-font tabular" aria-label={`Рахунок ${teamScore} до ${opponentScore}`}>
            <span className={`hero-score-num ${isWin ? 'is-win' : isDraw ? '' : 'is-loss'}`}>
              {teamScore}
            </span>
            <span className="hero-score-colon">:</span>
            <span className="hero-score-opp">{opponentScore}</span>
          </div>
          <div className="hero-map-row">
            <span className="hero-map-title display-font">{mapLabel}</span>
            {mapKey && <span className="hero-map-code mono">{mapKey}</span>}
          </div>
          <button
            type="button"
            className={`hero-share-btn display-font ${exportDone ? 'is-done' : ''}`}
            onClick={handleSharePng}
            disabled={isExporting}
            title="Зберегти кіберспортивну картку матчу (1200×630 PNG)"
          >
            <span aria-hidden="true">{exportDone ? '✓' : '⬇'}</span>
            <span role="status" aria-live="polite">
              {isExporting
                ? 'Генерація PNG...'
                : exportDone
                  ? 'Картку збережено!'
                  : 'Поділитися (PNG)'}
            </span>
          </button>
        </div>

        {/* Right: 3 Key Player Metrics (K/D, ADR, KAST%) */}
        <div className="hero-metrics">
          <div className={`hero-metric-tile tone-${kdTone}`}>
            <span className="hero-metric-label display-font">K/D</span>
            <strong className={`hero-metric-val display-font tabular tone-text-${kdTone}`}>
              {kdRatio.toFixed(2)}
            </strong>
            <span className="hero-metric-sub mono">
              {summary.kills ?? 0}/{summary.deaths ?? 0}
            </span>
          </div>

          <div className={`hero-metric-tile tone-${adrTone}`}>
            <span className="hero-metric-label display-font">ADR</span>
            <strong className={`hero-metric-val display-font tabular tone-text-${adrTone}`}>
              {adr.toFixed(1)}
            </strong>
            <span className="hero-metric-sub mono">
              HS {(summary.headshotPercentage ?? 0).toFixed(0)}%
            </span>
          </div>

          <div className={`hero-metric-tile tone-${kastTone}`}>
            <span className="hero-metric-label display-font">KAST%</span>
            <strong className={`hero-metric-val display-font tabular tone-text-${kastTone}`}>
              {kastPct != null ? `${kastPct.toFixed(1)}%` : '—'}
            </strong>
            <span className="hero-metric-sub mono">
              {advancedAnalytics?.gameSenseAnalytics?.kastRounds != null
                ? `${advancedAnalytics.gameSenseAnalytics.kastRounds}/${advancedAnalytics.gameSenseAnalytics.totalRounds || totalRounds} р.`
                : 'Стабільність'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
