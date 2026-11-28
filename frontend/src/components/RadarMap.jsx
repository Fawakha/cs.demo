import React, { useEffect, useMemo, useRef, useState } from 'react';

export const MAP_RADAR_CONFIG = {
  de_mirage: { pos_x: -3230, pos_y: 1713, scale: 5.0, label: 'Mirage' },
  de_dust2: { pos_x: -2476, pos_y: 3239, scale: 4.4, label: 'Dust II' },
  de_inferno: { pos_x: -2087, pos_y: 3870, scale: 4.9, label: 'Inferno' },
  de_ancient: { pos_x: -2953, pos_y: 2164, scale: 5.0, label: 'Ancient' },
  de_anubis: { pos_x: -2796, pos_y: 3328, scale: 5.22, label: 'Anubis' },
  de_nuke: { pos_x: -3453, pos_y: 2887, scale: 7.0, label: 'Nuke' },
  de_vertigo: { pos_x: -3168, pos_y: 1762, scale: 4.0, label: 'Vertigo' },
};

const RADAR_SIZE = 1024;
const HOVER_HIT_RADIUS_PX = 20;

function normalizeMapKey(mapName) {
  if (!mapName) return '';
  return mapName.trim().toLowerCase().replace(/^maps[\\/]/, '').replace(/\.bsp$/, '');
}

function createProjector(mapConfig, events) {
  if (mapConfig) {
    return (x, y) => {
      if (x === null || x === undefined || y === null || y === undefined) return null;
      return {
        x: (x - mapConfig.pos_x) / mapConfig.scale,
        y: (mapConfig.pos_y - y) / mapConfig.scale,
      };
    };
  }

  // Fallback auto-fit projection for maps not in MAP_RADAR_CONFIG
  const xs = [];
  const ys = [];
  for (const ev of events) {
    if (ev.attackerX != null && ev.attackerY != null) {
      xs.push(ev.attackerX);
      ys.push(ev.attackerY);
    }
    if (ev.victimX != null && ev.victimY != null) {
      xs.push(ev.victimX);
      ys.push(ev.victimY);
    }
  }

  if (xs.length === 0) {
    return () => null;
  }

  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const span = Math.max(maxX - minX, maxY - minY, 1000);
  const padding = span * 0.14;
  const worldSize = span + padding * 2;
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const originX = centerX - worldSize / 2;
  const originY = centerY + worldSize / 2;
  const scale = worldSize / RADAR_SIZE;

  return (x, y) => {
    if (x === null || x === undefined || y === null || y === undefined) return null;
    return {
      x: (x - originX) / scale,
      y: (originY - y) / scale,
    };
  };
}

function drawFallbackGrid(ctx, size, mapName) {
  ctx.fillStyle = '#080e1a';
  ctx.fillRect(0, 0, size, size);

  const step = size / 16;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < 16; i++) {
    const p = i * step;
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
  }
  ctx.stroke();

  // Concentric radar rings
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.12)';
  ctx.lineWidth = 1.5;
  for (const radiusFactor of [0.18, 0.32, 0.44]) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * radiusFactor, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`TACTICAL GRID · ${(mapName || 'CUSTOM MAP').toUpperCase()}`, 24, 38);
}

export default function RadarMap({ mapName, radarEvents = [] }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  const [filter, setFilter] = useState('all');
  const [radarImg, setRadarImg] = useState(null);
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  const mapKey = useMemo(() => normalizeMapKey(mapName), [mapName]);
  const mapConfig = MAP_RADAR_CONFIG[mapKey] || null;

  // Load SVG radar background if map is supported
  useEffect(() => {
    if (!mapConfig) {
      setRadarImg(null);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled) setRadarImg(img);
    };
    img.onerror = () => {
      if (!cancelled) setRadarImg(null);
    };
    img.src = `/radars/${mapKey}.svg`;

    return () => {
      cancelled = true;
    };
  }, [mapKey, mapConfig]);

  const counts = useMemo(() => {
    let kills = 0;
    let deaths = 0;
    let earlyDeaths = 0;
    for (const ev of radarEvents) {
      if (ev.isPlayerKill) {
        kills++;
      } else {
        deaths++;
        if (ev.isEarlyDeath) earlyDeaths++;
      }
    }
    return {
      all: radarEvents.length,
      kills,
      deaths,
      earlyDeaths,
    };
  }, [radarEvents]);

  const filteredEvents = useMemo(() => {
    switch (filter) {
      case 'kills':
        return radarEvents.filter((ev) => ev.isPlayerKill);
      case 'deaths':
        return radarEvents.filter((ev) => !ev.isPlayerKill);
      case 'earlyDeaths':
        return radarEvents.filter((ev) => !ev.isPlayerKill && ev.isEarlyDeath);
      default:
        return radarEvents;
    }
  }, [radarEvents, filter]);

  const projectedMarkers = useMemo(() => {
    const project = createProjector(mapConfig, radarEvents);
    return filteredEvents
      .map((ev) => {
        const attackerPt = project(ev.attackerX, ev.attackerY);
        const victimPt = project(ev.victimX, ev.victimY);
        const primary = ev.isPlayerKill ? attackerPt || victimPt : victimPt || attackerPt;
        if (!primary) return null;

        return {
          event: ev,
          x: primary.x,
          y: primary.y,
          attackerPt,
          victimPt,
        };
      })
      .filter(Boolean);
  }, [filteredEvents, mapConfig, radarEvents]);

  // Reset hover if filter changes
  useEffect(() => {
    setHoveredIndex(null);
  }, [filter, mapName]);

  // Draw canvas + smooth pulsing animation for early deaths (<25s)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const hasEarlyDeaths = projectedMarkers.some(
      (m) => !m.event.isPlayerKill && m.event.isEarlyDeath
    );
    let animationId = null;

    const render = (timestamp = 0) => {
      const pulse = (Math.sin(timestamp / 260) + 1) / 2; // 0..1

      ctx.clearRect(0, 0, RADAR_SIZE, RADAR_SIZE);

      if (radarImg) {
        ctx.drawImage(radarImg, 0, 0, RADAR_SIZE, RADAR_SIZE);
      } else {
        drawFallbackGrid(ctx, RADAR_SIZE, mapName);
      }

      // Draw hovered vector line underneath hovered marker
      if (hoveredIndex !== null && projectedMarkers[hoveredIndex]) {
        const hovered = projectedMarkers[hoveredIndex];
        const { attackerPt, victimPt, event } = hovered;
        if (attackerPt && victimPt) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(attackerPt.x, attackerPt.y);
          ctx.lineTo(victimPt.x, victimPt.y);
          ctx.strokeStyle = event.isPlayerKill
            ? 'rgba(34, 197, 94, 0.9)'
            : 'rgba(239, 68, 68, 0.9)';
          ctx.lineWidth = 3;
          ctx.setLineDash([10, 6]);
          ctx.stroke();
          ctx.setLineDash([]);

          // Draw secondary endpoint (victim for kill, killer for death)
          const secondary = event.isPlayerKill ? victimPt : attackerPt;
          ctx.beginPath();
          ctx.arc(secondary.x, secondary.y, 7, 0, Math.PI * 2);
          ctx.fillStyle = event.isPlayerKill
            ? 'rgba(34, 197, 94, 0.25)'
            : 'rgba(239, 68, 68, 0.25)';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = event.isPlayerKill ? '#4ade80' : '#f87171';
          ctx.stroke();

          // Crosshair X inside secondary point
          ctx.beginPath();
          ctx.moveTo(secondary.x - 4, secondary.y - 4);
          ctx.lineTo(secondary.x + 4, secondary.y + 4);
          ctx.moveTo(secondary.x + 4, secondary.y - 4);
          ctx.lineTo(secondary.x - 4, secondary.y + 4);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Draw all event markers
      projectedMarkers.forEach((marker, idx) => {
        const { x, y, event } = marker;
        const isHovered = idx === hoveredIndex;
        const isKill = event.isPlayerKill;
        const isEarly = !isKill && event.isEarlyDeath;

        // Pulsing halo for early deaths (<25s)
        if (isEarly) {
          const haloRadius = 15 + pulse * 13;
          ctx.beginPath();
          ctx.arc(x, y, haloRadius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 59, 92, ${(0.72 - pulse * 0.55).toFixed(2)})`;
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        // Hover ring
        if (isHovered) {
          ctx.beginPath();
          ctx.arc(x, y, 18, 0, Math.PI * 2);
          ctx.fillStyle = isKill
            ? 'rgba(34, 197, 94, 0.22)'
            : 'rgba(239, 68, 68, 0.25)';
          ctx.fill();
        }

        const radius = isHovered ? 11.5 : isEarly ? 10 : 8.5;

        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = isKill
          ? '#22c55e'
          : isEarly
            ? '#ff3b5c'
            : '#ef4444';
        ctx.fill();

        ctx.lineWidth = isHovered ? 3 : 2.2;
        ctx.strokeStyle = isHovered ? '#ffffff' : '#070b14';
        ctx.stroke();

        // Inner dot for headshots or early death emphasis
        if (event.isHeadshot && isKill) {
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          ctx.fillStyle = '#fef08a';
          ctx.fill();
        } else if (isEarly) {
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
        }
      });

      if (hasEarlyDeaths) {
        animationId = requestAnimationFrame(render);
      }
    };

    render(0);

    return () => {
      if (animationId !== null) {
        cancelAnimationFrame(animationId);
      }
    };
  }, [projectedMarkers, radarImg, hoveredIndex, mapName]);

  const handleMouseMove = (e) => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || projectedMarkers.length === 0) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = RADAR_SIZE / rect.width;
    const scaleY = RADAR_SIZE / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    let closestIdx = null;
    let closestDistSq = HOVER_HIT_RADIUS_PX * HOVER_HIT_RADIUS_PX;

    for (let i = 0; i < projectedMarkers.length; i++) {
      const dx = projectedMarkers[i].x - mx;
      const dy = projectedMarkers[i].y - my;
      const distSq = dx * dx + dy * dy;
      if (distSq <= closestDistSq) {
        closestDistSq = distSq;
        closestIdx = i;
      }
    }

    setHoveredIndex(closestIdx);
    if (closestIdx !== null) {
      const containerRect = container.getBoundingClientRect();
      setTooltipPos({
        x: e.clientX - containerRect.left,
        y: e.clientY - containerRect.top,
      });
    }
  };

  const handleMouseLeave = () => {
    setHoveredIndex(null);
  };

  const hoveredEvent =
    hoveredIndex !== null && projectedMarkers[hoveredIndex]
      ? projectedMarkers[hoveredIndex].event
      : null;

  return (
    <section className="panel radar-panel">
      <div className="panel-header radar-header">
        <div>
          <div className="radar-title-row">
            <h3 className="panel-title">2D-радар позицій дуелей</h3>
            <span className="pill pill-muted mono">
              {mapConfig ? `${mapConfig.label} (${mapKey})` : mapName || 'Unknown'}
            </span>
          </div>
          <p className="panel-subtitle">
            Наведіть на точку, щоб побачити вектор дуелі, раунд, час та зброю. Пульсуючі червоні точки — ранні смерті до 25с.
          </p>
        </div>

        <div className="filter-tabs" role="tablist" aria-label="Фільтри радару">
          <button
            type="button"
            className={`filter-tab ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            Усі дуелі <span className="mono">{counts.all}</span>
          </button>
          <button
            type="button"
            className={`filter-tab ${filter === 'deaths' ? 'active' : ''}`}
            onClick={() => setFilter('deaths')}
          >
            Тільки смерті <span className="mono">{counts.deaths}</span>
          </button>
          <button
            type="button"
            className={`filter-tab danger ${filter === 'earlyDeaths' ? 'active' : ''}`}
            onClick={() => setFilter('earlyDeaths')}
          >
            Ранні смерті (&lt;25с) <span className="mono">{counts.earlyDeaths}</span>
          </button>
          <button
            type="button"
            className={`filter-tab good ${filter === 'kills' ? 'active' : ''}`}
            onClick={() => setFilter('kills')}
          >
            Тільки кіли <span className="mono">{counts.kills}</span>
          </button>
        </div>
      </div>

      <div className="radar-body">
        <div className="radar-canvas-wrap" ref={containerRef}>
          <canvas
            ref={canvasRef}
            width={RADAR_SIZE}
            height={RADAR_SIZE}
            className={`radar-canvas ${hoveredEvent ? 'cursor-pointer' : ''}`}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          />

          {hoveredEvent && (
            <div
              className="radar-tooltip"
              style={{
                left: `${Math.min(Math.max(tooltipPos.x + 14, 12), (containerRef.current?.clientWidth || 460) - 210)}px`,
                top: `${Math.max(tooltipPos.y - 12, 12)}px`,
              }}
            >
              <div className="radar-tooltip-head">
                <span
                  className={`radar-tooltip-badge ${
                    hoveredEvent.isPlayerKill
                      ? 'kill'
                      : hoveredEvent.isEarlyDeath
                        ? 'early'
                        : 'death'
                  }`}
                >
                  {hoveredEvent.isPlayerKill
                    ? 'Кіл'
                    : hoveredEvent.isEarlyDeath
                      ? 'Рання смерть (<25с)'
                      : 'Смерть'}
                </span>
                <span className="mono radar-tooltip-round">
                  R{hoveredEvent.roundNumber} · {hoveredEvent.roundTimeSeconds.toFixed(1)}с
                </span>
              </div>

              <div className="radar-tooltip-row">
                <span className="muted">Зброя:</span>
                <strong>
                  {hoveredEvent.weapon}
                  {hoveredEvent.isHeadshot ? ' (HS)' : ''}
                </strong>
              </div>

              {hoveredEvent.opponent && (
                <div className="radar-tooltip-row">
                  <span className="muted">
                    {hoveredEvent.isPlayerKill ? 'Жертва:' : 'Вбивця:'}
                  </span>
                  <span>{hoveredEvent.opponent}</span>
                </div>
              )}

              {hoveredEvent.isOpening && (
                <div className="radar-tooltip-tag mono">
                  {hoveredEvent.isPlayerKill ? 'OPEN KILL' : 'OPEN DEATH'}
                </div>
              )}
            </div>
          )}
        </div>

        <aside className="radar-sidebar">
          <div className="radar-legend-card">
            <h4 className="radar-side-title">Легенда радару</h4>
            <ul className="radar-legend-list">
              <li>
                <span className="r-dot kill" />
                <span>Кіл гравця (жовтий центр — Headshot)</span>
              </li>
              <li>
                <span className="r-dot death" />
                <span>Смерть гравця (після 25с)</span>
              </li>
              <li>
                <span className="r-dot early-death" />
                <span>Рання смерть (&lt; 25с, пульсуючий контур)</span>
              </li>
              <li>
                <span className="r-line" />
                <span>Вектор пострілу при наведенні на точку</span>
              </li>
            </ul>
          </div>

          <div className="radar-stats-card">
            <h4 className="radar-side-title">Зведення по точках</h4>
            <div className="radar-stat-row">
              <span>Показано маркерів</span>
              <strong className="mono">{projectedMarkers.length}</strong>
            </div>
            <div className="radar-stat-row">
              <span>Кіли на радарі</span>
              <strong className="mono text-good">{counts.kills}</strong>
            </div>
            <div className="radar-stat-row">
              <span>Смерті на радарі</span>
              <strong className="mono text-danger">{counts.deaths}</strong>
            </div>
            <div className="radar-stat-row">
              <span>Ранні смерті (&lt;25с)</span>
              <strong className="mono text-danger">{counts.earlyDeaths}</strong>
            </div>
            {!mapConfig && (
              <p className="radar-fallback-note">
                Для карти <code className="mono">{mapName || 'Unknown'}</code> застосовано автоматичну тактичну сітку координат.
              </p>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
