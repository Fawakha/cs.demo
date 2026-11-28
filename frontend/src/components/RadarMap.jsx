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
  let diff = ((b - a + 540) % 360) - 180;
  return a + diff * t;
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

  ctx.strokeStyle = 'rgba(34, 211, 238, 0.12)';
  ctx.lineWidth = 1.5;
  for (const radiusFactor of [0.18, 0.32, 0.44]) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * radiusFactor, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(148, 163, 184, 0.48)';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`TACTICAL GRID · ${(mapName || 'CUSTOM MAP').toUpperCase()}`, 24, 38);
}

function getInterpolatedPlayers(frames, timeSeconds) {
  if (!frames || frames.length === 0) return [];
  if (timeSeconds <= frames[0].timeSeconds) return frames[0].players || [];
  const last = frames[frames.length - 1];
  if (timeSeconds >= last.timeSeconds) return last.players || [];

  // Binary search for frameA <= timeSeconds <= frameB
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
      // Player died between frameA and frameB: keep visible until halfway through the 0.25s slice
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

export default function RadarMap({
  mapName,
  targetSteamId,
  radarEvents = [],
  roundReplays = [],
  selectedRound,
  onSelectRound,
  jumpRequest = null,
}) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  const hasReplayData = useMemo(
    () => (roundReplays || []).some((r) => r.frames && r.frames.length > 0),
    [roundReplays]
  );

  const [viewMode, setViewMode] = useState(hasReplayData ? 'replay' : 'overview');
  const [overviewFilter, setOverviewFilter] = useState('all');
  const [radarImg, setRadarImg] = useState(null);
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  // Replay playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);

  const mapKey = useMemo(() => normalizeMapKey(mapName), [mapName]);
  const mapConfig = MAP_RADAR_CONFIG[mapKey] || null;

  // Auto-switch to replay when replay data arrives
  useEffect(() => {
    if (hasReplayData) {
      setViewMode('replay');
    } else {
      setViewMode('overview');
    }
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

  // Reset playback clock when round changes
  useEffect(() => {
    setCurrentTime(0);
    setIsPlaying(false);
  }, [activeRoundReplay?.roundNumber]);

  // Handle jump requests (e.g., clicking a grenade in UtilityPanel)
  useEffect(() => {
    if (!jumpRequest) return;
    if (hasReplayData) {
      setViewMode('replay');
    }
    const targetSec = Math.max(0, Math.min(jumpRequest.time ?? 0, maxReplayDuration));
    setCurrentTime(targetSec);
    setIsPlaying(false);
  }, [jumpRequest, hasReplayData, maxReplayDuration]);

  // Load official Valve 1024x1024 PNG radar texture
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

  // Playback timer loop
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

  // Overview mode filtered markers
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

  // Interpolated live players for Replay mode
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

  const recentKills = useMemo(() => {
    if (!activeRoundReplay?.kills) return [];
    return activeRoundReplay.kills.filter((k) => k.timeSeconds <= currentTime);
  }, [activeRoundReplay, currentTime]);

  // Main Canvas Renderer (both Replay & Overview modes)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (viewMode === 'replay' && activeRoundReplay) {
      ctx.clearRect(0, 0, RADAR_SIZE, RADAR_SIZE);

      if (radarImg) {
        ctx.drawImage(radarImg, 0, 0, RADAR_SIZE, RADAR_SIZE);
        // Subtle dark vignette overlay so player icons & utility pop cleanly
        ctx.fillStyle = 'rgba(6, 10, 18, 0.18)';
        ctx.fillRect(0, 0, RADAR_SIZE, RADAR_SIZE);
      } else {
        drawFallbackGrid(ctx, RADAR_SIZE, mapName);
      }

      // 1. Draw active grenades (Smokes, Molotovs, Flashes, HE)
      for (const g of activeRoundReplay.grenades || []) {
        if (currentTime < g.startSeconds || currentTime > g.endSeconds) continue;
        const pt = project(g.x, g.y);
        if (!pt) continue;

        const age = currentTime - g.startSeconds;
        const remaining = g.endSeconds - currentTime;

        if (g.type === 'Smoke') {
          const radius = Math.max(24, 144 / worldScale);
          const fadeIn = Math.min(1, age / 0.7);
          const fadeOut = Math.min(1, remaining / 1.4);
          const alpha = 0.74 * fadeIn * fadeOut;

          const grad = ctx.createRadialGradient(pt.x, pt.y, radius * 0.15, pt.x, pt.y, radius);
          grad.addColorStop(0, `rgba(226, 232, 240, ${alpha.toFixed(2)})`);
          grad.addColorStop(0.75, `rgba(148, 163, 184, ${(alpha * 0.85).toFixed(2)})`);
          grad.addColorStop(1, `rgba(148, 163, 184, 0)`);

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

          // Starburst rays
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
          ctx.fillStyle = `rgba(239, 68, 68, ${(alpha * 0.35).toFixed(2)})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(251, 146, 60, ${alpha.toFixed(2)})`;
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.restore();
        }
      }

      // 2. Draw kill tracer lines (visible for 2.6s after kill) + dead X markers for earlier kills
      for (const k of activeRoundReplay.kills || []) {
        if (currentTime < k.timeSeconds) continue;
        const age = currentTime - k.timeSeconds;
        const vPt = project(k.victimX, k.victimY);
        const aPt = project(k.attackerX, k.attackerY);

        if (vPt) {
          // Subtle persistent death skull/X on ground
          ctx.save();
          const xAlpha = age < 3.0 ? 0.9 : 0.38;
          ctx.strokeStyle =
            k.victimTeam === 'CT'
              ? `rgba(96, 165, 250, ${xAlpha})`
              : `rgba(251, 191, 36, ${xAlpha})`;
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
                ? `rgba(239, 68, 68, ${lineAlpha.toFixed(2)})`
                : `rgba(248, 250, 252, ${(lineAlpha * 0.7).toFixed(2)})`;
          ctx.lineWidth = isTargetAction ? 3.2 : 2;
          ctx.setLineDash(isTargetAction ? [] : [6, 5]);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 3. Draw all alive players + view direction cones + HP + flashed halo
      for (const p of livePlayers) {
        const pt = project(p.x, p.y);
        if (!pt) continue;

        const isTarget = p.steamId === targetSteamId;
        const isCT = p.team === 'CT';
        const baseColor = isCT ? '#38bdf8' : '#f59e0b';
        const coneColor = isCT ? 'rgba(56, 189, 248, 0.24)' : 'rgba(245, 158, 11, 0.24)';
        const canvasAngle = (-p.yaw * Math.PI) / 180;

        // FOV view cone
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.arc(pt.x, pt.y, isTarget ? 40 : 32, canvasAngle - 0.36, canvasAngle + 0.36);
        ctx.closePath();
        ctx.fillStyle = isTarget ? 'rgba(34, 211, 238, 0.32)' : coneColor;
        ctx.fill();
        ctx.restore();

        // Target player highlight halo
        if (isTarget) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 16, 0, Math.PI * 2);
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.restore();
        }

        // Flashed white ring
        if (p.isFlashed) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 19, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([4, 3]);
          ctx.stroke();
          ctx.restore();
        }

        // Player dot
        const r = isTarget ? 10.5 : 9;
        ctx.save();
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fillStyle = baseColor;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = isTarget ? '#ffffff' : '#070b14';
        ctx.stroke();

        // Facing pointer tip
        const tipX = pt.x + Math.cos(canvasAngle) * (r + 5);
        const tipY = pt.y + Math.sin(canvasAngle) * (r + 5);
        ctx.beginPath();
        ctx.moveTo(pt.x + Math.cos(canvasAngle) * (r - 2), pt.y + Math.sin(canvasAngle) * (r - 2));
        ctx.lineTo(tipX, tipY);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Mini HP bar under dot
        const barW = 24;
        const barH = 3.5;
        const barX = pt.x - barW / 2;
        const barY = pt.y + r + 5;
        const hpRatio = Math.max(0, Math.min(1, (p.hp || 0) / 100));
        ctx.fillStyle = 'rgba(7, 11, 20, 0.85)';
        ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
        ctx.fillStyle = hpRatio > 0.5 ? '#22c55e' : hpRatio > 0.25 ? '#f59e0b' : '#ef4444';
        ctx.fillRect(barX, barY, barW * hpRatio, barH);

        // Short player label
        const label = p.name.length > 11 ? `${p.name.slice(0, 10)}…` : p.name;
        ctx.font = isTarget
          ? '700 13px "Inter", sans-serif'
          : '600 11.5px "Inter", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(7, 11, 20, 0.85)';
        ctx.fillText(label, pt.x + 1, barY + 16);
        ctx.fillStyle = isTarget ? '#67e8f9' : '#f1f5f9';
        ctx.fillText(label, pt.x, barY + 15);
        ctx.restore();
      }

      return;
    }

    // Overview mode (All Match Duels)
    const hasEarlyDeaths = projectedOverviewMarkers.some(
      (m) => !m.event.isPlayerKill && m.event.isEarlyDeath
    );
    let animationId = null;

    const renderOverview = (timestamp = 0) => {
      const pulse = (Math.sin(timestamp / 260) + 1) / 2;

      ctx.clearRect(0, 0, RADAR_SIZE, RADAR_SIZE);

      if (radarImg) {
        ctx.drawImage(radarImg, 0, 0, RADAR_SIZE, RADAR_SIZE);
        ctx.fillStyle = 'rgba(6, 10, 18, 0.22)';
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
            : 'rgba(239, 68, 68, 0.95)';
          ctx.lineWidth = 3.2;
          ctx.setLineDash([10, 6]);
          ctx.stroke();
          ctx.setLineDash([]);

          const secondary = event.isPlayerKill ? victimPt : attackerPt;
          ctx.beginPath();
          ctx.arc(secondary.x, secondary.y, 7.5, 0, Math.PI * 2);
          ctx.fillStyle = event.isPlayerKill
            ? 'rgba(34, 197, 94, 0.25)'
            : 'rgba(239, 68, 68, 0.25)';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = event.isPlayerKill ? '#4ade80' : '#f87171';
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
          ctx.strokeStyle = `rgba(255, 59, 92, ${(0.75 - pulse * 0.55).toFixed(2)})`;
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        if (isHovered) {
          ctx.beginPath();
          ctx.arc(x, y, 18, 0, Math.PI * 2);
          ctx.fillStyle = isKill ? 'rgba(34, 197, 94, 0.25)' : 'rgba(239, 68, 68, 0.28)';
          ctx.fill();
        }

        const radius = isHovered ? 11.5 : isEarly ? 10 : 8.5;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = isKill ? '#22c55e' : isEarly ? '#ff3b5c' : '#ef4444';
        ctx.fill();
        ctx.lineWidth = isHovered ? 3 : 2.2;
        ctx.strokeStyle = isHovered ? '#ffffff' : '#070b14';
        ctx.stroke();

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

  return (
    <section className="panel radar-panel">
      <div className="panel-header radar-header">
        <div className="radar-header-text">
          <div className="radar-title-row">
            <h3 className="panel-title">
              {viewMode === 'replay' ? '2D-реплей раунду (Refrag View)' : 'Загальна карта дуелей матчу'}
            </h3>
            <span className="pill pill-muted mono">
              {mapConfig ? `${mapConfig.label} (${mapKey})` : mapName || 'Unknown'}
            </span>
          </div>
          <p className="panel-subtitle">
            {viewMode === 'replay'
              ? 'Пораундове відтворення траєкторій усіх 10 гравців, напрямків погляду, димів, моліків, флешок і кілів.'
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
              title={!hasReplayData ? 'Для цього звіту немає записаних кадрів реплею' : ''}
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
              ◎ Загальна карта дуелей
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'replay' && activeRoundReplay ? (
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
                    const pct = Math.min(100, Math.max(0, (g.startSeconds / timelineMax) * 100));
                    return (
                      <span
                        key={`g-${idx}`}
                        className={`scrubber-nade nade-dot-${(g.type || '').toLowerCase()}`}
                        style={{ left: `${pct}%` }}
                        title={`${formatClock(g.startSeconds)} · ${g.type} (${g.throwerName})`}
                      />
                    );
                  })}
                </div>

                <input
                  type="range"
                  min={0}
                  max={timelineMax}
                  step={0.1}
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
        </div>

        <aside className="radar-sidebar">
          {viewMode === 'replay' && activeRoundReplay ? (
            <>
              <div className="radar-legend-card">
                <h4 className="radar-side-title">Позначення 2D-реплею</h4>
                <ul className="radar-legend-list">
                  <li>
                    <span className="r-dot ct-dot" />
                    <span>Гравці CT (сині) та напрямок погляду</span>
                  </li>
                  <li>
                    <span className="r-dot t-dot" />
                    <span>Гравці T (помаранчево-жовті)</span>
                  </li>
                  <li>
                    <span className="r-dot target-dot" />
                    <span>Цільовий гравець (яскраве бірюзове кільце)</span>
                  </li>
                  <li>
                    <span className="r-dot smoke-dot" />
                    <span>Дим (Smoke) · 20с</span>
                  </li>
                  <li>
                    <span className="r-dot molotov-dot" />
                    <span>Вогонь (Molotov / Incendiary)</span>
                  </li>
                  <li>
                    <span className="r-dot flash-dot" />
                    <span>Флешка (Flash) та білий ореол сліпоти</span>
                  </li>
                </ul>
              </div>

              <div className="radar-stats-card">
                <h4 className="radar-side-title">
                  Кілфід раунду R{activeRoundReplay.roundNumber}
                </h4>
                {activeRoundReplay.kills?.length === 0 ? (
                  <p className="radar-fallback-note">У цьому раунді кілів не зафіксовано.</p>
                ) : (
                  <div className="replay-killfeed">
                    {(activeRoundReplay.kills || []).map((k, idx) => {
                      const happened = k.timeSeconds <= currentTime;
                      const isTargetInvolved =
                        k.attackerSteamId === targetSteamId || k.victimSteamId === targetSteamId;
                      return (
                        <button
                          key={idx}
                          type="button"
                          className={`kf-row ${happened ? 'happened' : 'upcoming'} ${
                            isTargetInvolved ? 'target-row' : ''
                          }`}
                          onClick={() => {
                            setIsPlaying(false);
                            setCurrentTime(Math.max(0, k.timeSeconds - 0.25));
                          }}
                          title="Натисніть, щоб перейти до моменту кілу"
                        >
                          <span className="kf-time mono">{formatClock(k.timeSeconds)}</span>
                          <span className="kf-text">
                            <span className={`kf-name side-text-${(k.attackerTeam || '').toLowerCase()}`}>
                              {k.attackerName}
                            </span>
                            <span className="kf-weapon mono">
                              [{k.weapon}
                              {k.isHeadshot ? ' HS' : ''}]
                            </span>
                            <span className={`kf-name side-text-${(k.victimTeam || '').toLowerCase()}`}>
                              {k.victimName}
                            </span>
                            {k.isTrade && <span className="kf-tag">TRADE</span>}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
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
                    <span>Рання смерть (&lt;25с, пульсуючий контур)</span>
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
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
