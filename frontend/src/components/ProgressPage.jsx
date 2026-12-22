import React, { useEffect, useMemo, useState } from 'react';
import { deleteMatchHistoryItem, fetchMatchHistory } from '../api/demoApi.js';
import { MOCK_MATCH_HISTORY } from '../data/mockDemoData.js';
import { MAP_RADAR_CONFIG } from './RadarMap.jsx';

const TREND_METRICS = [
  { key: 'adr', label: 'ADR', unit: '', lowerIsBetter: false, decimals: 1, good: 85, warn: 68 },
  { key: 'kastPercent', label: 'KAST%', unit: '%', lowerIsBetter: false, decimals: 1, good: 72, warn: 60 },
  { key: 'counterStrafePercent', label: 'Counter-Strafe%', unit: '%', lowerIsBetter: false, decimals: 1, good: 80, warn: 65 },
  { key: 'positioningScore', label: 'Positioning', unit: '', lowerIsBetter: false, decimals: 0, good: 75, warn: 55 },
  { key: 'utilityScore', label: 'Utility', unit: '', lowerIsBetter: false, decimals: 0, good: 75, warn: 55 },
  { key: 'avgTimeToDamageMs', label: 'Time to Damage', unit: ' мс', lowerIsBetter: true, decimals: 0, good: 340, warn: 430 },
];

const MAP_SHORT_TAGS = {
  de_mirage: 'Mir',
  de_dust2: 'D2',
  de_inferno: 'Inf',
  de_ancient: 'Anc',
  de_anubis: 'Anu',
  de_nuke: 'Nuk',
  de_vertigo: 'Ver',
  de_overpass: 'Ovp',
  de_train: 'Trn',
};

function normalizeMapKey(mapName) {
  if (!mapName) return '';
  return mapName.trim().toLowerCase().replace(/^maps[\\/]/, '').replace(/\.bsp$/, '');
}

function formatMapLabel(mapName) {
  const key = normalizeMapKey(mapName);
  return MAP_RADAR_CONFIG[key]?.label || mapName || 'Unknown';
}

function formatMapShortTag(mapName) {
  const key = normalizeMapKey(mapName);
  if (MAP_SHORT_TAGS[key]) return MAP_SHORT_TAGS[key];
  const label = formatMapLabel(mapName);
  const cleaned = label.replace(/^(de|cs)_/i, '').replace(/[^a-zA-Z0-9]/g, '');
  return cleaned ? cleaned.slice(0, 3) : 'Map';
}

function getEntryPlayerKey(entry) {
  const steamId = String(entry?.steamId || '').trim();
  const playerName = String(entry?.playerName || '').trim();
  return steamId ? `sid:${steamId}` : `name:${playerName || 'Unknown'}`;
}

function formatDateShort(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit' });
}

function buildChartXLabels(series) {
  const dateCounts = new Map();
  const dateMaps = new Map();
  const dateMapCounts = new Map();

  const meta = series.map((entry) => {
    const dateStr = formatDateShort(entry.analyzedAtUtc);
    const mapKey = normalizeMapKey(entry.mapName) || 'unknown';
    const mapTag = formatMapShortTag(entry.mapName);
    const dmKey = `${dateStr}|${mapKey}`;

    dateCounts.set(dateStr, (dateCounts.get(dateStr) || 0) + 1);
    if (!dateMaps.has(dateStr)) {
      dateMaps.set(dateStr, new Set());
    }
    dateMaps.get(dateStr).add(mapKey);
    dateMapCounts.set(dmKey, (dateMapCounts.get(dmKey) || 0) + 1);

    return { dateStr, mapTag, dmKey };
  });

  const seenDate = new Map();
  const seenDateMap = new Map();

  return meta.map(({ dateStr, mapTag, dmKey }) => {
    if ((dateCounts.get(dateStr) || 0) <= 1) {
      return dateStr;
    }
    const distinctMapCount = dateMaps.get(dateStr)?.size || 0;
    if (distinctMapCount <= 1) {
      const n = (seenDate.get(dateStr) || 0) + 1;
      seenDate.set(dateStr, n);
      return `${dateStr} #${n}`;
    }
    if ((dateMapCounts.get(dmKey) || 0) <= 1) {
      return `${dateStr} ${mapTag}`;
    }
    const n = (seenDateMap.get(dmKey) || 0) + 1;
    seenDateMap.set(dmKey, n);
    return `${dateStr} ${mapTag}#${n}`;
  });
}

function formatDateFull(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function pluralMatchesUk(n) {
  const abs = Math.abs(Number(n) || 0);
  const mod100 = abs % 100;
  const mod10 = abs % 10;
  if (mod100 >= 11 && mod100 <= 19) return 'матчів';
  if (mod10 === 1) return 'матч';
  if (mod10 >= 2 && mod10 <= 4) return 'матчі';
  return 'матчів';
}

export default function ProgressPage({ isMockMode = false, refreshKey = 0 }) {
  const [realEntries, setRealEntries] = useState([]);
  const [mockEntries, setMockEntries] = useState(() => [...MOCK_MATCH_HISTORY]);
  const [useDemoHistory, setUseDemoHistory] = useState(isMockMode);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [selectedMetricKey, setSelectedMetricKey] = useState('adr');
  const [selectedPlayer, setSelectedPlayer] = useState('all');
  const [selectedMapKey, setSelectedMapKey] = useState(null);
  const [hoveredIdx, setHoveredIdx] = useState(null);

  useEffect(() => {
    if (!confirmDeleteId) return;
    const t = setTimeout(() => setConfirmDeleteId(null), 3500);
    return () => clearTimeout(t);
  }, [confirmDeleteId]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const load = async () => {
      setIsLoading(true);
      setError('');
      try {
        const data = await fetchMatchHistory({ signal: controller.signal });
        if (!active) return;
        setRealEntries(data);
        // Auto-show demo data if user entered from Mock mode and has no real matches yet
        if (data.length === 0 && isMockMode) {
          setUseDemoHistory(true);
        } else if (data.length > 0 && !isMockMode) {
          setUseDemoHistory(false);
        }
      } catch (err) {
        if (!active || err?.name === 'AbortError') return;
        setError(err?.message || 'Не вдалося завантажити локальну історію.');
      } finally {
        if (active) setIsLoading(false);
      }
    };

    load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [refreshKey, isMockMode]);

  const rawEntries = useDemoHistory ? mockEntries : realEntries;

  // Unique players in the active mode (deduplicated by SteamID with playerName fallback)
  const uniquePlayers = useMemo(() => {
    const byKey = new Map();
    for (const e of rawEntries) {
      const key = getEntryPlayerKey(e);
      const steamId = String(e?.steamId || '').trim();
      const playerName = String(e?.playerName || '').trim();
      if (!byKey.has(key)) {
        byKey.set(key, {
          key,
          steamId,
          playerName,
          count: 0,
        });
      } else if (!byKey.get(key).playerName && playerName) {
        byKey.get(key).playerName = playerName;
      }
      byKey.get(key).count += 1;
    }

    const list = Array.from(byKey.values()).map((p) => ({
      ...p,
      playerName: p.playerName || p.steamId || 'Unknown',
    }));
    const nameCounts = new Map();
    for (const p of list) {
      nameCounts.set(p.playerName, (nameCounts.get(p.playerName) || 0) + 1);
    }

    return list
      .map((p) => {
        const needsSuffix = (nameCounts.get(p.playerName) || 0) > 1 && p.steamId;
        const suffix = needsSuffix ? ` (${p.steamId.slice(-4)})` : '';
        return {
          ...p,
          label: `${p.playerName}${suffix} (${p.count})`,
        };
      })
      .sort((a, b) => b.count - a.count || a.playerName.localeCompare(b.playerName));
  }, [rawEntries]);

  const effectivePlayer = useMemo(() => {
    if (selectedPlayer === 'all') return 'all';
    return uniquePlayers.some((p) => p.key === selectedPlayer) ? selectedPlayer : 'all';
  }, [selectedPlayer, uniquePlayers]);

  // Step 1: filter by selected player
  const playerFilteredEntries = useMemo(() => {
    if (effectivePlayer === 'all') return rawEntries;
    return rawEntries.filter((e) => getEntryPlayerKey(e) === effectivePlayer);
  }, [rawEntries, effectivePlayer]);

  // Step 2: per-map breakdown derived from playerFilteredEntries so all maps stay clickable
  const mapBreakdown = useMemo(() => {
    const byMap = new Map();
    for (const e of playerFilteredEntries) {
      const key = normalizeMapKey(e.mapName) || 'unknown';
      if (!byMap.has(key)) {
        byMap.set(key, {
          mapKey: key,
          label: formatMapLabel(e.mapName),
          matches: 0,
          wins: 0,
          losses: 0,
          draws: 0,
          kdSum: 0,
          adrSum: 0,
          kastSum: 0,
        });
      }
      const m = byMap.get(key);
      m.matches++;
      if (e.result === 'Win') m.wins++;
      else if (e.result === 'Loss') m.losses++;
      else m.draws++;
      m.kdSum += e.kdRatio || 0;
      m.adrSum += e.adr || 0;
      m.kastSum += e.kastPercent || 0;
    }

    return Array.from(byMap.values())
      .map((m) => ({
        ...m,
        winrate: m.matches > 0 ? (m.wins / m.matches) * 100 : 0,
        avgKd: m.matches > 0 ? m.kdSum / m.matches : 0,
        avgAdr: m.matches > 0 ? m.adrSum / m.matches : 0,
        avgKast: m.matches > 0 ? m.kastSum / m.matches : 0,
      }))
      .sort((a, b) => b.matches - a.matches || b.winrate - a.winrate);
  }, [playerFilteredEntries]);

  const effectiveMapKey = useMemo(() => {
    if (!selectedMapKey) return null;
    return mapBreakdown.some((m) => m.mapKey === selectedMapKey) ? selectedMapKey : null;
  }, [selectedMapKey, mapBreakdown]);

  const selectedMapMeta = useMemo(() => {
    if (!effectiveMapKey) return null;
    return mapBreakdown.find((m) => m.mapKey === effectiveMapKey) || null;
  }, [effectiveMapKey, mapBreakdown]);

  // Reset filters cleanly when switching Demo vs Real mode
  useEffect(() => {
    setSelectedMapKey(null);
    setSelectedPlayer('all');
    setHoveredIdx(null);
  }, [useDemoHistory]);

  // Reset player filter if selected player disappears (e.g. after deletion or refresh)
  useEffect(() => {
    if (selectedPlayer !== 'all' && !uniquePlayers.some((p) => p.key === selectedPlayer)) {
      setSelectedPlayer('all');
    }
  }, [selectedPlayer, uniquePlayers]);

  // Reset map filter if the active player/list has 0 entries on that map
  useEffect(() => {
    if (selectedMapKey && !mapBreakdown.some((m) => m.mapKey === selectedMapKey)) {
      setSelectedMapKey(null);
    }
  }, [selectedMapKey, mapBreakdown]);

  // Clear chart hover state when filters or metric change
  useEffect(() => {
    setHoveredIdx(null);
  }, [effectiveMapKey, effectivePlayer, selectedMetricKey]);

  // Step 3: apply selectedMapKey to feed KPIs, trend chart, and history table
  const visibleEntries = useMemo(() => {
    if (!effectiveMapKey) return playerFilteredEntries;
    return playerFilteredEntries.filter(
      (e) => (normalizeMapKey(e.mapName) || 'unknown') === effectiveMapKey
    );
  }, [playerFilteredEntries, effectiveMapKey]);

  // Chronological oldest -> newest for trend line chart (last 20 matches)
  const chartSeries = useMemo(() => {
    return [...visibleEntries].slice(0, 20).reverse();
  }, [visibleEntries]);

  const metricMeta = TREND_METRICS.find((m) => m.key === selectedMetricKey) || TREND_METRICS[0];

  // Overall Summary KPIs
  const summaryStats = useMemo(() => {
    const count = visibleEntries.length;
    if (count === 0) {
      return {
        count: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        winrate: 0,
        avgAdr: 0,
        avgKast: 0,
        avgKd: 0,
        avgCs: 0,
      };
    }
    const wins = visibleEntries.filter((e) => e.result === 'Win').length;
    const losses = visibleEntries.filter((e) => e.result === 'Loss').length;
    const draws = visibleEntries.filter((e) => e.result !== 'Win' && e.result !== 'Loss').length;
    const avgAdr = visibleEntries.reduce((s, e) => s + (e.adr || 0), 0) / count;
    const avgKast = visibleEntries.reduce((s, e) => s + (e.kastPercent || 0), 0) / count;
    const avgKd = visibleEntries.reduce((s, e) => s + (e.kdRatio || 0), 0) / count;
    const avgCs = visibleEntries.reduce((s, e) => s + (e.counterStrafePercent || 0), 0) / count;
    return {
      count,
      wins,
      losses,
      draws,
      winrate: (wins / count) * 100,
      avgAdr,
      avgKast,
      avgKd,
      avgCs,
    };
  }, [visibleEntries]);

  const handleShowDemoHistory = () => {
    setMockEntries((prev) => (prev.length === 0 ? [...MOCK_MATCH_HISTORY] : prev));
    setUseDemoHistory(true);
    setSelectedMapKey(null);
    setSelectedPlayer('all');
    setHoveredIdx(null);
  };

  const handleShowRealHistory = () => {
    setUseDemoHistory(false);
    setSelectedMapKey(null);
    setSelectedPlayer('all');
    setHoveredIdx(null);
  };

  const handleDelete = async (id) => {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }
    setConfirmDeleteId(null);
    setHoveredIdx(null);
    if (useDemoHistory) {
      setMockEntries((prev) => prev.filter((e) => e.id !== id));
      return;
    }
    setDeletingId(id);
    try {
      await deleteMatchHistoryItem(id);
      setRealEntries((prev) => prev.filter((e) => e.id !== id));
    } catch (err) {
      setError(err?.message || 'Не вдалося видалити матч з історії.');
    } finally {
      setDeletingId(null);
    }
  };

  // SVG Chart geometry (compact 16:4 aspect ratio so KPIs + Chart + Maps fit cleanly)
  const W = 900;
  const H = 205;
  const PAD_L = 46;
  const PAD_R = 34;
  const PAD_T = 18;
  const PAD_B = 30;
  const innerW = W - PAD_L - PAD_R;
  const innerH = H - PAD_T - PAD_B;

  const chartData = useMemo(() => {
    if (chartSeries.length === 0) return null;
    const vals = chartSeries.map((e) => Number(e[metricMeta.key]) || 0);
    const rawMin = Math.min(...vals);
    const rawMax = Math.max(...vals);
    const span = Math.max(rawMax - rawMin, metricMeta.key === 'avgTimeToDamageMs' ? 60 : 12);
    const minVal = Math.max(0, Math.floor((rawMin - span * 0.18) / 5) * 5);
    const maxVal = Math.ceil((rawMax + span * 0.18) / 5) * 5;
    const range = Math.max(maxVal - minVal, 1);

    const xLabels = buildChartXLabels(chartSeries);
    const hasDisambiguatedLabels = xLabels.some((lbl) => lbl.length > 6);

    const points = chartSeries.map((entry, idx) => {
      const v = Number(entry[metricMeta.key]) || 0;
      const x =
        chartSeries.length === 1
          ? PAD_L + innerW / 2
          : PAD_L + (idx / (chartSeries.length - 1)) * innerW;
      const y = PAD_T + innerH - ((v - minVal) / range) * innerH;
      return { x, y, value: v, entry, idx, xLabel: xLabels[idx] };
    });

    const avg = vals.reduce((s, v) => s + v, 0) / vals.length;
    const avgY = PAD_T + innerH - ((avg - minVal) / range) * innerH;

    // Trend comparison: last 3 matches vs earlier matches
    let delta = null;
    if (vals.length >= 4) {
      const recent = vals.slice(-3);
      const older = vals.slice(0, -3);
      const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
      const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;
      delta = recentAvg - olderAvg;
    }

    const linePath = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const areaPath =
      points.length > 1
        ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(PAD_T + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(PAD_T + innerH).toFixed(1)} Z`
        : '';

    const yTicks = [0, 0.33, 0.66, 1].map((t) => ({
      val: minVal + range * t,
      y: PAD_T + innerH - innerH * t,
    }));

    return { points, linePath, areaPath, avg, avgY, delta, yTicks, hasDisambiguatedLabels };
  }, [chartSeries, metricMeta, innerW, innerH]);

  const hoveredPoint =
    hoveredIdx !== null && chartData ? chartData.points[hoveredIdx] ?? null : null;
  const trendImproved =
    chartData?.delta != null
      ? metricMeta.lowerIsBetter
        ? chartData.delta <= 0
        : chartData.delta >= 0
      : null;
  const showKpiStrip = (!isLoading || useDemoHistory) && visibleEntries.length > 0;

  return (
    <div className="progress-page-stack">
      {/* Header & Mode Switch */}
      <section className="panel">
        <div
          className="panel-header compact progress-panel-header"
          style={!error && !showKpiStrip ? { marginBottom: 0 } : undefined}
        >
          <div className="progress-header-text">
            <div className="radar-title-row">
              <h2 className="panel-title">Мій прогрес та історія матчів</h2>
              {useDemoHistory && <span className="pill pill-amber mono">DEMO DATA</span>}
            </div>
            <p className="panel-subtitle">
              Локальний журнал матчів у <code className="mono">%LocalAppData%\CS2DemoPulse\history.json</code> (~1 КБ на матч).
            </p>
          </div>

          <div className="progress-mode-actions">
            {uniquePlayers.length > 1 && (
              <select
                className="progress-player-select mono"
                value={effectivePlayer}
                onChange={(e) => {
                  setSelectedPlayer(e.target.value);
                  setHoveredIdx(null);
                }}
                aria-label="Фільтр за гравцем"
              >
                <option value="all">Усі гравці</option>
                {uniquePlayers.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
            )}
            {useDemoHistory ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleShowRealHistory}
              >
                Показати мою історію ({realEntries.length})
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleShowDemoHistory}
              >
                Переглянути демо-прогрес
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        {/* Top KPI Strip (hidden when entries list is empty or loading) */}
        {showKpiStrip && (
          <div className="progress-kpi-grid">
            <div className="yvt-stat-box">
              <span className="yvt-stat-label">Проаналізовано</span>
              <strong className="yvt-stat-val display-font tabular">{summaryStats.count}</strong>
              <span className="yvt-stat-sub mono">
                {summaryStats.wins}W · {summaryStats.losses}L
                {summaryStats.draws > 0 ? ` · ${summaryStats.draws}D` : ''}
              </span>
            </div>
            <div className="yvt-stat-box">
              <span className="yvt-stat-label">Winrate</span>
              <strong
                className={`yvt-stat-val display-font tabular ${
                  summaryStats.count > 0
                    ? summaryStats.winrate >= 55
                      ? 'text-good'
                      : summaryStats.winrate < 45
                        ? 'text-crimson'
                        : ''
                    : ''
                }`}
              >
                {summaryStats.count > 0 ? `${summaryStats.winrate.toFixed(0)}%` : '—'}
              </strong>
              <span className="yvt-stat-sub">Частка перемог</span>
            </div>
            <div className="yvt-stat-box">
              <span className="yvt-stat-label">Середній ADR</span>
              <strong
                className={`yvt-stat-val display-font tabular ${
                  summaryStats.count > 0
                    ? summaryStats.avgAdr >= 85
                      ? 'text-good'
                      : summaryStats.avgAdr < 68
                        ? 'text-crimson'
                        : ''
                    : ''
                }`}
              >
                {summaryStats.count > 0 ? summaryStats.avgAdr.toFixed(1) : '—'}
              </strong>
              <span className="yvt-stat-sub mono">
                {summaryStats.count > 0 ? `K/D ${summaryStats.avgKd.toFixed(2)}` : '—'}
              </span>
            </div>
            <div className="yvt-stat-box">
              <span className="yvt-stat-label">Середній KAST%</span>
              <strong
                className={`yvt-stat-val display-font tabular ${
                  summaryStats.count > 0
                    ? summaryStats.avgKast >= 72
                      ? 'text-good'
                      : summaryStats.avgKast < 60
                        ? 'text-crimson'
                        : ''
                    : ''
                }`}
              >
                {summaryStats.count > 0 ? `${summaryStats.avgKast.toFixed(1)}%` : '—'}
              </strong>
              <span className="yvt-stat-sub mono">
                {summaryStats.count > 0 ? `CS-Strafe ${summaryStats.avgCs.toFixed(1)}%` : '—'}
              </span>
            </div>
          </div>
        )}
      </section>

      {isLoading && !useDemoHistory ? (
        <section className="panel loading-panel">
          <div className="loading-pulse" />
          <h3>Завантаження історії матчів...</h3>
        </section>
      ) : visibleEntries.length === 0 ? (
        <section className="panel empty-progress-panel">
          <h3>Історія матчів ще порожня</h3>
          <p className="panel-subtitle">
            Проаналізуйте хоча б одну реальну демку CS2 (<code className="mono">.dem</code>,{' '}
            <code className="mono">.dem.zst</code> або <code className="mono">.dem.bz2</code>), і вона автоматично з’явиться тут із графіками тренду та статистикою по картах.
          </p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleShowDemoHistory}
          >
            Показати приклад графіків прогресу
          </button>
        </section>
      ) : (
        <>
          {/* Trend Line Chart Panel */}
          <section className="panel">
            <div className="panel-header compact">
              <div>
                <h3 className="panel-title">
                  Динаміка форми за останні матчі
                  {selectedMapMeta ? ` · ${selectedMapMeta.label}` : ''}
                </h3>
                <p className="panel-subtitle">
                  Середнє значення: <strong className="mono">{chartData?.avg.toFixed(metricMeta.decimals)}{metricMeta.unit}</strong>
                  {chartData?.delta != null && (
                    <>
                      {' · '}Тренд останніх 3 матчів:{' '}
                      <strong className={`mono ${trendImproved ? 'text-good' : 'text-crimson'}`}>
                        {chartData.delta >= 0 ? '+' : ''}
                        {chartData.delta.toFixed(metricMeta.decimals)}
                        {metricMeta.unit}
                      </strong>
                    </>
                  )}
                </p>
              </div>

              <div className="trend-metric-pills" role="tablist" aria-label="Метрика графіка">
                {TREND_METRICS.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    role="tab"
                    aria-selected={selectedMetricKey === m.key}
                    className={`traj-pill ${selectedMetricKey === m.key ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedMetricKey(m.key);
                      setHoveredIdx(null);
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {chartData && (
              <div className="trend-chart-wrap">
                {hoveredPoint && (
                  <div
                    className={`trend-chart-tooltip ${hoveredPoint.y < 105 ? 'flip-bottom' : ''}`}
                    style={{
                      left: `${Math.min(Math.max((hoveredPoint.x / W) * 100, 14), 86)}%`,
                    }}
                    role="tooltip"
                  >
                    <div className="tct-head">
                      <span className="display-font">{formatMapLabel(hoveredPoint.entry.mapName)}</span>
                      <span
                        className={`mono tct-res res-${(hoveredPoint.entry.result || 'draw').toLowerCase()}`}
                      >
                        {hoveredPoint.entry.teamScore}:{hoveredPoint.entry.opponentScore}
                      </span>
                    </div>
                    <div className="tct-val display-font tabular">
                      {metricMeta.label}: <strong>{hoveredPoint.value.toFixed(metricMeta.decimals)}{metricMeta.unit}</strong>
                    </div>
                    <div className="tct-meta mono">
                      {hoveredPoint.entry.playerName} · {formatDateFull(hoveredPoint.entry.analyzedAtUtc)}
                    </div>
                  </div>
                )}

                <svg
                  viewBox={`0 0 ${W} ${H}`}
                  className="trend-chart-svg"
                  role="img"
                  aria-label={`Графік тренду ${metricMeta.label}`}
                >
                  <defs>
                    <linearGradient id="trendAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="rgba(255, 255, 255, 0.14)" />
                      <stop offset="100%" stopColor="rgba(255, 255, 255, 0.0)" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal gridlines */}
                  {chartData.yTicks.map((t, i) => (
                    <g key={i}>
                      <line
                        x1={PAD_L}
                        y1={t.y}
                        x2={W - PAD_R}
                        y2={t.y}
                        stroke="rgba(255, 255, 255, 0.06)"
                        strokeWidth="1"
                      />
                      <text
                        x={PAD_L - 8}
                        y={t.y + 3}
                        textAnchor="end"
                        fill="#a3a3a3"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        {Math.round(t.val)}
                      </text>
                    </g>
                  ))}

                  {/* Average reference line */}
                  <line
                    x1={PAD_L}
                    y1={chartData.avgY}
                    x2={W - PAD_R}
                    y2={chartData.avgY}
                    stroke="rgba(255, 255, 255, 0.28)"
                    strokeWidth="1.1"
                    strokeDasharray="5 4"
                  />

                  {/* Area & Line */}
                  {chartData.areaPath && (
                    <path d={chartData.areaPath} fill="url(#trendAreaGrad)" />
                  )}
                  <path
                    d={chartData.linePath}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Interactive Data Dots + X Labels */}
                  {chartData.points.map((pt) => {
                    const isHov = hoveredIdx === pt.idx;
                    const dotColor =
                      pt.entry.result === 'Win'
                        ? '#4fa87e'
                        : pt.entry.result === 'Loss'
                          ? '#d4636e'
                          : '#d19a4c';
                    return (
                      <g
                        key={pt.entry.id}
                        className="trend-dot-group"
                        tabIndex={0}
                        role="button"
                        aria-label={`${formatMapLabel(pt.entry.mapName)} (${pt.entry.teamScore}:${pt.entry.opponentScore}), ${metricMeta.label}: ${pt.value.toFixed(metricMeta.decimals)}${metricMeta.unit}`}
                        onMouseEnter={() => setHoveredIdx(pt.idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        onFocus={() => setHoveredIdx(pt.idx)}
                        onBlur={() => setHoveredIdx(null)}
                        style={{ cursor: 'pointer' }}
                      >
                        {isHov && (
                          <line
                            x1={pt.x}
                            y1={PAD_T}
                            x2={pt.x}
                            y2={PAD_T + innerH}
                            stroke="rgba(255, 255, 255, 0.14)"
                            strokeWidth="1"
                          />
                        )}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isHov ? 5.5 : 4}
                          fill={dotColor}
                          stroke="#0a0a0a"
                          strokeWidth="1.8"
                        />
                        <circle cx={pt.x} cy={pt.y} r="15" fill="transparent" />
                        <text
                          x={pt.x}
                          y={H - 12}
                          textAnchor="middle"
                          fill={isHov ? '#ffffff' : '#a3a3a3'}
                          fontSize={chartData.hasDisambiguatedLabels && chartSeries.length > 10 ? '8.5' : '9.5'}
                          fontFamily="JetBrains Mono, monospace"
                          style={{ fontVariantNumeric: 'tabular-nums' }}
                        >
                          {pt.xLabel}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}
          </section>

          {/* Per-Map Statistics Cards */}
          <section className="panel">
            <div className="panel-header compact">
              <div>
                <div className="radar-title-row">
                  <h3 className="panel-title">Статистика по картах</h3>
                  {selectedMapMeta && (
                    <button
                      type="button"
                      className="progress-filter-chip"
                      onClick={() => {
                        setSelectedMapKey(null);
                        setHoveredIdx(null);
                      }}
                    >
                      Карта: {selectedMapMeta.label} ✕
                    </button>
                  )}
                </div>
                <p className="panel-subtitle">
                  Вінрейт, середній K/D, ADR та KAST% на кожній зіграній карті · натисніть карту для фільтрації
                </p>
              </div>
            </div>

            <div className="map-stats-grid">
              {mapBreakdown.map((m) => {
                const wrTone = m.winrate >= 55 ? 'good' : m.winrate < 45 ? 'danger' : 'neutral';
                const isSelected = effectiveMapKey === m.mapKey;
                return (
                  <button
                    key={m.mapKey}
                    type="button"
                    aria-pressed={isSelected}
                    className={`map-stat-card is-clickable ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => {
                      setSelectedMapKey((prev) => (prev === m.mapKey ? null : m.mapKey));
                      setHoveredIdx(null);
                    }}
                  >
                    <div className="map-stat-head">
                      <div>
                        <strong className="map-stat-name display-font">{m.label}</strong>
                        <span className="map-stat-code mono">{m.mapKey}</span>
                      </div>
                      <span className={`map-stat-wr display-font tabular tone-text-${wrTone}`}>
                        {m.winrate.toFixed(0)}%
                      </span>
                    </div>

                    <div className="progress-track">
                      <div
                        className={`progress-fill skill-fill-${wrTone}`}
                        style={{ width: `${Math.max(4, m.winrate)}%` }}
                      />
                    </div>

                    <div className="map-stat-meta mono">
                      <span>
                        {m.matches} {pluralMatchesUk(m.matches)} ({m.wins}W · {m.losses}L
                        {m.draws > 0 ? ` · ${m.draws}D` : ''})
                      </span>
                    </div>

                    <div className="map-stat-metrics">
                      <div>
                        <span className="msm-label">K/D</span>
                        <strong className="mono tabular">{m.avgKd.toFixed(2)}</strong>
                      </div>
                      <div>
                        <span className="msm-label">ADR</span>
                        <strong className="mono tabular">{m.avgAdr.toFixed(1)}</strong>
                      </div>
                      <div>
                        <span className="msm-label">KAST</span>
                        <strong className="mono tabular">{m.avgKast.toFixed(0)}%</strong>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Recent Matches History List */}
          <section className="panel">
            <div className="panel-header compact">
              <div>
                <h3 className="panel-title">
                  Останні проаналізовані матчі
                  {selectedMapMeta ? ` · ${selectedMapMeta.label}` : ''}
                </h3>
                <p className="panel-subtitle">
                  {selectedMapMeta
                    ? `Показано ${visibleEntries.length} ${pluralMatchesUk(visibleEntries.length)} на карті ${selectedMapMeta.label}`
                    : 'Повний журнал із можливістю видалити будь-який запис'}
                </p>
              </div>
            </div>

            <div className="history-table-wrap">
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Дата</th>
                    <th>Карта</th>
                    <th>Рахунок</th>
                    <th>Гравець</th>
                    <th>K/D/A</th>
                    <th>ADR</th>
                    <th>KAST</th>
                    <th>CS-Strafe</th>
                    <th>OVR</th>
                    <th>Помилки</th>
                    <th aria-label="Дії" />
                  </tr>
                </thead>
                <tbody>
                  {visibleEntries.map((e) => {
                    const ovr = Math.round(
                      ((e.aimScore || 0) +
                        (e.positioningScore || 0) +
                        (e.utilityScore || 0) +
                        (e.impactScore || 0) +
                        (e.kastPercent || 0)) /
                        5
                    );
                    const resKey = (e.result || 'Draw').toLowerCase();
                    return (
                      <tr key={e.id}>
                        <td className="mono muted">{formatDateFull(e.analyzedAtUtc)}</td>
                        <td className="display-font strong">{formatMapLabel(e.mapName)}</td>
                        <td>
                          <span className={`hist-res-pill mono res-${resKey}`}>
                            {e.teamScore}:{e.opponentScore} · {e.result === 'Win' ? 'W' : e.result === 'Loss' ? 'L' : 'D'}
                          </span>
                        </td>
                        <td>{e.playerName}</td>
                        <td className="mono tabular">
                          {e.kills}/{e.deaths}/{e.assists}
                        </td>
                        <td className="mono tabular">{(e.adr || 0).toFixed(1)}</td>
                        <td className="mono tabular">{(e.kastPercent || 0).toFixed(0)}%</td>
                        <td className="mono tabular">{(e.counterStrafePercent || 0).toFixed(0)}%</td>
                        <td className="display-font tabular strong">{ovr}</td>
                        <td className="mono tabular muted">{e.mistakesCount ?? 0}</td>
                        <td className="history-delete-cell">
                          <button
                            type="button"
                            className={`btn-delete-history ${confirmDeleteId === e.id ? 'is-confirming' : ''}`}
                            onClick={() => handleDelete(e.id)}
                            disabled={deletingId === e.id}
                            title={confirmDeleteId === e.id ? 'Підтвердити видалення запису з історії' : 'Видалити запис із історії'}
                            aria-label={confirmDeleteId === e.id ? `Підтвердити видалення матчу ${formatMapLabel(e.mapName)}` : `Видалити матч ${formatMapLabel(e.mapName)}`}
                          >
                            {deletingId === e.id ? '…' : confirmDeleteId === e.id ? 'Так?' : '✕'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
