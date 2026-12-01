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
const PLAYBACK_SPEEDS = [1, 2, 4];
const TRAJECTORY_FADE_SECONDS = 2.8;
const KILLFEED_FRESH_WINDOW_SECONDS = 5.0;

const TRAJECTORY_FILTERS = [
  { key: 'all', label: 'Усі' },
  { key: 'mine', label: 'Тільки мої' },
  { key: 'Smoke', label: 'Смок' },
  { key: 'Flash', label: 'Флеш' },
  { key: 'Molotov', label: 'Молік' },
  { key: 'HE', label: 'HE' },
];

const NADE_COLORS = {
  Smoke: { stroke: '#E2E8F0', glow: 'rgba(226, 232, 240, 0.75)', fill: '#F8FAFC' },
  Flash: { stroke: '#FDE047', glow: 'rgba(253, 224, 71, 0.85)', fill: '#FEF9C3' },
  Molotov: { stroke: '#FB923C', glow: 'rgba(251, 146, 60, 0.85)', fill: '#F97316' },
  HE: { stroke: '#FF2A44', glow: 'rgba(255, 42, 68, 0.85)', fill: '#FF2A44' },
  Decoy: { stroke: '#94A3B8', glow: 'rgba(148, 163, 184, 0.65)', fill: '#CBD5E1' },
};

function getNadeStyle(type) {
  return NADE_COLORS[type] || NADE_COLORS.Smoke;
}

function normalizeMapKey(mapName) {
  if (!mapName) return '';
  return mapName.trim().toLowerCase().replace(/^maps[\\/]/, '').replace(/\.bsp$/, '');
}

function formatClock(seconds) {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpAngleDeg(a, b, t) {
  const diff = ((b - a + 540) % 360) - 180;
  return a + diff * t;
}

function getGrenadeTimings(g) {
  const det = g.detonateTimeSeconds ?? g.startSeconds ?? 0;
  const throwT =
    g.throwTimeSeconds != null && g.throwTimeSeconds <= det
      ? g.throwTimeSeconds
      : g.trajectory?.length > 0
        ? g.trajectory[0].timeSeconds
        : Math.max(0, det - 1.2);
  const endT = g.endTimeSeconds ?? g.endSeconds ?? det + 1.5;
  return { throwT, det, endT };
}

function sampleTrajectoryAtTime(trajectory, timeSec) {
  if (!trajectory || trajectory.length === 0) return null;
  if (timeSec <= trajectory[0].timeSeconds) {
    return { x: trajectory[0].x, y: trajectory[0].y, upToIndex: 0 };
  }
  const lastIdx = trajectory.length - 1;
  if (timeSec >= trajectory[lastIdx].timeSeconds) {
    return { x: trajectory[lastIdx].x, y: trajectory[lastIdx].y, upToIndex: lastIdx };
  }

  for (let i = 0; i < lastIdx; i++) {
    const a = trajectory[i];
    const b = trajectory[i + 1];
    if (timeSec >= a.timeSeconds && timeSec <= b.timeSeconds) {
      const dt = b.timeSeconds - a.timeSeconds;
      const ratio = dt > 0.0001 ? (timeSec - a.timeSeconds) / dt : 0;
      return {
        x: lerp(a.x, b.x, ratio),
        y: lerp(a.y, b.y, ratio),
        upToIndex: i,
      };
    }
  }
  return { x: trajectory[lastIdx].x, y: trajectory[lastIdx].y, upToIndex: lastIdx };
}

function estimateBounceTime(bounce, trajectory) {
  if (!trajectory || trajectory.length === 0) return 0;
  let bestTime = trajectory[0].timeSeconds;
  let bestDistSq = Infinity;
  for (const pt of trajectory) {
    const dx = pt.x - bounce.x;
    const dy = pt.y - bounce.y;
    const dSq = dx * dx + dy * dy;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestTime = pt.timeSeconds;
    }
  }
  return bestTime;
}

function createProjector(mapConfig, radarEvents, roundReplays) {
  if (mapConfig) {
    return {
      scale: mapConfig.scale,
      project: (x, y) => {
        if (x === null || x === undefined || y === null || y === undefined) return null;
        return {
          x: (x - mapConfig.pos_x) / mapConfig.scale,
          y: (mapConfig.pos_y - y) / mapConfig.scale,
        };
      },
    };
  }

  const xs = [];
  const ys = [];
  for (const ev of radarEvents || []) {
    if (ev.attackerX != null && ev.attackerY != null) {
      xs.push(ev.attackerX);
      ys.push(ev.attackerY);
    }
    if (ev.victimX != null && ev.victimY != null) {
      xs.push(ev.victimX);
      ys.push(ev.victimY);
    }
  }
  for (const r of roundReplays || []) {
    for (const f of r.frames || []) {
      for (const p of f.players || []) {
        xs.push(p.x);
        ys.push(p.y);
      }
    }
  }

  if (xs.length === 0) {
    return { scale: 5.0, project: () => null };
  }

  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const span = Math.max(maxX - minX, maxY - minY, 1200);
  const padding = span * 0.14;
  const worldSize = span + padding * 2;
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const originX = centerX - worldSize / 2;
  const originY = centerY + worldSize / 2;
  const scale = worldSize / RADAR_SIZE;

  return {
    scale,
    project: (x, y) => {
      if (x === null || x === undefined || y === null || y === undefined) return null;
      return {
        x: (x - originX) / scale,
        y: (originY - y) / scale,
      };
    },
  };
}

function drawFallbackGrid(ctx, size, mapName) {
  ctx.fillStyle = '#09090C';
  ctx.fillRect(0, 0, size, size);

  const step = size / 16;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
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

  ctx.strokeStyle = 'rgba(255, 42, 68, 0.14)';
  ctx.lineWidth = 1.5;
  for (const radiusFactor of [0.18, 0.32, 0.44]) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * radiusFactor, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(156, 163, 175, 0.55)';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`TACTICAL GRID · ${(mapName || 'CUSTOM MAP').toUpperCase()}`, 24, 38);
}

function getInterpolatedPlayers(frames, timeSeconds) {
  if (!frames || frames.length === 0) return [];
  if (timeSeconds <= frames[0].timeSeconds) return frames[0].players || [];
  const last = frames[frames.length - 1];
  if (timeSeconds >= last.timeSeconds) return last.players || [];

  let lo = 0;
  let hi = frames.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].timeSeconds <= timeSeconds) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const frameA = frames[lo];
  const frameB = frames[hi];
  const dt = frameB.timeSeconds - frameA.timeSeconds;
  const alpha = dt > 0.001 ? Math.max(0, Math.min(1, (timeSeconds - frameA.timeSeconds) / dt)) : 0;

  const mapB = new Map();
  for (const pb of frameB.players || []) {
    mapB.set(pb.steamId, pb);
  }

  const interpolated = [];
  for (const pa of frameA.players || []) {
    const pb = mapB.get(pa.steamId);
    if (!pb) {
      if (alpha < 0.5) interpolated.push(pa);
      continue;
    }
    interpolated.push({
      ...pa,
      x: lerp(pa.x, pb.x, alpha),
      y: lerp(pa.y, pb.y, alpha),
      yaw: lerpAngleDeg(pa.yaw, pb.yaw, alpha),
      hp: alpha < 0.5 ? pa.hp : pb.hp,
      activeWeapon: alpha < 0.5 ? pa.activeWeapon : pb.activeWeapon,
      isFlashed: pa.isFlashed || (alpha >= 0.5 && pb.isFlashed),
    });
  }

  return interpolated;
}

function drawFullGrenadeTrajectory(ctx, grenade, project, options) {
  const { isHighlighted, alpha, lineWidth, dashed, drawEndpoints } = options;
  const pts = (grenade.trajectory || [])
    .map((p) => project(p.x, p.y))
    .filter(Boolean);

  if (pts.length < 2 || alpha <= 0.01) return;
  const style = getNadeStyle(grenade.type);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }

  ctx.strokeStyle = style.stroke;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (isHighlighted) {
    ctx.shadowColor = style.glow;
    ctx.shadowBlur = 12;
  } else if (dashed) {
    ctx.setLineDash([7, 5]);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.shadowBlur = 0;

  for (const b of grenade.bounces || []) {
    const bp = project(b.x, b.y);
    if (!bp) continue;
    ctx.beginPath();
    ctx.arc(bp.x, bp.y, isHighlighted ? 5.5 : 4, 0, Math.PI * 2);
    ctx.fillStyle = '#08080A';
    ctx.fill();
    ctx.lineWidth = isHighlighted ? 2.4 : 1.8;
    ctx.strokeStyle = style.stroke;
    ctx.stroke();
  }

  if (drawEndpoints) {
    const startPt = pts[0];
    ctx.beginPath();
    ctx.arc(startPt.x, startPt.y, isHighlighted ? 6 : 4, 0, Math.PI * 2);
    ctx.fillStyle = style.fill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#08080A';
    ctx.stroke();

    const endPt = pts[pts.length - 1];
    ctx.beginPath();
    ctx.arc(endPt.x, endPt.y, isHighlighted ? 11 : 6, 0, Math.PI * 2);
    ctx.strokeStyle = style.stroke;
    ctx.lineWidth = isHighlighted ? 2.6 : 1.6;
    ctx.stroke();
  }

  ctx.restore();
}

export default function RadarMap({
  mapName,
  targetSteamId,
  radarEvents = [],
  roundReplays = [],
  selectedRound,
  onSelectRound,
  jumpRequest = null,
  highlightedGrenadeId = null,
  onClearHighlightedGrenade = null,
  showBackToMistakes = false,
  onBackToMistakes = null,
}) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  const hasReplayData = useMemo(
    () => (roundReplays || []).some((r) => r.frames && r.frames.length > 0),
    [roundReplays]
  );

  const [viewMode, setViewMode] = useState(hasReplayData ? 'replay' : 'overview');
  const [overviewFilter, setOverviewFilter] = useState('all');
  // Static full-round trajectories OFF by default — dynamic time-synced trajectories are active!
  const [showAllStaticTrajectories, setShowAllStaticTrajectories] = useState(false);
  const [trajectoryFilter, setTrajectoryFilter] = useState('all');
  const [liveOnlyKillfeed, setLiveOnlyKillfeed] = useState(false);

  const [radarImg, setRadarImg] = useState(null);
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);

  const mapKey = useMemo(() => normalizeMapKey(mapName), [mapName]);
  const mapConfig = MAP_RADAR_CONFIG[mapKey] || null;

  useEffect(() => {
    setViewMode(hasReplayData ? 'replay' : 'overview');
  }, [hasReplayData, mapName]);

  const activeRoundReplay = useMemo(() => {
    if (!roundReplays || roundReplays.length === 0) return null;
    return (
      roundReplays.find((r) => r.roundNumber === selectedRound) ||
      roundReplays.find((r) => r.frames && r.frames.length > 0) ||
      roundReplays[0]
    );
  }, [roundReplays, selectedRound]);

  const maxReplayDuration = useMemo(() => {
    if (!activeRoundReplay) return 115;
    const lastFrameTime =
      activeRoundReplay.frames?.length > 0
        ? activeRoundReplay.frames[activeRoundReplay.frames.length - 1].timeSeconds
        : 0;
    return Math.max(activeRoundReplay.durationSeconds || 0, lastFrameTime, 10);
  }, [activeRoundReplay]);

  useEffect(() => {
    setCurrentTime(0);
    setIsPlaying(false);
  }, [activeRoundReplay?.roundNumber]);

  useEffect(() => {
    if (!jumpRequest) return;
    if (hasReplayData) {
      setViewMode('replay');
    }
    const targetSec = Math.max(0, Math.min(jumpRequest.time ?? 0, maxReplayDuration));
    setCurrentTime(targetSec);
    setIsPlaying(Boolean(jumpRequest.autoPlay));
  }, [jumpRequest, hasReplayData, maxReplayDuration]);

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
    img.src = `/radars/${mapKey}.png`;

    return () => {
      cancelled = true;
    };
  }, [mapKey, mapConfig]);

  useEffect(() => {
    if (!isPlaying || viewMode !== 'replay' || !activeRoundReplay) return;

    let rafId = null;
    let lastTs = performance.now();

    const step = (ts) => {
      const dtSec = Math.min((ts - lastTs) / 1000, 0.1);
      lastTs = ts;

      setCurrentTime((prev) => {
        const next = prev + dtSec * speed;
        if (next >= maxReplayDuration) {
          setIsPlaying(false);
          return maxReplayDuration;
        }
        return next;
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [isPlaying, speed, viewMode, activeRoundReplay, maxReplayDuration]);

  const { scale: worldScale, project } = useMemo(
    () => createProjector(mapConfig, radarEvents, roundReplays),
    [mapConfig, radarEvents, roundReplays]
  );

  const overviewCounts = useMemo(() => {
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
    return { all: radarEvents.length, kills, deaths, earlyDeaths };
  }, [radarEvents]);

  const filteredOverviewEvents = useMemo(() => {
    switch (overviewFilter) {
      case 'kills':
        return radarEvents.filter((ev) => ev.isPlayerKill);
      case 'deaths':
        return radarEvents.filter((ev) => !ev.isPlayerKill);
      case 'earlyDeaths':
        return radarEvents.filter((ev) => !ev.isPlayerKill && ev.isEarlyDeath);
      default:
        return radarEvents;
    }
  }, [radarEvents, overviewFilter]);

  const projectedOverviewMarkers = useMemo(() => {
    return filteredOverviewEvents
      .map((ev) => {
        const attackerPt = project(ev.attackerX, ev.attackerY);
        const victimPt = project(ev.victimX, ev.victimY);
        const primary = ev.isPlayerKill ? attackerPt || victimPt : victimPt || attackerPt;
        if (!primary) return null;
        return { event: ev, x: primary.x, y: primary.y, attackerPt, victimPt };
      })
      .filter(Boolean);
  }, [filteredOverviewEvents, project]);

  useEffect(() => {
    setHoveredIndex(null);
  }, [overviewFilter, viewMode, mapName]);

  const livePlayers = useMemo(() => {
    if (viewMode !== 'replay' || !activeRoundReplay) return [];
    return getInterpolatedPlayers(activeRoundReplay.frames, currentTime);
  }, [viewMode, activeRoundReplay, currentTime]);

  const aliveCounts = useMemo(() => {
    let ct = 0;
    let t = 0;
    for (const p of livePlayers) {
      if (p.team === 'CT') ct++;
      else if (p.team === 'T') t++;
    }
    return { ct, t };
  }, [livePlayers]);

  const highlightedGrenade = useMemo(() => {
    if (!highlightedGrenadeId || !activeRoundReplay?.grenades) return null;
    return activeRoundReplay.grenades.find((g) => g.id === highlightedGrenadeId) || null;
  }, [highlightedGrenadeId, activeRoundReplay]);

  const visibleKillfeed = useMemo(() => {
    const allKills = activeRoundReplay?.kills || [];
    if (!liveOnlyKillfeed) return allKills;
    return allKills.filter((k) => k.timeSeconds <= currentTime);
  }, [activeRoundReplay, liveOnlyKillfeed, currentTime]);

  const matchesTrajectoryFilter = (g) => {
    if (trajectoryFilter === 'all') return true;
    if (trajectoryFilter === 'mine') return Boolean(g.isTargetPlayer);
    return g.type === trajectoryFilter;
  };

  // Main Canvas Renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (viewMode === 'replay' && activeRoundReplay) {
      ctx.clearRect(0, 0, RADAR_SIZE, RADAR_SIZE);

      if (radarImg) {
        ctx.drawImage(radarImg, 0, 0, RADAR_SIZE, RADAR_SIZE);
        ctx.fillStyle = 'rgba(8, 8, 10, 0.22)';
        ctx.fillRect(0, 0, RADAR_SIZE, RADAR_SIZE);
      } else {
        drawFallbackGrid(ctx, RADAR_SIZE, mapName);
      }

      const grenades = activeRoundReplay.grenades || [];

      // 1. Optional static trajectories (ONLY when user explicitly toggles it ON)
      if (showAllStaticTrajectories) {
        for (const g of grenades) {
          if (g.id === highlightedGrenadeId) continue;
          if (!matchesTrajectoryFilter(g)) continue;
          if (!g.trajectory || g.trajectory.length < 2) continue;

          drawFullGrenadeTrajectory(ctx, g, project, {
            isHighlighted: false,
            alpha: 0.4,
            lineWidth: 2.1,
            dashed: true,
            drawEndpoints: true,
          });
        }
      }

      // 2. Dynamic time-synced grenade trajectories:
      //    - Before throw: hidden
      //    - In flight: progressively drawn from throw origin to live position, bounces appear as reached
      //    - After detonation: fades smoothly from 0.72 -> 0 over 2.8s, then disappears cleanly
      for (const g of grenades) {
        if (g.id === highlightedGrenadeId) continue;
        if (!matchesTrajectoryFilter(g)) continue;
        if (!g.trajectory || g.trajectory.length < 2) continue;

        const { throwT, det } = getGrenadeTimings(g);
        if (currentTime < throwT) continue;

        const style = getNadeStyle(g.type);

        if (currentTime <= det) {
          // Progressive in-flight rendering
          const sampled = sampleTrajectoryAtTime(g.trajectory, currentTime);
          if (!sampled) continue;
          const headPt = project(sampled.x, sampled.y);
          const firstPt = project(g.trajectory[0].x, g.trajectory[0].y);
          if (!headPt || !firstPt) continue;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(firstPt.x, firstPt.y);
          for (let i = 1; i <= sampled.upToIndex; i++) {
            const p = project(g.trajectory[i].x, g.trajectory[i].y);
            if (p) ctx.lineTo(p.x, p.y);
          }
          ctx.lineTo(headPt.x, headPt.y);
          ctx.strokeStyle = style.stroke;
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.shadowColor = style.glow;
          ctx.shadowBlur = 10;
          ctx.stroke();

          // Reveal bounce dots ONLY once grenade reaches them
          ctx.shadowBlur = 0;
          for (const b of g.bounces || []) {
            const bTime = estimateBounceTime(b, g.trajectory);
            if (currentTime < bTime) continue;
            const bp = project(b.x, b.y);
            if (!bp) continue;
            ctx.beginPath();
            ctx.arc(bp.x, bp.y, 4.6, 0, Math.PI * 2);
            ctx.fillStyle = '#08080A';
            ctx.fill();
            ctx.strokeStyle = style.stroke;
            ctx.lineWidth = 2.2;
            ctx.stroke();
          }

          // Glowing projectile head
          ctx.shadowColor = style.glow;
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(headPt.x, headPt.y, 6.2, 0, Math.PI * 2);
          ctx.fillStyle = style.fill;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#08080A';
          ctx.stroke();
          ctx.restore();
        } else {
          // Smooth post-detonation fade-out over TRAJECTORY_FADE_SECONDS (2.8s)
          const fadeAge = currentTime - det;
          if (fadeAge <= TRAJECTORY_FADE_SECONDS) {
            const fadeAlpha = 0.72 * (1 - fadeAge / TRAJECTORY_FADE_SECONDS);
            drawFullGrenadeTrajectory(ctx, g, project, {
              isHighlighted: false,
              alpha: fadeAlpha,
              lineWidth: 2.6,
              dashed: false,
              drawEndpoints: false,
            });
          }
        }
      }

      // 3. Active detonated grenade effects (Smoke 20s, Molotov 7s, Flash 1.5s, HE 1.0s)
      for (const g of grenades) {
        const { det, endT } = getGrenadeTimings(g);
        if (currentTime < det || currentTime > endT) continue;
        const pt = project(g.x, g.y);
        if (!pt) continue;

        const age = currentTime - det;
        const remaining = endT - currentTime;

        if (g.type === 'Smoke') {
          const radius = Math.max(24, 144 / worldScale);
          const fadeIn = Math.min(1, age / 0.7);
          const fadeOut = Math.min(1, remaining / 1.4);
          const alpha = 0.74 * fadeIn * fadeOut;

          const grad = ctx.createRadialGradient(pt.x, pt.y, radius * 0.15, pt.x, pt.y, radius);
          grad.addColorStop(0, `rgba(226, 232, 240, ${alpha.toFixed(2)})`);
          grad.addColorStop(0.75, `rgba(148, 163, 184, ${(alpha * 0.85).toFixed(2)})`);
          grad.addColorStop(1, 'rgba(148, 163, 184, 0)');

          ctx.save();
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.strokeStyle = `rgba(226, 232, 240, ${(alpha * 0.65).toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        } else if (g.type === 'Molotov') {
          const radius = Math.max(22, 128 / worldScale);
          const fadeOut = Math.min(1, remaining / 0.8);
          const flicker = 0.88 + 0.12 * Math.sin(currentTime * 16 + pt.x);
          const alpha = 0.68 * fadeOut * flicker;

          const grad = ctx.createRadialGradient(pt.x, pt.y, radius * 0.1, pt.x, pt.y, radius);
          grad.addColorStop(0, `rgba(253, 224, 71, ${(alpha * 0.9).toFixed(2)})`);
          grad.addColorStop(0.45, `rgba(249, 115, 22, ${alpha.toFixed(2)})`);
          grad.addColorStop(0.85, `rgba(220, 38, 38, ${(alpha * 0.7).toFixed(2)})`);
          grad.addColorStop(1, 'rgba(220, 38, 38, 0)');

          ctx.save();
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.strokeStyle = `rgba(251, 146, 60, ${(alpha * 0.85).toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.stroke();
          ctx.restore();
        } else if (g.type === 'Flash') {
          const progress = Math.min(1, age / 1.5);
          const radius = 14 + progress * 34;
          const alpha = Math.max(0, 1 - progress);

          ctx.save();
          const grad = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, radius);
          grad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(2)})`);
          grad.addColorStop(0.5, `rgba(254, 240, 138, ${(alpha * 0.75).toFixed(2)})`);
          grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();

          ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.9).toFixed(2)})`;
          ctx.lineWidth = 2;
          for (let r = 0; r < 8; r++) {
            const a = (r * Math.PI) / 4;
            ctx.beginPath();
            ctx.moveTo(pt.x + Math.cos(a) * 5, pt.y + Math.sin(a) * 5);
            ctx.lineTo(pt.x + Math.cos(a) * (radius * 0.75), pt.y + Math.sin(a) * (radius * 0.75));
            ctx.stroke();
          }
          ctx.restore();
        } else if (g.type === 'HE') {
          const progress = Math.min(1, age / 1.0);
          const radius = 12 + progress * 32;
          const alpha = Math.max(0, 1 - progress);

          ctx.save();
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 42, 68, ${(alpha * 0.38).toFixed(2)})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(255, 42, 68, ${alpha.toFixed(2)})`;
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.restore();
        }
      }

      // 4. Spotlight highlighted grenade from UtilityPanel hover/click (ALWAYS full path!)
      if (highlightedGrenade) {
        drawFullGrenadeTrajectory(ctx, highlightedGrenade, project, {
          isHighlighted: true,
          alpha: 1,
          lineWidth: 4.2,
          dashed: false,
          drawEndpoints: true,
        });
      }

      // 5. Kill tracers + ground X markers
      for (const k of activeRoundReplay.kills || []) {
        if (currentTime < k.timeSeconds) continue;
        const age = currentTime - k.timeSeconds;
        const vPt = project(k.victimX, k.victimY);
        const aPt = project(k.attackerX, k.attackerY);

        if (vPt) {
          ctx.save();
          const xAlpha = age < 3.0 ? 0.92 : 0.4;
          ctx.strokeStyle =
            k.victimTeam === 'CT'
              ? `rgba(56, 189, 248, ${xAlpha})`
              : `rgba(245, 158, 11, ${xAlpha})`;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(vPt.x - 6, vPt.y - 6);
          ctx.lineTo(vPt.x + 6, vPt.y + 6);
          ctx.moveTo(vPt.x + 6, vPt.y - 6);
          ctx.lineTo(vPt.x - 6, vPt.y + 6);
          ctx.stroke();
          ctx.restore();
        }

        if (age <= 2.6 && aPt && vPt) {
          const lineAlpha = Math.max(0, 1 - age / 2.6);
          const isTargetAction =
            k.attackerSteamId === targetSteamId || k.victimSteamId === targetSteamId;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(aPt.x, aPt.y);
          ctx.lineTo(vPt.x, vPt.y);
          ctx.strokeStyle =
            k.attackerSteamId === targetSteamId
              ? `rgba(34, 197, 94, ${lineAlpha.toFixed(2)})`
              : k.victimSteamId === targetSteamId
                ? `rgba(255, 42, 68, ${lineAlpha.toFixed(2)})`
                : `rgba(248, 250, 252, ${(lineAlpha * 0.7).toFixed(2)})`;
          ctx.lineWidth = isTargetAction ? 3.2 : 2;
          ctx.setLineDash(isTargetAction ? [] : [6, 5]);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 6. All alive players + view direction cones + HP + flashed ring
      for (const p of livePlayers) {
        const pt = project(p.x, p.y);
        if (!pt) continue;

        const isTarget = p.steamId === targetSteamId;
        const isCT = p.team === 'CT';
        const baseColor = isCT ? '#38BDF8' : '#F59E0B';
        const coneColor = isCT ? 'rgba(56, 189, 248, 0.24)' : 'rgba(245, 158, 11, 0.24)';
        const canvasAngle = (-p.yaw * Math.PI) / 180;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.arc(pt.x, pt.y, isTarget ? 42 : 34, canvasAngle - 0.36, canvasAngle + 0.36);
        ctx.closePath();
        ctx.fillStyle = isTarget ? 'rgba(255, 42, 68, 0.3)' : coneColor;
        ctx.fill();
        ctx.restore();

        if (isTarget) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 16, 0, Math.PI * 2);
          ctx.strokeStyle = '#FF2A44';
          ctx.lineWidth = 3.2;
          ctx.shadowColor = 'rgba(255, 42, 68, 0.85)';
          ctx.shadowBlur = 10;
          ctx.stroke();
          ctx.restore();
        }

        const r = isTarget ? 10.5 : 9;

        // Realistic two-stage shrinking dashed flash arc (full white blind -> translucent amber decay / half-flash)
        let activeBlind = null;
        let bestPriority = -1;
        for (const be of activeRoundReplay.blindEvents || []) {
          if (be.victimSteamId !== p.steamId) continue;
          const start = be.startTimeSeconds ?? 0;
          const rawDur = be.durationSeconds ?? 0;
          const isHalf = be.isHalfFlash ?? rawDur < 1.75;
          const effDur =
            be.effectiveDurationSeconds ??
            (isHalf ? Math.min(rawDur * 0.6, 0.9) : Math.max(0.6, rawDur - 0.6));
          const fullDur =
            be.fullBlindDurationSeconds ??
            (isHalf ? Math.max(0, rawDur - 1.35) : Math.max(0.3, rawDur - 1.4));

          if (effDur > 0 && currentTime >= start && currentTime < start + effDur) {
            const elapsed = currentTime - start;
            const rem = start + effDur - currentTime;
            const inFullPhase = !isHalf && elapsed < fullDur;
            const priority = (inFullPhase ? 100 : 0) + rem;
            if (priority > bestPriority) {
              bestPriority = priority;
              activeBlind = { effDur, fullDur, elapsed, rem, isHalf, inFullPhase };
            }
          }
        }

        if (activeBlind) {
          const progress = Math.max(0, Math.min(1, activeBlind.rem / activeBlind.effDur));
          const isFadingOrHalf =
            activeBlind.isHalf || activeBlind.elapsed >= activeBlind.fullDur;
          ctx.save();
          ctx.beginPath();
          ctx.setLineDash([4, 3]);
          ctx.arc(pt.x, pt.y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
          ctx.strokeStyle = isFadingOrHalf
            ? 'rgba(250, 204, 21, 0.45)'
            : 'rgba(255, 255, 255, 0.95)';
          ctx.lineWidth = isFadingOrHalf ? 1.6 : 2.6;
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        ctx.save();
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fillStyle = baseColor;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = isTarget ? '#FFFFFF' : '#08080A';
        ctx.stroke();

        const tipX = pt.x + Math.cos(canvasAngle) * (r + 5);
        const tipY = pt.y + Math.sin(canvasAngle) * (r + 5);
        ctx.beginPath();
        ctx.moveTo(pt.x + Math.cos(canvasAngle) * (r - 2), pt.y + Math.sin(canvasAngle) * (r - 2));
        ctx.lineTo(tipX, tipY);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        const barW = 24;
        const barH = 3.5;
        const barX = pt.x - barW / 2;
        const barY = pt.y + r + 5;
        const hpRatio = Math.max(0, Math.min(1, (p.hp || 0) / 100));
        ctx.fillStyle = 'rgba(8, 8, 10, 0.88)';
        ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
        ctx.fillStyle = hpRatio > 0.5 ? '#22C55E' : hpRatio > 0.25 ? '#F59E0B' : '#FF2A44';
        ctx.fillRect(barX, barY, barW * hpRatio, barH);

        const label = p.name.length > 11 ? `${p.name.slice(0, 10)}…` : p.name;
        ctx.font = isTarget
          ? '700 13px "Inter", sans-serif'
          : '600 11.5px "Inter", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(8, 8, 10, 0.9)';
        ctx.fillText(label, pt.x + 1, barY + 16);
        ctx.fillStyle = isTarget ? '#FDA4AF' : '#F8FAFC';
        ctx.fillText(label, pt.x, barY + 15);
        ctx.restore();
      }

      return;
    }

    // Overview Mode (All Match Duels)
    const hasEarlyDeaths = projectedOverviewMarkers.some(
      (m) => !m.event.isPlayerKill && m.event.isEarlyDeath
    );
    let animationId = null;

    const renderOverview = (timestamp = 0) => {
      const pulse = (Math.sin(timestamp / 260) + 1) / 2;

      ctx.clearRect(0, 0, RADAR_SIZE, RADAR_SIZE);

      if (radarImg) {
        ctx.drawImage(radarImg, 0, 0, RADAR_SIZE, RADAR_SIZE);
        ctx.fillStyle = 'rgba(8, 8, 10, 0.26)';
        ctx.fillRect(0, 0, RADAR_SIZE, RADAR_SIZE);
      } else {
        drawFallbackGrid(ctx, RADAR_SIZE, mapName);
      }

      if (hoveredIndex !== null && projectedOverviewMarkers[hoveredIndex]) {
        const hovered = projectedOverviewMarkers[hoveredIndex];
        const { attackerPt, victimPt, event } = hovered;
        if (attackerPt && victimPt) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(attackerPt.x, attackerPt.y);
          ctx.lineTo(victimPt.x, victimPt.y);
          ctx.strokeStyle = event.isPlayerKill
            ? 'rgba(34, 197, 94, 0.95)'
            : 'rgba(255, 42, 68, 0.95)';
          ctx.lineWidth = 3.2;
          ctx.setLineDash([10, 6]);
          ctx.stroke();
          ctx.setLineDash([]);

          const secondary = event.isPlayerKill ? victimPt : attackerPt;
          ctx.beginPath();
          ctx.arc(secondary.x, secondary.y, 7.5, 0, Math.PI * 2);
          ctx.fillStyle = event.isPlayerKill
            ? 'rgba(34, 197, 94, 0.25)'
            : 'rgba(255, 42, 68, 0.25)';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = event.isPlayerKill ? '#4ADE80' : '#FF2A44';
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(secondary.x - 4, secondary.y - 4);
          ctx.lineTo(secondary.x + 4, secondary.y + 4);
          ctx.moveTo(secondary.x + 4, secondary.y - 4);
          ctx.lineTo(secondary.x - 4, secondary.y + 4);
          ctx.stroke();
          ctx.restore();
        }
      }

      projectedOverviewMarkers.forEach((marker, idx) => {
        const { x, y, event } = marker;
        const isHovered = idx === hoveredIndex;
        const isKill = event.isPlayerKill;
        const isEarly = !isKill && event.isEarlyDeath;

        if (isEarly) {
          const haloRadius = 15 + pulse * 13;
          ctx.beginPath();
          ctx.arc(x, y, haloRadius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 42, 68, ${(0.8 - pulse * 0.58).toFixed(2)})`;
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        if (isHovered) {
          ctx.beginPath();
          ctx.arc(x, y, 18, 0, Math.PI * 2);
          ctx.fillStyle = isKill ? 'rgba(34, 197, 94, 0.25)' : 'rgba(255, 42, 68, 0.28)';
          ctx.fill();
        }

        const radius = isHovered ? 11.5 : isEarly ? 10 : 8.5;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = isKill ? '#22C55E' : isEarly ? '#FF2A44' : '#E11D48';
        ctx.fill();
        ctx.lineWidth = isHovered ? 3 : 2.2;
        ctx.strokeStyle = isHovered ? '#FFFFFF' : '#08080A';
        ctx.stroke();

        if (event.isHeadshot && isKill) {
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          ctx.fillStyle = '#FEF08A';
          ctx.fill();
        } else if (isEarly) {
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
        }
      });

      if (hasEarlyDeaths) {
        animationId = requestAnimationFrame(renderOverview);
      }
    };

    renderOverview(0);
    return () => {
      if (animationId !== null) cancelAnimationFrame(animationId);
    };
  }, [
    viewMode,
    activeRoundReplay,
    livePlayers,
    currentTime,
    radarImg,
    mapName,
    project,
    worldScale,
    targetSteamId,
    showAllStaticTrajectories,
    trajectoryFilter,
    highlightedGrenadeId,
    highlightedGrenade,
    projectedOverviewMarkers,
    hoveredIndex,
  ]);

  const handleMouseMove = (e) => {
    if (viewMode !== 'overview') return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || projectedOverviewMarkers.length === 0) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = RADAR_SIZE / rect.width;
    const scaleY = RADAR_SIZE / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    let closestIdx = null;
    let closestDistSq = HOVER_HIT_RADIUS_PX * HOVER_HIT_RADIUS_PX;

    for (let i = 0; i < projectedOverviewMarkers.length; i++) {
      const dx = projectedOverviewMarkers[i].x - mx;
      const dy = projectedOverviewMarkers[i].y - my;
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
    viewMode === 'overview' && hoveredIndex !== null && projectedOverviewMarkers[hoveredIndex]
      ? projectedOverviewMarkers[hoveredIndex].event
      : null;

  const roundIndex = roundReplays.findIndex(
    (r) => r.roundNumber === activeRoundReplay?.roundNumber
  );

  const handlePrevRound = () => {
    if (roundIndex > 0) {
      onSelectRound?.(roundReplays[roundIndex - 1].roundNumber);
    }
  };

  const handleNextRound = () => {
    if (roundIndex >= 0 && roundIndex < roundReplays.length - 1) {
      onSelectRound?.(roundReplays[roundIndex + 1].roundNumber);
    }
  };

  const handleTogglePlay = () => {
    if (currentTime >= maxReplayDuration - 0.05) {
      setCurrentTime(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((p) => !p);
    }
  };

  const timelineMax = Math.max(maxReplayDuration, 10);

  const highlightedSummaryText = useMemo(() => {
    if (!highlightedGrenade) return null;
    const { throwT, det } = getGrenadeTimings(highlightedGrenade);
    const flashedCount = highlightedGrenade.flashedEnemies?.length || 0;
    const totalBlind = (highlightedGrenade.flashedEnemies || []).reduce(
      (acc, f) => acc + (f.duration || 0),
      0
    );
    let effect = '';
    if (highlightedGrenade.type === 'Flash') {
      effect =
        flashedCount > 0
          ? `Засліпила ${flashedCount} (${totalBlind.toFixed(1)}с)`
          : '0 засліплених';
    } else if (highlightedGrenade.type === 'HE' || highlightedGrenade.type === 'Molotov') {
      effect =
        highlightedGrenade.damage > 0
          ? `-${highlightedGrenade.damage} HP урону`
          : '0 урону';
    } else {
      effect = `Дим ${Math.max(1, (highlightedGrenade.endTimeSeconds ?? highlightedGrenade.endSeconds) - det).toFixed(0)}с`;
    }

    return {
      throwClock: formatClock(throwT),
      detClock: formatClock(det),
      bounces: highlightedGrenade.bounces?.length || 0,
      effect,
    };
  }, [highlightedGrenade]);

  return (
    <section className="panel radar-panel">
      <div className="panel-header radar-header">
        <div className="radar-header-text">
          <div className="radar-title-row">
            <h3 className="panel-title">
              {viewMode === 'replay' ? '2D-реплей раунду (Refrag View)' : 'Загальна карта дуелей матчу'}
            </h3>
            <span className="pill pill-crimson mono">
              {mapConfig ? `${mapConfig.label} (${mapKey})` : mapName || 'Unknown'}
            </span>
            {showBackToMistakes && onBackToMistakes && (
              <button
                type="button"
                className="btn-back-mistakes"
                onClick={onBackToMistakes}
              >
                ← Назад до моїх помилок
              </button>
            )}
          </div>
          <p className="panel-subtitle">
            {viewMode === 'replay'
              ? 'Живе відтворення раунду: гравці, динамічні траєкторії гранат у польоті, дими, моліки й синхронізований CS2 кілфід.'
              : 'Наведіть на точку, щоб побачити вектор пострілу, раунд, час та зброю. Пульсуючі червоні точки — ранні смерті <25с.'}
          </p>
        </div>

        <div className="radar-mode-controls">
          <div className="mode-switch" role="tablist" aria-label="Режим радару">
            <button
              type="button"
              className={`mode-btn ${viewMode === 'replay' ? 'active' : ''}`}
              onClick={() => setViewMode('replay')}
              disabled={!hasReplayData}
            >
              ▶ 2D-реплей раунду
            </button>
            <button
              type="button"
              className={`mode-btn ${viewMode === 'overview' ? 'active' : ''}`}
              onClick={() => {
                setIsPlaying(false);
                setViewMode('overview');
              }}
            >
              ◎ Карта дуелей
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'replay' && activeRoundReplay ? (
        <>
          <div className="replay-round-bar">
            <div className="round-nav-group">
              <button
                type="button"
                className="btn-icon-sq"
                onClick={handlePrevRound}
                disabled={roundIndex <= 0}
                aria-label="Попередній раунд"
              >
                ◀
              </button>
              <select
                className="round-select mono"
                value={activeRoundReplay.roundNumber}
                onChange={(e) => onSelectRound?.(Number(e.target.value))}
                aria-label="Вибір раунду для 2D-реплею"
              >
                {roundReplays.map((r) => (
                  <option key={r.roundNumber} value={r.roundNumber}>
                    Раунд {r.roundNumber} · {r.playerSide} ·{' '}
                    {r.result === 'Win' ? 'Перемога' : r.result === 'Loss' ? 'Поразка' : r.result} (
                    {r.kills?.length || 0} кілів, {r.grenades?.length || 0} гранат)
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn-icon-sq"
                onClick={handleNextRound}
                disabled={roundIndex < 0 || roundIndex >= roundReplays.length - 1}
                aria-label="Наступний раунд"
              >
                ▶
              </button>
            </div>

            <div className="replay-round-badges mono">
              <span className={`side-tag side-${(activeRoundReplay.playerSide || '').toLowerCase()}`}>
                ВИ: {activeRoundReplay.playerSide}
              </span>
              <span
                className={`result-badge ${
                  activeRoundReplay.result === 'Win' ? 'win' : 'loss'
                }`}
              >
                {activeRoundReplay.result === 'Win' ? 'Перемога' : 'Поразка'}
              </span>
              <span className="alive-counter">
                <span className="ct-txt">CT {aliveCounts.ct}</span>
                <span className="muted">vs</span>
                <span className="t-txt">{aliveCounts.t} T</span>
              </span>
            </div>
          </div>

          <div className="trajectory-toolbar">
            <label className="traj-toggle">
              <input
                type="checkbox"
                checked={showAllStaticTrajectories}
                onChange={(e) => setShowAllStaticTrajectories(e.target.checked)}
              />
              <span>Показати всі траєкторії раунду статично</span>
            </label>

            <div className="traj-filter-pills" role="group" aria-label="Фільтр траєкторій гранат">
              {TRAJECTORY_FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`traj-pill ${trajectoryFilter === f.key ? 'active' : ''}`}
                  onClick={() => setTrajectoryFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="overview-filter-bar">
          <div className="filter-tabs" role="tablist" aria-label="Фільтри дуелей">
            <button
              type="button"
              className={`filter-tab ${overviewFilter === 'all' ? 'active' : ''}`}
              onClick={() => setOverviewFilter('all')}
            >
              Усі дуелі <span className="mono">{overviewCounts.all}</span>
            </button>
            <button
              type="button"
              className={`filter-tab ${overviewFilter === 'deaths' ? 'active' : ''}`}
              onClick={() => setOverviewFilter('deaths')}
            >
              Тільки смерті <span className="mono">{overviewCounts.deaths}</span>
            </button>
            <button
              type="button"
              className={`filter-tab danger ${overviewFilter === 'earlyDeaths' ? 'active' : ''}`}
              onClick={() => setOverviewFilter('earlyDeaths')}
            >
              Ранні смерті (&lt;25с) <span className="mono">{overviewCounts.earlyDeaths}</span>
            </button>
            <button
              type="button"
              className={`filter-tab good ${overviewFilter === 'kills' ? 'active' : ''}`}
              onClick={() => setOverviewFilter('kills')}
            >
              Тільки кіли <span className="mono">{overviewCounts.kills}</span>
            </button>
          </div>
        </div>
      )}

      <div className="radar-body">
        <div className="radar-stage">
          <div className="radar-canvas-wrap" ref={containerRef}>
            <canvas
              ref={canvasRef}
              width={RADAR_SIZE}
              height={RADAR_SIZE}
              className={`radar-canvas ${hoveredEvent ? 'cursor-pointer' : ''}`}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
            />

            {viewMode === 'replay' && activeRoundReplay && (
              <div className="radar-hud-clock mono">
                {formatClock(currentTime)}
              </div>
            )}

            {viewMode === 'replay' && highlightedGrenade && highlightedSummaryText && (
              <div className="radar-nade-banner">
                <div className="radar-nade-banner-top">
                  <span className={`grenade-badge nade-${highlightedGrenade.type.toLowerCase()}`}>
                    {highlightedGrenade.type}
                  </span>
                  <strong className="radar-nade-thrower">{highlightedGrenade.throwerName}</strong>
                  <span className="mono muted">
                    {highlightedSummaryText.throwClock} → {highlightedSummaryText.detClock}
                  </span>
                  {onClearHighlightedGrenade && (
                    <button
                      type="button"
                      className="radar-nade-close"
                      onClick={onClearHighlightedGrenade}
                      aria-label="Скинути підсвічування гранати"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <div className="radar-nade-banner-sub mono">
                  <span>{highlightedSummaryText.effect}</span>
                  {highlightedSummaryText.bounces > 0 && (
                    <span>· Відскоків: {highlightedSummaryText.bounces}</span>
                  )}
                </div>
              </div>
            )}

            {hoveredEvent && (
              <div
                className="radar-tooltip"
                style={{
                  left: `${Math.min(
                    Math.max(tooltipPos.x + 14, 12),
                    (containerRef.current?.clientWidth || 460) - 210
                  )}px`,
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

          {viewMode === 'replay' && activeRoundReplay && (
            <div className="replay-controls">
              <div className="replay-controls-top">
                <div className="replay-buttons">
                  <button
                    type="button"
                    className="btn-play"
                    onClick={handleTogglePlay}
                    aria-label={isPlaying ? 'Пауза' : 'Відтворити'}
                  >
                    {isPlaying ? '⏸ Пауза' : '▶ Грати'}
                  </button>
                  <button
                    type="button"
                    className="btn-icon-sq"
                    onClick={() => {
                      setIsPlaying(false);
                      setCurrentTime(0);
                    }}
                    title="Спочатку раунду"
                    aria-label="Спочатку"
                  >
                    ↺
                  </button>
                </div>

                <div className="replay-time-readout mono">
                  {formatClock(currentTime)}{' '}
                  <span className="muted">/ {formatClock(timelineMax)}</span>
                </div>

                <div className="speed-group" aria-label="Швидкість відтворення">
                  {PLAYBACK_SPEEDS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={`speed-btn mono ${speed === s ? 'active' : ''}`}
                      onClick={() => setSpeed(s)}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="scrubber-wrap">
                <div className="scrubber-markers" aria-hidden="true">
                  {(activeRoundReplay.kills || []).map((k, idx) => {
                    const pct = Math.min(100, Math.max(0, (k.timeSeconds / timelineMax) * 100));
                    const cls =
                      k.attackerSteamId === targetSteamId
                        ? 'pin-kill'
                        : k.victimSteamId === targetSteamId
                          ? 'pin-death'
                          : 'pin-other-kill';
                    return (
                      <span
                        key={`k-${idx}`}
                        className={`scrubber-pin ${cls}`}
                        style={{ left: `${pct}%` }}
                        title={`${formatClock(k.timeSeconds)} · ${k.attackerName} [${k.weapon}] ${k.victimName}`}
                      />
                    );
                  })}
                  {(activeRoundReplay.grenades || []).map((g, idx) => {
                    const { det } = getGrenadeTimings(g);
                    const pct = Math.min(100, Math.max(0, (det / timelineMax) * 100));
                    return (
                      <span
                        key={`g-${idx}`}
                        className={`scrubber-nade nade-dot-${(g.type || '').toLowerCase()}`}
                        style={{ left: `${pct}%` }}
                        title={`${formatClock(det)} · ${g.type} (${g.throwerName})`}
                      />
                    );
                  })}
                </div>

                <input
                  type="range"
                  min={0}
                  max={timelineMax}
                  step={0.05}
                  value={Math.min(currentTime, timelineMax)}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setCurrentTime(Number(e.target.value));
                  }}
                  className="replay-scrubber"
                  aria-label="Час раунду"
                />

                <div className="scrubber-ticks mono">
                  <span>0:00</span>
                  <span>{formatClock(timelineMax * 0.25)}</span>
                  <span>{formatClock(timelineMax * 0.5)}</span>
                  <span>{formatClock(timelineMax * 0.75)}</span>
                  <span>{formatClock(timelineMax)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Ultra-compact horizontal legend strip below player/map */}
          <div className="compact-legend-strip">
            {viewMode === 'replay' ? (
              <>
                <span className="cl-item"><span className="cl-dot ct-dot" />CT</span>
                <span className="cl-item"><span className="cl-dot t-dot" />T</span>
                <span className="cl-item"><span className="cl-dot target-dot" />Ви</span>
                <span className="cl-sep" />
                <span className="cl-item"><span className="cl-line line-smoke" />Smoke</span>
                <span className="cl-item"><span className="cl-line line-flash" />Flash</span>
                <span className="cl-item"><span className="cl-line line-molotov" />Molotov</span>
                <span className="cl-item"><span className="cl-line line-he" />HE</span>
                <span className="cl-item"><span className="cl-bounce" />Відскік</span>
              </>
            ) : (
              <>
                <span className="cl-item"><span className="cl-dot kill" />Кіл (жовтий центр — HS)</span>
                <span className="cl-item"><span className="cl-dot death" />Смерть</span>
                <span className="cl-item"><span className="cl-dot early-death" />Рання смерть (&lt;25с)</span>
                <span className="cl-item"><span className="cl-line line-he" />Вектор дуелі</span>
              </>
            )}
          </div>
        </div>

        {/* Right Column (320px): Live CS2-style Killfeed or Duel Summary */}
        <aside className="radar-sidebar">
          {viewMode === 'replay' && activeRoundReplay ? (
            <div className="radar-stats-card killfeed-panel">
              <div className="killfeed-head">
                <h4 className="radar-side-title killfeed-title">
                  Кілфід R{activeRoundReplay.roundNumber}
                </h4>
                <button
                  type="button"
                  className={`live-toggle-btn mono ${liveOnlyKillfeed ? 'active' : ''}`}
                  onClick={() => setLiveOnlyKillfeed((v) => !v)}
                  title="Показувати лише вбивства, які вже відбулися до поточного часу"
                >
                  ● Тільки live
                </button>
              </div>

              {visibleKillfeed.length === 0 ? (
                <p className="radar-fallback-note">
                  {liveOnlyKillfeed
                    ? 'До цього моменту раунду ще не було вбивств.'
                    : 'У цьому раунді кілів не зафіксовано.'}
                </p>
              ) : (
                <div className="replay-killfeed cs2-killfeed">
                  {visibleKillfeed.map((k, idx) => {
                    const delta = currentTime - k.timeSeconds;
                    const happened = delta >= 0;
                    const isFresh = happened && delta <= KILLFEED_FRESH_WINDOW_SECONDS;
                    const isTargetInvolved =
                      k.attackerSteamId === targetSteamId || k.victimSteamId === targetSteamId;

                    return (
                      <button
                        key={idx}
                        type="button"
                        className={[
                          'kf-row',
                          'cs2-kf-row',
                          happened ? 'happened' : 'upcoming',
                          isFresh ? 'fresh-kill' : '',
                          isTargetInvolved ? 'target-row' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        onClick={() => {
                          setCurrentTime(Math.max(0, k.timeSeconds - 2.5));
                          setIsPlaying(true);
                        }}
                        title="Перемотати за 2.5с до цього вбивства"
                      >
                        <div className="kf-meta-row">
                          <span className="kf-time mono">{formatClock(k.timeSeconds)}</span>
                          <div className="kf-badges">
                            {k.isHeadshot && <span className="kf-hs mono">HS</span>}
                            {k.isTrade && <span className="kf-tag mono">TRADE</span>}
                            {k.isFlashAssisted && <span className="kf-flash mono">✦</span>}
                          </div>
                        </div>

                        <div className="kf-duel-line">
                          <span className={`kf-name side-text-${(k.attackerTeam || '').toLowerCase()}`}>
                            {k.attackerName}
                          </span>
                          <span className="kf-weapon mono">{k.weapon}</span>
                          <span className={`kf-name side-text-${(k.victimTeam || '').toLowerCase()}`}>
                            {k.victimName}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              <p className="killfeed-hint">
                Клік по події перемотує реплей за 2.5с до дуелі.
              </p>
            </div>
          ) : (
            <div className="radar-stats-card">
              <h4 className="radar-side-title">Зведення по точках</h4>
              <div className="radar-stat-row">
                <span>Показано маркерів</span>
                <strong className="mono">{projectedOverviewMarkers.length}</strong>
              </div>
              <div className="radar-stat-row">
                <span>Кіли на радарі</span>
                <strong className="mono text-good">{overviewCounts.kills}</strong>
              </div>
              <div className="radar-stat-row">
                <span>Смерті на радарі</span>
                <strong className="mono text-danger">{overviewCounts.deaths}</strong>
              </div>
              <div className="radar-stat-row">
                <span>Ранні смерті (&lt;25с)</span>
                <strong className="mono text-danger">{overviewCounts.earlyDeaths}</strong>
              </div>
              {!mapConfig && (
                <p className="radar-fallback-note">
                  Для карти <code className="mono">{mapName || 'Unknown'}</code> застосовано автоматичну тактичну сітку координат.
                </p>
              )}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
