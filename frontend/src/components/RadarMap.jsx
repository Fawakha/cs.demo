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
const HEATMAP_GRID_SIZE = 256;
const HEATMAP_HOVER_RADIUS_PX = 44;
const C4_TIMER_SECONDS = 40.0;
const PLAYBACK_SPEEDS = [0.5, 1, 2, 4];
const TRAJECTORY_FADE_SECONDS = 2.8;
const BULLET_TRACER_DURATION_SECONDS = 0.28;
const KILLFEED_FRESH_WINDOW_SECONDS = 5.0;
const MAP_LOWER_LEVEL_Z = {
  de_nuke: -495,
  de_vertigo: 11700,
};

export const MULTI_LEVEL_MAPS = {
  de_nuke: {
    threshold: -495,
    lowerImg: '/radars/de_nuke_lower.png',
    upperBadge: 'ВЕРХ · A',
    lowerBadge: 'НИЗ · B',
  },
  de_vertigo: {
    threshold: 11700,
    lowerImg: '/radars/de_vertigo_lower.png',
    upperBadge: 'ВЕРХ · A / B',
    lowerBadge: 'НИЗ · СПАВН',
  },
};

function matchesFloor(z, floorFilter, threshold) {
  if (floorFilter === 'all' || threshold == null) return true;
  if (z === null || z === undefined) return floorFilter === 'upper';
  return floorFilter === 'upper' ? z >= threshold : z < threshold;
}

function getGrenadeZ(g, useThrow = false) {
  if (!g) return null;
  if (useThrow) {
    if (g.throwZ != null) return g.throwZ;
    if (g.trajectory?.length > 0 && g.trajectory[0].z != null) return g.trajectory[0].z;
  }
  if (g.endZ != null) return g.endZ;
  if (g.z != null) return g.z;
  if (g.trajectory?.length > 0) {
    const last = g.trajectory[g.trajectory.length - 1];
    if (last?.z != null) return last.z;
  }
  return g.throwZ ?? null;
}

const BUY_TYPE_META = {
  Pistol: { label: 'PISTOL', cls: 'buy-pistol' },
  Eco: { label: 'ECO', cls: 'buy-eco' },
  Force: { label: 'FORCE', cls: 'buy-force' },
  FullBuy: { label: 'FULL BUY', cls: 'buy-full' },
};

function pluralUk(n, one, few, many) {
  const abs = Math.abs(Number(n) || 0);
  const mod100 = abs % 100;
  const mod10 = abs % 10;
  if (mod100 >= 11 && mod100 <= 19) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

function getBuyTypeMeta(buyType, roundNumber) {
  if (buyType && BUY_TYPE_META[buyType]) return BUY_TYPE_META[buyType];
  if (roundNumber === 1 || roundNumber === 13) return BUY_TYPE_META.Pistol;
  return BUY_TYPE_META.FullBuy;
}

// Precomputed 256-step thermal palette: transparent -> yellow -> orange -> bright red
const HEATMAP_LUT = (() => {
  const lut = new Uint8ClampedArray(256 * 4);
  for (let i = 1; i < 256; i++) {
    const t = i / 255;
    let r = 254;
    let g = 240;
    let b = 70;
    let a = 0;

    if (t < 0.35) {
      // Soft translucent yellow (#FDE047)
      const k = t / 0.35;
      r = 253;
      g = Math.round(238 - k * 24);
      b = Math.round(92 - k * 42);
      a = Math.round(k * 165);
    } else if (t < 0.7) {
      // Yellow -> bright orange (#FB923C -> #F97316)
      const k = (t - 0.35) / 0.35;
      r = 252;
      g = Math.round(214 - k * 116);
      b = Math.round(50 - k * 24);
      a = Math.round(165 + k * 45);
    } else {
      // Orange -> intense crimson red (#FF2A44)
      const k = (t - 0.7) / 0.3;
      r = 255;
      g = Math.round(98 - k * 66);
      b = Math.round(26 + k * 34);
      a = Math.round(210 + k * 32);
    }

    lut[i * 4] = r;
    lut[i * 4 + 1] = g;
    lut[i * 4 + 2] = b;
    lut[i * 4 + 3] = a;
  }
  return lut;
})();

const TRAJECTORY_FILTERS = [
  { key: 'all', label: 'Усі' },
  { key: 'mine', label: 'Тільки мої' },
  { key: 'Smoke', label: 'Смок' },
  { key: 'Flash', label: 'Флеш' },
  { key: 'Molotov', label: 'Молік' },
  { key: 'HE', label: 'HE' },
];

const HEATMAP_TYPE_FILTERS = [
  { key: 'death', label: 'Мої смерті' },
  { key: 'kill', label: 'Мої фраги' },
  { key: 'all', label: 'Усе разом' },
];

const HEATMAP_SIDE_FILTERS = [
  { key: 'all', label: 'Усі' },
  { key: 'CT', label: 'За CT' },
  { key: 'T', label: 'За T' },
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

function lerpAngleDeg(current, target, t) {
  const delta = ((((target - current) % 360) + 540) % 360) - 180;
  return current + delta * t;
}

function getGrenadeTimings(g) {
  const det = g.detonateTimeSeconds ?? g.startSeconds ?? 0;
  const throwT =
    g.throwTimeSeconds != null && g.throwTimeSeconds <= det
      ? g.throwTimeSeconds
      : g.trajectory?.length > 0
        ? g.trajectory[0].timeSeconds
        : Math.max(0, det - 1.2);
  const endT = g.expireTimeSeconds ?? g.endTimeSeconds ?? g.endSeconds ?? det + 1.5;
  return { throwT, det, endT };
}

function inferItemCategory(weaponName) {
  if (!weaponName) return 'knife';
  const w = weaponName.toLowerCase();
  if (w === 'c4') return 'c4';
  if (w.includes('zeus') || w.includes('taser')) return 'taser';
  if (w.includes('knife') || w.includes('bayonet') || w === 'ніж') return 'knife';
  if (
    w === 'smoke' ||
    w === 'flash' ||
    w === 'flashbang' ||
    w === 'he' ||
    w === 'he grenade' ||
    w === 'molotov' ||
    w === 'incendiary' ||
    w === 'decoy'
  ) {
    return 'grenade';
  }
  if (
    w.includes('usp') ||
    w.includes('glock') ||
    w.includes('p2000') ||
    w.includes('deagle') ||
    w.includes('desert eagle') ||
    w.includes('p250') ||
    w.includes('five-seven') ||
    w.includes('tec-9') ||
    w.includes('cz75') ||
    w.includes('dual') ||
    w.includes('revolver') ||
    w === 'r8'
  ) {
    return 'secondary';
  }
  return 'primary';
}

function isSniperWeaponName(weaponName) {
  if (!weaponName) return false;
  const w = weaponName.toLowerCase();
  return w === 'awp' || w === 'ssg 08' || w === 'scar-20' || w === 'g3sg1';
}

function getActiveGrenadeDotColor(weaponName) {
  const w = (weaponName || '').toLowerCase();
  if (w.includes('smoke')) return '#D4D8E0';
  if (w.includes('flash')) return '#FEF08A';
  if (w.includes('molotov') || w.includes('incendiary')) return '#FB923C';
  if (w === 'he' || w.includes('he ')) return '#EF4444';
  return '#94A3B8';
}

function drawPlayerActiveItem(ctx, pt, r, canvasAngle, itemCat, itemName) {
  const fx = Math.cos(canvasAngle);
  const fy = Math.sin(canvasAngle);
  const px = -fy;
  const py = fx;

  if (itemCat === 'c4') {
    const cx = pt.x + fx * (r + 9);
    const cy = pt.y + fy * (r + 9);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cx - 9.5, cy - 6, 19, 12, 3);
    ctx.fillStyle = '#FACC15';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    ctx.fillStyle = '#000000';
    ctx.font = '800 8.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('C4', cx, cy + 0.4);
    ctx.restore();
    return;
  }

  if (itemCat === 'taser') {
    // Crisp minimalist Zeus x27 bolt prong along facing direction
    const sDist = r + 1.5;
    const mDist = r + 5.2;
    const eDist = r + 9.2;
    const sx = pt.x + fx * sDist;
    const sy = pt.y + fy * sDist;
    const m1x = pt.x + fx * mDist - px * 2.4;
    const m1y = pt.y + fy * mDist - py * 2.4;
    const m2x = pt.x + fx * (mDist + 0.6) + px * 2.2;
    const m2y = pt.y + fy * (mDist + 0.6) + py * 2.2;
    const ex = pt.x + fx * eDist;
    const ey = pt.y + fy * eDist;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(m1x, m1y);
    ctx.lineTo(m2x, m2y);
    ctx.lineTo(ex, ey);
    ctx.strokeStyle = '#050505';
    ctx.lineWidth = 4.0;
    ctx.stroke();

    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.0;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(ex, ey, 1.7, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();
    return;
  }

  if (itemCat === 'grenade') {
    const gx = pt.x + fx * (r + 6.5);
    const gy = pt.y + fy * (r + 6.5);
    const col = getActiveGrenadeDotColor(itemName);
    ctx.save();
    ctx.beginPath();
    ctx.arc(gx, gy, 5.6, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(gx, gy, 3.8, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#050505';
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (itemCat === 'knife') {
    // Minimalist silvery-white diagonal blade slash in front of player
    const baseDist = r + 3.2;
    const bx = pt.x + fx * baseDist - px * 3.2;
    const by = pt.y + fy * baseDist - py * 3.2;
    const tx = pt.x + fx * (baseDist + 6.8) + px * 4.4;
    const ty = pt.y + fy * (baseDist + 6.8) + py * 4.4;
    const mx = pt.x + fx * (baseDist + 4.4) - px * 0.4;
    const my = pt.y + fy * (baseDist + 4.4) - py * 0.4;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(mx, my, tx, ty);
    ctx.strokeStyle = '#050505';
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(mx, my, tx, ty);
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Primary rifle/sniper or Secondary pistol barrel along facing direction
  const isSniper = itemCat === 'primary' && isSniperWeaponName(itemName);
  const barrelLen = itemCat === 'secondary' ? r + 5.6 : isSniper ? r + 13.0 : r + 9.0;
  const startDist = r - 1.5;
  const sx = pt.x + fx * startDist;
  const sy = pt.y + fy * startDist;
  const ex = pt.x + fx * barrelLen;
  const ey = pt.y + fy * barrelLen;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.strokeStyle = '#050505';
  ctx.lineWidth = itemCat === 'secondary' ? 3.5 : 4.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.strokeStyle = itemCat === 'secondary' ? '#D4D4D8' : '#FFFFFF';
  ctx.lineWidth = itemCat === 'secondary' ? 1.8 : 2.2;
  ctx.stroke();

  if (isSniper) {
    // Subtle scope-tip marker on snipers
    ctx.beginPath();
    ctx.arc(ex, ey, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
  }
  ctx.restore();
}

function buildLoadoutIndex(roundReplay) {
  const bySteamId = new Map();
  const order = [];
  const frames = roundReplay?.loadoutFrames || [];

  for (const kf of frames) {
    if (!kf?.steamId) continue;
    let arr = bySteamId.get(kf.steamId);
    if (!arr) {
      arr = [];
      bySteamId.set(kf.steamId, arr);
      order.push(kf.steamId);
    }
    arr.push(kf);
  }

  for (const arr of bySteamId.values()) {
    arr.sort((a, b) => (a.timeSeconds ?? 0) - (b.timeSeconds ?? 0));
  }

  return { bySteamId, order, hasKeyframes: order.length > 0 };
}

function sampleLoadoutKeyframeAtTime(keyframes, timeSeconds) {
  if (!keyframes || keyframes.length === 0) return null;
  const firstTime = keyframes[0].timeSeconds ?? 0;
  // Don't fabricate state for a player who joined/reconnected mid-round before their first keyframe
  if (firstTime > 2.0 && timeSeconds < firstTime) return null;
  if (timeSeconds < firstTime) return keyframes[0];

  // Upper-bound binary search: returns the LATEST keyframe with timeSeconds <= target
  let lo = 0;
  let hi = keyframes.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((keyframes[mid].timeSeconds ?? 0) <= timeSeconds) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return keyframes[Math.max(0, lo - 1)];
}

function sampleTrajectoryAtTime(trajectory, timeSec) {
  if (!trajectory || trajectory.length === 0) return null;
  if (timeSec <= trajectory[0].timeSeconds) {
    return { x: trajectory[0].x, y: trajectory[0].y, z: trajectory[0].z ?? null, upToIndex: 0 };
  }
  const lastIdx = trajectory.length - 1;
  if (timeSec >= trajectory[lastIdx].timeSeconds) {
    return {
      x: trajectory[lastIdx].x,
      y: trajectory[lastIdx].y,
      z: trajectory[lastIdx].z ?? null,
      upToIndex: lastIdx,
    };
  }

  let lo = 0;
  let hi = lastIdx;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (trajectory[mid].timeSeconds <= timeSec) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const a = trajectory[lo];
  const b = trajectory[hi];
  const dt = b.timeSeconds - a.timeSeconds;
  const ratio = dt > 0.0001 ? Math.max(0, Math.min(1, (timeSec - a.timeSeconds) / dt)) : 0;
  return {
    x: lerp(a.x, b.x, ratio),
    y: lerp(a.y, b.y, ratio),
    z: a.z != null && b.z != null ? lerp(a.z, b.z, ratio) : (a.z ?? b.z ?? null),
    upToIndex: lo,
  };
}

function estimateBounceInfo(bounce, trajectory, fallbackZ) {
  if (!trajectory || trajectory.length === 0) {
    return { x: bounce.x, y: bounce.y, z: bounce.z ?? fallbackZ ?? null, timeSeconds: 0 };
  }
  let bestPt = trajectory[0];
  let bestDistSq = Infinity;
  for (let i = 0; i < trajectory.length; i++) {
    const pt = trajectory[i];
    const dx = pt.x - bounce.x;
    const dy = pt.y - bounce.y;
    const dSq = dx * dx + dy * dy;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestPt = pt;
    }
  }
  return {
    x: bounce.x,
    y: bounce.y,
    z: bounce.z != null ? bounce.z : (bestPt.z ?? fallbackZ ?? null),
    timeSeconds: bestPt.timeSeconds ?? 0,
  };
}

let cachedFireCellSprite = null;
function getFireCellSprite() {
  if (cachedFireCellSprite) return cachedFireCellSprite;
  if (typeof document === 'undefined') return null;
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const octx = c.getContext('2d');
  if (!octx) return null;

  const half = size / 2;
  const outer = octx.createRadialGradient(half, half, half * 0.08, half, half, half);
  outer.addColorStop(0, 'rgba(251, 146, 60, 0.56)');
  outer.addColorStop(0.55, 'rgba(234, 88, 12, 0.42)');
  outer.addColorStop(1, 'rgba(234, 88, 12, 0)');
  octx.fillStyle = outer;
  octx.beginPath();
  octx.arc(half, half, half, 0, Math.PI * 2);
  octx.fill();

  const inner = octx.createRadialGradient(half, half, 0, half, half, half * 0.36);
  inner.addColorStop(0, 'rgba(253, 186, 116, 0.42)');
  inner.addColorStop(1, 'rgba(253, 186, 116, 0)');
  octx.fillStyle = inner;
  octx.beginPath();
  octx.arc(half, half, half * 0.36, 0, Math.PI * 2);
  octx.fill();

  cachedFireCellSprite = c;
  return c;
}

function createProjector(mapConfig, radarEvents, roundReplays) {
  if (mapConfig) {
    return {
      scale: mapConfig.scale,
      project: (x, y) => {
        if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
        return {
          x: (x - mapConfig.pos_x) / mapConfig.scale,
          y: (mapConfig.pos_y - y) / mapConfig.scale,
        };
      },
    };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let count = 0;

  const include = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    count++;
  };

  for (const ev of radarEvents || []) {
    include(ev.attackerX, ev.attackerY);
    include(ev.victimX, ev.victimY);
  }
  for (const r of roundReplays || []) {
    for (const f of r.frames || []) {
      for (const p of f.players || []) {
        include(p.x, p.y);
      }
    }
  }

  if (count === 0) {
    return { scale: 5.0, project: () => null };
  }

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
      if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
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
      z:
        pa.z != null && pb.z != null
          ? lerp(pa.z, pb.z, alpha)
          : (pa.z ?? pb.z ?? null),
      yaw: lerpAngleDeg(pa.yaw, pb.yaw, alpha),
      hp: alpha < 0.5 ? pa.hp : pb.hp,
      activeWeapon: alpha < 0.5 ? pa.activeWeapon : pb.activeWeapon,
      activeItemCategory: alpha < 0.5 ? pa.activeItemCategory : pb.activeItemCategory,
      isFlashed: pa.isFlashed || (alpha >= 0.5 && pb.isFlashed),
    });
  }

  return interpolated;
}

function truncatePlayerName(name) {
  if (!name) return '';
  return name.length > 12 ? `${name.slice(0, 11)}…` : name;
}

function resolvePlayerLabelLayout(ctx, items, proximityRadiusLogical, widthCache) {
  // Build initial label boxes centered beneath each player's HP bar
  const entries = items.map((item) => {
    const label = truncatePlayerName(item.player.name);
    const cacheKey = `${item.isTarget ? '1' : '0'}:${label}`;
    let textW = widthCache?.get(cacheKey);
    if (textW === undefined) {
      ctx.font = item.isTarget
        ? '700 12.5px "Inter", sans-serif'
        : '600 11.5px "Inter", sans-serif';
      textW = Math.ceil(ctx.measureText(label).width);
      if (widthCache) {
        if (widthCache.size > 256) widthCache.clear();
        widthCache.set(cacheKey, textW);
      }
    }
    const pillW = textW + 12;
    const pillH = 18;
    const baseY = item.pt.y + item.r + (item.facingDown ? 17 : 15);
    return {
      item,
      label,
      pillW,
      pillH,
      cx: item.pt.x,
      cy: baseY + pillH / 2,
    };
  });

  // 1. Nudge labels of players standing within < 28px (in CSS space) of each other
  const n = entries.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = entries[i];
      const b = entries[j];
      const distPlayers = Math.hypot(
        a.item.pt.x - b.item.pt.x,
        a.item.pt.y - b.item.pt.y
      );
      if (distPlayers < proximityRadiusLogical) {
        const dx = b.item.pt.x - a.item.pt.x;
        const dy = b.item.pt.y - a.item.pt.y;
        if (Math.abs(dy) >= Math.abs(dx) * 0.6) {
          const pushY = dy >= 0 ? 8 : -8;
          a.cy -= pushY;
          b.cy += pushY;
        } else {
          const pushX = dx >= 0 ? 18 : -18;
          a.cx -= pushX;
          b.cx += pushX;
          a.cy -= 4;
          b.cy += 6;
        }
      }
    }
  }

  // 2. Two-pass axis-aligned bounding-box separation so no pill text collides
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = entries[i];
        const b = entries[j];
        const overlapX = (a.pillW + b.pillW) / 2 + 4 - Math.abs(a.cx - b.cx);
        const overlapY = (a.pillH + b.pillH) / 2 + 2 - Math.abs(a.cy - b.cy);
        if (overlapX > 0 && overlapY > 0) {
          const dirY = a.cy <= b.cy ? -1 : 1;
          const shiftY = overlapY / 2 + 1;
          a.cy += dirY * shiftY;
          b.cy -= dirY * shiftY;
        }
      }
    }
  }

  // 3. Player-circle & HP-bar exclusion pass so crowded labels never get pushed onto a player marker
  for (let i = 0; i < n; i++) {
    const e = entries[i];
    const halfW = e.pillW / 2;
    const halfH = e.pillH / 2;
    for (let j = 0; j < n; j++) {
      const pItem = items[j];
      const exclR = pItem.r + 12.5;
      const closestX = Math.max(e.cx - halfW, Math.min(pItem.pt.x, e.cx + halfW));
      const closestY = Math.max(e.cy - halfH, Math.min(pItem.pt.y, e.cy + halfH));
      const dist = Math.hypot(closestX - pItem.pt.x, closestY - pItem.pt.y);
      if (dist < exclR) {
        if (e.cy >= pItem.pt.y) {
          e.cy = Math.max(e.cy, pItem.pt.y + exclR + halfH + 1);
        } else {
          e.cy = Math.min(e.cy, pItem.pt.y - exclR - halfH - 1);
        }
      }
    }
  }

  // 4. Final lightweight downward-biased AABB separation after circle clearance
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = entries[i];
      const b = entries[j];
      const overlapX = (a.pillW + b.pillW) / 2 + 4 - Math.abs(a.cx - b.cx);
      const overlapY = (a.pillH + b.pillH) / 2 + 2 - Math.abs(a.cy - b.cy);
      if (overlapX > 0 && overlapY > 0) {
        if (a.cy <= b.cy) {
          b.cy += overlapY + 1;
        } else {
          a.cy += overlapY + 1;
        }
      }
    }
  }

  // Clamp neatly inside radar canvas bounds
  for (const e of entries) {
    e.cx = Math.max(e.pillW / 2 + 4, Math.min(RADAR_SIZE - e.pillW / 2 - 4, e.cx));
    e.cy = Math.max(e.pillH / 2 + 4, Math.min(RADAR_SIZE - e.pillH / 2 - 4, e.cy));
  }

  return entries;
}

function buildClippedTrajectorySubpaths(rawPts, project, floorFilter, threshold, inSplit, fallbackZ) {
  if (!rawPts || rawPts.length < 2) return [];
  const subpaths = [];
  let current = null;

  const pushPoint = (pt) => {
    if (!current) {
      current = [pt];
      subpaths.push(current);
    } else {
      current.push(pt);
    }
  };

  for (let i = 0; i < rawPts.length - 1; i++) {
    const a = rawPts[i];
    const b = rawPts[i + 1];
    const pa = project(a.x, a.y);
    const pb = project(b.x, b.y);
    if (!pa || !pb) {
      current = null;
      continue;
    }

    if (!inSplit || threshold == null) {
      if (!current) pushPoint(pa);
      pushPoint(pb);
      continue;
    }

    const az = a.z ?? fallbackZ ?? null;
    const bz = b.z ?? fallbackZ ?? null;
    const aMatch = matchesFloor(az, floorFilter, threshold);
    const bMatch = matchesFloor(bz, floorFilter, threshold);

    if (aMatch && bMatch) {
      if (!current) pushPoint(pa);
      pushPoint(pb);
    } else if (aMatch && !bMatch) {
      const dz = (bz ?? 0) - (az ?? 0);
      const t = Math.abs(dz) > 0.001 ? Math.max(0, Math.min(1, (threshold - (az ?? 0)) / dz)) : 0.5;
      if (!current) pushPoint(pa);
      pushPoint({ x: lerp(pa.x, pb.x, t), y: lerp(pa.y, pb.y, t) });
      current = null;
    } else if (!aMatch && bMatch) {
      const dz = (bz ?? 0) - (az ?? 0);
      const t = Math.abs(dz) > 0.001 ? Math.max(0, Math.min(1, (threshold - (az ?? 0)) / dz)) : 0.5;
      current = null;
      pushPoint({ x: lerp(pa.x, pb.x, t), y: lerp(pa.y, pb.y, t) });
      pushPoint(pb);
    } else {
      current = null;
    }
  }

  return subpaths.filter((sp) => sp.length >= 2);
}

function drawFullGrenadeTrajectory(ctx, grenade, project, options) {
  const {
    isHighlighted,
    alpha,
    lineWidth,
    dashed,
    drawEndpoints,
    floorFilter = 'all',
    lowerLevelZThreshold = null,
    inSplit = false,
    grenadeMeta = null,
  } = options;

  const traj = grenade.trajectory || [];
  if (traj.length < 2 || alpha <= 0.01) return;

  const throwZ = grenadeMeta?.throwZ ?? getGrenadeZ(grenade, true);
  const endZ = grenadeMeta?.endZ ?? getGrenadeZ(grenade, false);
  const subpaths = buildClippedTrajectorySubpaths(
    traj,
    project,
    floorFilter,
    lowerLevelZThreshold,
    inSplit,
    endZ
  );

  const style = getNadeStyle(grenade.type);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (subpaths.length > 0) {
    const traceSubpaths = () => {
      ctx.beginPath();
      for (const sp of subpaths) {
        ctx.moveTo(sp[0].x, sp[0].y);
        for (let i = 1; i < sp.length; i++) {
          ctx.lineTo(sp[i].x, sp[i].y);
        }
      }
      ctx.stroke();
    };

    if (isHighlighted) {
      // Crisp soft outer halo without expensive GPU shadowBlur
      ctx.save();
      ctx.globalAlpha = alpha * 0.28;
      ctx.strokeStyle = style.stroke;
      ctx.lineWidth = lineWidth + 4.5;
      traceSubpaths();
      ctx.restore();
    }

    ctx.strokeStyle = style.stroke;
    ctx.lineWidth = lineWidth;
    if (!isHighlighted && dashed) {
      ctx.setLineDash([7, 5]);
    }
    traceSubpaths();
    ctx.setLineDash([]);
  }

  const bounces = grenadeMeta?.bounces || (grenade.bounces || []).map((b) => ({
    x: b.x,
    y: b.y,
    z: b.z ?? endZ,
  }));

  for (const b of bounces) {
    if (inSplit && !matchesFloor(b.z ?? endZ, floorFilter, lowerLevelZThreshold)) continue;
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
    if (!inSplit || matchesFloor(throwZ, floorFilter, lowerLevelZThreshold)) {
      const startPt = project(traj[0].x, traj[0].y);
      if (startPt) {
        ctx.beginPath();
        ctx.arc(startPt.x, startPt.y, isHighlighted ? 6 : 4, 0, Math.PI * 2);
        ctx.fillStyle = style.fill;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#08080A';
        ctx.stroke();
      }
    }

    if (!inSplit || matchesFloor(endZ, floorFilter, lowerLevelZThreshold)) {
      const endPt = project(traj[traj.length - 1].x, traj[traj.length - 1].y);
      if (endPt) {
        ctx.beginPath();
        ctx.arc(endPt.x, endPt.y, isHighlighted ? 11 : 6, 0, Math.PI * 2);
        ctx.strokeStyle = style.stroke;
        ctx.lineWidth = isHighlighted ? 2.6 : 1.6;
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

function getLiveDroppedBomb(frames, timeSeconds) {
  if (!frames || frames.length === 0) return null;
  let frame = frames[0];
  if (timeSeconds >= frames[frames.length - 1].timeSeconds) {
    frame = frames[frames.length - 1];
  } else if (timeSeconds > frames[0].timeSeconds) {
    let lo = 0;
    let hi = frames.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (frames[mid].timeSeconds <= timeSeconds) lo = mid;
      else hi = mid;
    }
    frame = frames[lo];
  }
  if (frame.droppedBombX != null && frame.droppedBombY != null) {
    return { x: frame.droppedBombX, y: frame.droppedBombY, z: frame.droppedBombZ ?? null };
  }
  return null;
}

function computeLiveDroppedBomb(roundReplay, timeSeconds) {
  if (!roundReplay) return null;
  if (
    roundReplay.bombState?.plantTimeSeconds != null &&
    timeSeconds >= roundReplay.bombState.plantTimeSeconds
  ) {
    return null;
  }
  return getLiveDroppedBomb(roundReplay.frames, timeSeconds);
}

function computeLiveBombHud(roundReplay, timeSeconds, mapKey) {
  const bomb = roundReplay?.bombState;
  if (!bomb || bomb.plantTimeSeconds == null) return null;
  if (timeSeconds < bomb.plantTimeSeconds) return null;

  // Infer Nuke B-site lower floor if plantZ is absent on legacy data
  const resolvedPlantZ =
    bomb.plantZ != null
      ? bomb.plantZ
      : mapKey === 'de_nuke' && bomb.site === 'B'
        ? -700
        : null;

  if (bomb.defusedTimeSeconds != null && timeSeconds >= bomb.defusedTimeSeconds) {
    return {
      phase: 'defused',
      site: bomb.site,
      plantX: bomb.plantX,
      plantY: bomb.plantY,
      plantZ: resolvedPlantZ,
      defusedAt: bomb.defusedTimeSeconds,
    };
  }

  if (bomb.explodeTimeSeconds != null && timeSeconds >= bomb.explodeTimeSeconds) {
    return {
      phase: 'exploded',
      site: bomb.site,
      plantX: bomb.plantX,
      plantY: bomb.plantY,
      plantZ: resolvedPlantZ,
      explodedAt: bomb.explodeTimeSeconds,
    };
  }

  const elapsed = timeSeconds - bomb.plantTimeSeconds;
  const remaining = Math.max(0, C4_TIMER_SECONDS - elapsed);
  const urgency = remaining < 5 ? 'critical' : remaining < 10 ? 'warning' : 'normal';

  let activeDefuse = null;
  for (const att of bomb.defuseAttempts || []) {
    const start = att.startTimeSeconds ?? 0;
    const end = att.endTimeSeconds ?? start;
    const effectiveEnd = Math.max(end, start + 0.2);
    if (timeSeconds >= start && timeSeconds <= effectiveEnd) {
      const dur = att.durationSeconds || (att.hasKit ? 5 : 10);
      const defElapsed = Math.max(0, timeSeconds - start);
      const progress = Math.max(0, Math.min(1, defElapsed / dur));
      const defRemaining = Math.max(0, dur - defElapsed);
      activeDefuse = {
        ...att,
        durationSeconds: dur,
        progress,
        defRemaining,
        hasEnoughTime: defRemaining <= remaining + 0.15,
      };
      break;
    }
  }

  return {
    phase: 'planted',
    site: bomb.site,
    plantX: bomb.plantX,
    plantY: bomb.plantY,
    plantZ: resolvedPlantZ,
    remaining,
    urgency,
    activeDefuse,
  };
}

function computeLiveTeamLoadout(roundReplay, loadoutIndex, fallbackRoster, framePlayers, timeSeconds, bombHud) {
  const ct = [];
  const t = [];
  const bySteamId = new Map();
  let ctTotalMoney = 0;
  let tTotalMoney = 0;
  let ctAlive = 0;
  let tAlive = 0;

  if (!roundReplay) {
    return { ct, t, bySteamId, ctTotalMoney, tTotalMoney, ctAlive, tAlive, hasMoneyData: false };
  }

  const liveMap = new Map();
  for (const p of framePlayers || []) {
    liveMap.set(p.steamId, p);
  }

  if (loadoutIndex.hasKeyframes) {
    for (const sid of loadoutIndex.order) {
      const kf = sampleLoadoutKeyframeAtTime(loadoutIndex.bySteamId.get(sid), timeSeconds);
      if (!kf) continue;

      const live = liveMap.get(sid);
      const isAlive = Boolean(kf.isAlive);
      const hasC4 = Boolean(isAlive && kf.hasC4 && !bombHud);

      // Merge fresh 0.25s activeWeapon / activeItemCategory from ReplayFrame.Players
      // (Wave 1 #9 excluded weapon switching from LoadoutFrames change-signature to prevent bloat)
      let activeWeapon = isAlive ? (live?.activeWeapon || kf.activeWeapon || '') : '';
      let activeItemCategory = isAlive
        ? (live?.activeItemCategory || kf.activeItemCategory || inferItemCategory(activeWeapon))
        : 'knife';

      if (bombHud && activeItemCategory === 'c4') {
        activeWeapon = kf.primaryWeapon || kf.secondaryWeapon || 'Knife';
        activeItemCategory = inferItemCategory(activeWeapon);
      }

      const merged = {
        ...kf,
        isAlive,
        hasC4,
        activeWeapon,
        activeItemCategory,
      };

      bySteamId.set(sid, merged);
      if (merged.team === 'CT') {
        ct.push(merged);
        ctTotalMoney += merged.money || 0;
        if (merged.isAlive) ctAlive++;
      } else if (merged.team === 'T') {
        t.push(merged);
        tTotalMoney += merged.money || 0;
        if (merged.isAlive) tAlive++;
      }
    }
    return { ct, t, bySteamId, ctTotalMoney, tTotalMoney, ctAlive, tAlive, hasMoneyData: true };
  }

  // Legacy fallback synthesized from livePlayers + round frames
  for (const base of fallbackRoster) {
    const live = liveMap.get(base.steamId);
    let activeWeapon = live?.activeWeapon || '';
    let activeCat = live?.activeItemCategory || inferItemCategory(activeWeapon);
    const hasC4 = Boolean(live?.hasBomb && !bombHud);
    if (bombHud && activeCat === 'c4') {
      activeWeapon = 'Knife';
      activeCat = 'knife';
    }
    const entry = {
      steamId: base.steamId,
      team: base.team,
      name: live?.name || base.name,
      isAlive: Boolean(live),
      health: live?.hp || 0,
      armor: 0,
      hasHelmet: false,
      hasDefuseKit: false,
      hasC4,
      money: null,
      primaryWeapon: activeCat === 'primary' ? activeWeapon : '',
      secondaryWeapon: activeCat === 'secondary' ? activeWeapon : '',
      activeWeapon,
      activeItemCategory: activeCat,
      grenades: { smoke: 0, flash: 0, he: 0, molotov: 0, decoy: 0 },
    };
    bySteamId.set(base.steamId, entry);
    if (entry.team === 'CT') {
      ct.push(entry);
      if (entry.isAlive) ctAlive++;
    } else if (entry.team === 'T') {
      t.push(entry);
      if (entry.isAlive) tAlive++;
    }
  }
  return { ct, t, bySteamId, ctTotalMoney, tTotalMoney, ctAlive, tAlive, hasMoneyData: false };
}

function drawCarrierC4Icon(ctx, px, py, playerRadius, fx = 1, facingDown = false) {
  // Position on the opposite horizontal side of facing direction so it never covers active weapon/item
  const sideSign = fx >= 0 ? -1 : 1;
  const xOffset = facingDown ? playerRadius + 13 : playerRadius + 8;
  const bx = px + sideSign * xOffset;
  const by = py - playerRadius - 6;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(bx - 10, by - 7, 20, 14, 3);
  ctx.fillStyle = '#FACC15';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#08080A';
  ctx.stroke();

  ctx.fillStyle = '#08080A';
  ctx.font = '800 9.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('C4', bx, by + 0.5);
  ctx.restore();
}

function drawLowerIndicatorTriangle(ctx, ix, iy) {
  ctx.beginPath();
  ctx.moveTo(ix - 4.8, iy - 3);
  ctx.lineTo(ix + 4.8, iy - 3);
  ctx.lineTo(ix, iy + 4.5);
  ctx.closePath();
  ctx.fillStyle = '#E2E8F0';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#08090D';
  ctx.stroke();
}

function drawDroppedC4Icon(ctx, px, py, isLowerSingle = false) {
  ctx.save();
  if (isLowerSingle) ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.arc(px, py, 16, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(250, 204, 21, 0.2)';
  ctx.fill();
  ctx.setLineDash([4, 3]);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.roundRect(px - 12, py - 8, 24, 16, 4);
  ctx.fillStyle = '#FACC15';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#08080A';
  ctx.stroke();

  ctx.fillStyle = '#08080A';
  ctx.font = '800 10.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('C4', px, py + 0.5);

  if (isLowerSingle) {
    ctx.globalAlpha = 0.92;
    drawLowerIndicatorTriangle(ctx, px - 16, py - 10);
  }
  ctx.restore();
}

function drawPlantedBombOverlay(ctx, bombHud, project, pulse, isLowerSingle = false) {
  if (!bombHud || bombHud.plantX == null || bombHud.plantY == null) return;
  const pt = project(bombHud.plantX, bombHud.plantY);
  if (!pt) return;

  ctx.save();
  if (isLowerSingle) ctx.globalAlpha = 0.55;

  if (bombHud.phase === 'planted') {
    const isCritical = bombHud.urgency === 'critical';
    const isWarning = bombHud.urgency === 'warning';
    const ringMax = isCritical ? 38 : isWarning ? 34 : 30;
    const pulseR = 16 + pulse * (ringMax - 16);

    // Expanding red pulse ring
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pulseR, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 42, 68, ${(0.95 - pulse * 0.72).toFixed(2)})`;
    ctx.lineWidth = isCritical ? 3.5 : 2.6;
    ctx.stroke();

    // Inner glow
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 17, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 42, 68, 0.28)';
    ctx.fill();

    // Active Defuse cyan circular progress arc (0 -> 2*PI)
    if (bombHud.activeDefuse) {
      const { progress, durationSeconds, hasEnoughTime } = bombHud.activeDefuse;
      const defR = 26;

      // Track ring
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, defR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
      ctx.lineWidth = 4.5;
      ctx.stroke();

      // Progress arc (crisp flat stroke, no expensive shadowBlur)
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, defR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.strokeStyle = hasEnoughTime ? '#38BDF8' : '#F43F5E';
      ctx.lineWidth = 4.8;
      ctx.lineCap = 'round';
      ctx.stroke();

      // DEFUSING pill above bomb
      const defLabel = hasEnoughTime
        ? `DEFUSING (${durationSeconds}s)`
        : `DEFUSING (${durationSeconds}s) · NO TIME`;
      ctx.font = '800 12px "JetBrains Mono", monospace';
      const padX = 9;
      const pillW = Math.ceil(ctx.measureText(defLabel).width) + padX * 2;
      const pillH = 22;
      const pillX = Math.max(8, Math.min(RADAR_SIZE - pillW - 8, pt.x - pillW / 2));
      const pillY = pt.y - 54 > 8 ? pt.y - 54 : pt.y + 34;

      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 6);
      ctx.fillStyle = 'rgba(8, 8, 12, 0.92)';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = hasEnoughTime ? '#38BDF8' : '#FF2A44';
      ctx.stroke();

      ctx.fillStyle = hasEnoughTime ? '#7DD3FC' : '#FDA4AF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(defLabel, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
    }

    // Solid red C4 badge showing site when available (e.g. C4 A / C4 B)
    const c4Text = bombHud.site ? `C4 ${bombHud.site}` : 'C4';
    const badgeW = bombHud.site ? 38 : 28;
    ctx.beginPath();
    ctx.roundRect(pt.x - badgeW / 2, pt.y - 10, badgeW, 20, 5);
    ctx.fillStyle = '#FF2A44';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c4Text, pt.x, pt.y + 0.5);

    // Compact remaining countdown label right below C4
    const timerTxt = `${bombHud.remaining.toFixed(1)}s`;
    ctx.font = '800 11.5px "JetBrains Mono", monospace';
    const tw = Math.ceil(ctx.measureText(timerTxt).width) + 10;
    ctx.beginPath();
    ctx.roundRect(pt.x - tw / 2, pt.y + 14, tw, 17, 4);
    ctx.fillStyle = 'rgba(8, 8, 12, 0.9)';
    ctx.fill();
    ctx.fillStyle = isCritical ? '#FF2A44' : isWarning ? '#FBBF24' : '#F8FAFC';
    ctx.fillText(timerTxt, pt.x, pt.y + 22.5);

    if (isLowerSingle) {
      ctx.globalAlpha = 0.92;
      drawLowerIndicatorTriangle(ctx, pt.x - badgeW / 2 - 7, pt.y - 8);
    }
  } else if (bombHud.phase === 'defused') {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 18, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(34, 197, 94, 0.25)';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#22C55E';
    ctx.stroke();

    ctx.fillStyle = '#4ADE80';
    ctx.font = '800 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✓ C4', pt.x, pt.y + 0.5);

    if (isLowerSingle) {
      ctx.globalAlpha = 0.92;
      drawLowerIndicatorTriangle(ctx, pt.x - 20, pt.y - 12);
    }
  } else if (bombHud.phase === 'exploded') {
    const grad = ctx.createRadialGradient(pt.x, pt.y, 6, pt.x, pt.y, 58);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
    grad.addColorStop(0.35, 'rgba(255, 42, 68, 0.72)');
    grad.addColorStop(0.75, 'rgba(249, 115, 22, 0.35)');
    grad.addColorStop(1, 'rgba(255, 42, 68, 0)');
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 58, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
  }

  ctx.restore();
}

function buildThermalHeatmapCanvas(projectedPoints) {
  if (!projectedPoints || projectedPoints.length === 0 || typeof document === 'undefined') {
    return null;
  }

  const off = document.createElement('canvas');
  off.width = HEATMAP_GRID_SIZE;
  off.height = HEATMAP_GRID_SIZE;
  const octx = off.getContext('2d');
  if (!octx) return null;

  const ratio = HEATMAP_GRID_SIZE / RADAR_SIZE;
  const spotRadius = 15; // 15px on 256 grid = 60px thermal radius on 1024 canvas
  const pointAlpha = projectedPoints.length > 24 ? 0.32 : projectedPoints.length > 10 ? 0.42 : 0.55;

  for (const pt of projectedPoints) {
    const gx = pt.x * ratio;
    const gy = pt.y * ratio;
    const grad = octx.createRadialGradient(gx, gy, 0, gx, gy, spotRadius);
    grad.addColorStop(0, `rgba(0, 0, 0, ${pointAlpha})`);
    grad.addColorStop(0.55, `rgba(0, 0, 0, ${(pointAlpha * 0.48).toFixed(2)})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    octx.fillStyle = grad;
    octx.beginPath();
    octx.arc(gx, gy, spotRadius, 0, Math.PI * 2);
    octx.fill();
  }

  const imgData = octx.getImageData(0, 0, HEATMAP_GRID_SIZE, HEATMAP_GRID_SIZE);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a === 0) continue;
    const lutIdx = a * 4;
    data[i] = HEATMAP_LUT[lutIdx];
    data[i + 1] = HEATMAP_LUT[lutIdx + 1];
    data[i + 2] = HEATMAP_LUT[lutIdx + 2];
    data[i + 3] = HEATMAP_LUT[lutIdx + 3];
  }
  octx.putImageData(imgData, 0, 0);
  return off;
}

function drawHeatmapOverlay(ctx, thermalCanvas, projectedPoints, activeCluster) {
  if (!projectedPoints || projectedPoints.length === 0) return;

  ctx.save();
  if (thermalCanvas) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(thermalCanvas, 0, 0, RADAR_SIZE, RADAR_SIZE);
  }

  // Subtle pinpoint markers so exact event spots are readable inside heat clouds
  for (const pt of projectedPoints) {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = pt.type === 'kill' ? 'rgba(74, 222, 128, 0.85)' : 'rgba(255, 255, 255, 0.82)';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(8, 8, 12, 0.85)';
    ctx.stroke();
  }

  // Highlight hovered hotspot cluster
  if (activeCluster) {
    ctx.beginPath();
    ctx.arc(activeCluster.x, activeCluster.y, HEATMAP_HOVER_RADIUS_PX, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 42, 68, 0.14)';
    ctx.fill();
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

function clusterPointsList(points, floorTag, idPrefix) {
  const clusters = [];
  const used = new Array(points.length).fill(false);

  for (let i = 0; i < points.length; i++) {
    if (used[i]) continue;
    const seed = points[i];
    const members = [seed];
    used[i] = true;

    for (let j = i + 1; j < points.length; j++) {
      if (used[j]) continue;
      if (Math.hypot(points[j].x - seed.x, points[j].y - seed.y) <= HEATMAP_HOVER_RADIUS_PX * 1.15) {
        members.push(points[j]);
        used[j] = true;
      }
    }

    const avgX = members.reduce((s, m) => s + m.x, 0) / members.length;
    const avgY = members.reduce((s, m) => s + m.y, 0) / members.length;
    const zVals = members.map((m) => m.z).filter((v) => v !== null && v !== undefined);
    const avgZ = zVals.length > 0 ? zVals.reduce((s, v) => s + v, 0) / zVals.length : null;
    const deaths = members.filter((m) => m.type === 'death').length;
    const kills = members.filter((m) => m.type === 'kill').length;
    const rounds = [...new Set(members.map((m) => m.roundNumber))].sort((a, b) => a - b);

    clusters.push({
      id: `${idPrefix}-${i}`,
      floor: floorTag,
      x: avgX,
      y: avgY,
      z: avgZ,
      total: members.length,
      deaths,
      kills,
      rounds,
    });
  }

  return clusters;
}

function buildHeatmapClusters(projectedPoints, lowerLevelZThreshold = null) {
  if (!projectedPoints || projectedPoints.length === 0) return [];

  let clusters;
  if (lowerLevelZThreshold != null) {
    const upperPts = [];
    const lowerPts = [];
    for (const p of projectedPoints) {
      if (matchesFloor(p.z, 'lower', lowerLevelZThreshold)) {
        lowerPts.push(p);
      } else {
        upperPts.push(p);
      }
    }
    clusters = [
      ...clusterPointsList(upperPts, 'upper', 'hc-u'),
      ...clusterPointsList(lowerPts, 'lower', 'hc-l'),
    ];
  } else {
    clusters = clusterPointsList(projectedPoints, null, 'hc');
  }

  clusters.sort((a, b) => b.total - a.total || b.deaths - a.deaths);
  return clusters.slice(0, 5);
}

function getClampedTooltipStyle(pos, containerEl, estWidth = 225, estHeight = 136) {
  const cw = containerEl?.clientWidth || 460;
  const ch = containerEl?.clientHeight || 460;
  const left = Math.max(12, Math.min(pos.x + 14, cw - estWidth));
  const top =
    pos.y + estHeight + 12 > ch
      ? Math.max(12, pos.y - estHeight - 10)
      : Math.max(12, pos.y - 12);
  return { left: `${left}px`, top: `${top}px` };
}

const SIDEBAR_GRENADE_META = {
  Smoke: { label: 'Smoke', icon: '☁', cls: 'nade-smoke' },
  Molotov: { label: 'Molotov', icon: '🔥', cls: 'nade-molotov' },
  Flash: { label: 'Flash', icon: '✦', cls: 'nade-flash' },
  HE: { label: 'HE', icon: '✹', cls: 'nade-he' },
  Decoy: { label: 'Decoy', icon: '◎', cls: 'nade-smoke' },
};

export default function RadarMap({
  mapName,
  targetSteamId,
  radarEvents = [],
  heatmapPoints = [],
  roundReplays = [],
  selectedRound,
  onSelectRound,
  jumpRequest = null,
  highlightedGrenadeId = null,
  onClearHighlightedGrenade = null,
  onHoverGrenade = null,
  onPinGrenade = null,
  showBackToMistakes = false,
  onBackToMistakes = null,
  mistakeQueue = null,
  onNavigateMistake = null,
}) {
  const radarPanelRef = useRef(null);
  const canvasRef = useRef(null);
  const bgCanvasRef = useRef(null);
  const containerRef = useRef(null);
  const lowerCanvasRef = useRef(null);
  const lowerBgCanvasRef = useRef(null);
  const lowerContainerRef = useRef(null);

  // 60 FPS hot-path refs: live time lives in ref so rAF never triggers 60 Hz React re-renders
  const currentTimeRef = useRef(0);
  const scrubberInputRef = useRef(null);
  const lastUiSyncTsRef = useRef(0);
  const lastAppliedJumpSeqRef = useRef(null);
  const drawReplayFrameRef = useRef(() => {});
  const labelWidthCacheRef = useRef(new Map());
  const lastHeatmapHoverSigRef = useRef('');

  const hasReplayData = useMemo(
    () => (roundReplays || []).some((r) => r.frames && r.frames.length > 0),
    [roundReplays]
  );

  const [viewMode, setViewMode] = useState(hasReplayData ? 'replay' : 'heatmap');
  const [overviewFilter, setOverviewFilter] = useState('all');
  const [heatmapTypeFilter, setHeatmapTypeFilter] = useState('death');
  const [heatmapSideFilter, setHeatmapSideFilter] = useState('all');
  // Static full-round trajectories OFF by default — dynamic time-synced trajectories are active!
  const [showAllStaticTrajectories, setShowAllStaticTrajectories] = useState(false);
  const [showBulletTracers, setShowBulletTracers] = useState(true);
  const [trajectoryFilter, setTrajectoryFilter] = useState('all');
  const [liveOnlyKillfeed, setLiveOnlyKillfeed] = useState(false);
  const [sidebarTab, setSidebarTab] = useState('loadout'); // 'loadout' | 'killfeed' | 'grenades'
  const [sidebarGrenadeScope, setSidebarGrenadeScope] = useState('all'); // 'all' | 'mine'
  const [localHoveredGrenadeId, setLocalHoveredGrenadeId] = useState(null);
  const [localPinnedGrenadeId, setLocalPinnedGrenadeId] = useState(null);

  const [radarImgError, setRadarImgError] = useState(false);
  const [lowerImgError, setLowerImgError] = useState(false);
  const [floorLayoutMode, setFloorLayoutMode] = useState('split');
  const [canvasMetrics, setCanvasMetrics] = useState(() => ({
    cssSize: 780,
    dpr: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 3) : 1,
  }));
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [hoveredHeatmapCluster, setHoveredHeatmapCluster] = useState(null);
  const [hoveredFloor, setHoveredFloor] = useState('upper');
  const [sidebarHoveredCluster, setSidebarHoveredCluster] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  // Throttled (~10 Hz) UI time driving React HUDs (Loadout, Killfeed, clock, C4 HUD)
  const [uiTime, setUiTime] = useState(0);
  const [hoveredTimelineMarker, setHoveredTimelineMarker] = useState(null);

  const mapKey = useMemo(() => normalizeMapKey(mapName), [mapName]);
  const mapConfig = MAP_RADAR_CONFIG[mapKey] || null;
  const multiLevelCfg = MULTI_LEVEL_MAPS[mapKey] || null;
  const lowerLevelZThreshold = multiLevelCfg?.threshold ?? MAP_LOWER_LEVEL_Z[mapKey] ?? null;
  const isSplitView = Boolean(multiLevelCfg && floorLayoutMode === 'split');
  const useStaticRadarImg = Boolean(mapConfig && !radarImgError);

  const effectiveHighlightedGrenadeId =
    highlightedGrenadeId || localHoveredGrenadeId || localPinnedGrenadeId;

  useEffect(() => {
    setRadarImgError(false);
    setLowerImgError(false);
    if (MULTI_LEVEL_MAPS[mapKey]) {
      setFloorLayoutMode('split');
    }
  }, [mapKey]);

  // Keep canvas backing store crisp across Windows HiDPI scaling (125%–200%) & responsive resizes
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateMetrics = () => {
      const rect = el.getBoundingClientRect();
      const nextCss = Math.max(240, Math.round(rect.width || 780));
      const nextDpr = Math.min(window.devicePixelRatio || 1, 3);
      setCanvasMetrics((prev) =>
        prev.cssSize === nextCss && prev.dpr === nextDpr
          ? prev
          : { cssSize: nextCss, dpr: nextDpr }
      );
    };

    updateMetrics();
    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateMetrics);
      ro.observe(el);
    }
    window.addEventListener('resize', updateMetrics);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updateMetrics);
    };
  }, []);

  // Draw static fallback grid on dedicated bottom layer(s) ONLY when no PNG radar is available
  useEffect(() => {
    const drawBg = (bgCanvas, label) => {
      if (!bgCanvas) return;
      const ctx = bgCanvas.getContext('2d');
      if (!ctx) return;
      const { cssSize, dpr } = canvasMetrics;
      const backing = Math.max(1, Math.round(cssSize * dpr));
      if (bgCanvas.width !== backing || bgCanvas.height !== backing) {
        bgCanvas.width = backing;
        bgCanvas.height = backing;
      }
      const scale = backing / RADAR_SIZE;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      drawFallbackGrid(ctx, RADAR_SIZE, label);
    };

    if (!useStaticRadarImg) {
      drawBg(bgCanvasRef.current, mapName);
    }
    if (isSplitView && (!useStaticRadarImg || lowerImgError)) {
      drawBg(lowerBgCanvasRef.current, `${mapName || 'MAP'} · LOWER`);
    }
  }, [useStaticRadarImg, isSplitView, lowerImgError, mapName, canvasMetrics]);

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

  const timelineMax = Math.max(maxReplayDuration, 10);

  const syncScrubberDom = (timeSec, maxDur = timelineMax) => {
    const input = scrubberInputRef.current;
    if (!input) return;
    const safeMax = Math.max(maxDur || 10, 10);
    const clamped = Math.max(0, Math.min(timeSec, safeMax));
    input.value = String(clamped);
    const pct = Math.min(100, Math.max(0, (clamped / safeMax) * 100));
    input.style.setProperty('--scrub-pct', `${pct}%`);
  };

  const setReplayTimeImmediate = (nextTime) => {
    const clamped = Math.max(0, Math.min(nextTime, timelineMax));
    currentTimeRef.current = clamped;
    lastUiSyncTsRef.current = performance.now();
    syncScrubberDom(clamped, timelineMax);
    setUiTime(clamped);
    drawReplayFrameRef.current(clamped);
  };

  // Sync uncontrolled range scrubber DOM whenever it mounts or timelineMax changes
  useEffect(() => {
    if (viewMode === 'replay' && activeRoundReplay) {
      syncScrubberDom(currentTimeRef.current, timelineMax);
    }
  }, [viewMode, activeRoundReplay, timelineMax]);

  // #36(b): Reset playback state ONLY when activeRoundReplay object actually changes (StrictMode mount-safe for #13)
  const prevRoundReplayRef = useRef(activeRoundReplay);
  useEffect(() => {
    if (prevRoundReplayRef.current === activeRoundReplay) return;
    prevRoundReplayRef.current = activeRoundReplay;
    currentTimeRef.current = 0;
    lastUiSyncTsRef.current = 0;
    setUiTime(0);
    setIsPlaying(false);
    setHoveredTimelineMarker(null);
    setLocalHoveredGrenadeId(null);
    setLocalPinnedGrenadeId(null);
    syncScrubberDom(0, timelineMax);
  }, [activeRoundReplay]);

  // #13: Apply each jumpRequest strictly ONCE by sequence key
  useEffect(() => {
    if (!jumpRequest) return;
    const reqSeq =
      jumpRequest.seq ?? `${jumpRequest.time ?? 0}:${Boolean(jumpRequest.autoPlay)}`;
    if (lastAppliedJumpSeqRef.current === reqSeq) return;
    lastAppliedJumpSeqRef.current = reqSeq;

    if (hasReplayData) {
      setViewMode('replay');
    }
    const targetSec = Math.max(0, Math.min(jumpRequest.time ?? 0, maxReplayDuration));
    currentTimeRef.current = targetSec;
    lastUiSyncTsRef.current = performance.now();
    syncScrubberDom(targetSec, Math.max(maxReplayDuration, 10));
    setUiTime(targetSec);
    setIsPlaying(Boolean(jumpRequest.autoPlay));
    drawReplayFrameRef.current(targetSec);
  }, [jumpRequest, hasReplayData, maxReplayDuration]);

  // #19: 60 FPS canvas-only rAF loop + ~10 Hz throttled React HUD sync (never calls setIsPlaying inside setState!)
  useEffect(() => {
    if (!isPlaying || viewMode !== 'replay' || !activeRoundReplay) return;

    let rafId = null;
    let lastTs = performance.now();
    lastUiSyncTsRef.current = lastTs;
    const safeMax = Math.max(maxReplayDuration, 10);

    const step = (ts) => {
      const dtSec = Math.min((ts - lastTs) / 1000, 0.1);
      lastTs = ts;

      const next = currentTimeRef.current + dtSec * speed;
      if (next >= maxReplayDuration) {
        currentTimeRef.current = maxReplayDuration;
        syncScrubberDom(maxReplayDuration, safeMax);
        drawReplayFrameRef.current(maxReplayDuration);
        lastUiSyncTsRef.current = ts;
        setUiTime(maxReplayDuration);
        setIsPlaying(false);
        return;
      }

      currentTimeRef.current = next;
      syncScrubberDom(next, safeMax);
      drawReplayFrameRef.current(next);

      if (ts - lastUiSyncTsRef.current >= 100) {
        lastUiSyncTsRef.current = ts;
        setUiTime(next);
      }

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
        const primaryZ = ev.isPlayerKill
          ? (ev.attackerZ ?? ev.victimZ ?? null)
          : (ev.victimZ ?? ev.attackerZ ?? null);
        return {
          event: ev,
          x: primary.x,
          y: primary.y,
          z: primaryZ,
          attackerZ: ev.attackerZ ?? null,
          victimZ: ev.victimZ ?? null,
          attackerPt,
          victimPt,
        };
      })
      .filter(Boolean);
  }, [filteredOverviewEvents, project]);

  useEffect(() => {
    setHoveredIndex(null);
    setHoveredHeatmapCluster(null);
    setSidebarHoveredCluster(null);
    lastHeatmapHoverSigRef.current = '';
  }, [overviewFilter, heatmapTypeFilter, heatmapSideFilter, viewMode, mapName]);

  // Normalized heatmap dataset (uses backend heatmapPoints or falls back to radarEvents)
  const normalizedHeatmapPoints = useMemo(() => {
    if (heatmapPoints && heatmapPoints.length > 0) {
      return heatmapPoints;
    }
    const derived = [];
    for (const ev of radarEvents) {
      if (ev.isPlayerKill && ev.attackerX != null && ev.attackerY != null) {
        derived.push({
          x: ev.attackerX,
          y: ev.attackerY,
          z: ev.attackerZ ?? null,
          type: 'kill',
          side: ev.playerSide || 'Unknown',
          roundNumber: ev.roundNumber,
        });
      } else if (!ev.isPlayerKill && ev.victimX != null && ev.victimY != null) {
        derived.push({
          x: ev.victimX,
          y: ev.victimY,
          z: ev.victimZ ?? null,
          type: 'death',
          side: ev.playerSide || 'Unknown',
          roundNumber: ev.roundNumber,
        });
      }
    }
    return derived;
  }, [heatmapPoints, radarEvents]);

  const heatmapCounts = useMemo(() => {
    let deaths = 0;
    let kills = 0;
    let ct = 0;
    let t = 0;
    for (const p of normalizedHeatmapPoints) {
      if (p.type === 'kill') kills++;
      else deaths++;
      if (p.side === 'CT') ct++;
      else if (p.side === 'T') t++;
    }
    return { all: normalizedHeatmapPoints.length, deaths, kills, ct, t };
  }, [normalizedHeatmapPoints]);

  const projectedHeatmapPoints = useMemo(() => {
    return normalizedHeatmapPoints
      .filter((p) => {
        if (heatmapTypeFilter !== 'all' && p.type !== heatmapTypeFilter) return false;
        if (heatmapSideFilter !== 'all' && p.side !== heatmapSideFilter) return false;
        return true;
      })
      .map((p) => {
        const pt = project(p.x, p.y);
        if (!pt) return null;
        return { ...p, x: pt.x, y: pt.y };
      })
      .filter(Boolean);
  }, [normalizedHeatmapPoints, heatmapTypeFilter, heatmapSideFilter, project]);

  // #24: Partition heatmap clusters by floor on multi-level maps
  const topHeatmapClusters = useMemo(
    () => buildHeatmapClusters(projectedHeatmapPoints, lowerLevelZThreshold),
    [projectedHeatmapPoints, lowerLevelZThreshold]
  );

  // #22: Cache 256x256 thermal offscreen canvas(es) so hover only does drawImage + ring
  const cachedHeatmapCanvases = useMemo(() => {
    if (isSplitView) {
      const upperPts = [];
      const lowerPts = [];
      for (const p of projectedHeatmapPoints) {
        if (matchesFloor(p.z, 'upper', lowerLevelZThreshold)) upperPts.push(p);
        if (matchesFloor(p.z, 'lower', lowerLevelZThreshold)) lowerPts.push(p);
      }
      return {
        upperPts,
        lowerPts,
        upperCanvas: buildThermalHeatmapCanvas(upperPts),
        lowerCanvas: buildThermalHeatmapCanvas(lowerPts),
        allPts: projectedHeatmapPoints,
        allCanvas: null,
      };
    }
    return {
      upperPts: [],
      lowerPts: [],
      upperCanvas: null,
      lowerCanvas: null,
      allPts: projectedHeatmapPoints,
      allCanvas: buildThermalHeatmapCanvas(projectedHeatmapPoints),
    };
  }, [projectedHeatmapPoints, isSplitView, lowerLevelZThreshold]);

  // #20 & #34: Pre-index round tracers, blind events, and grenade bounces/floor spans ONCE per round
  const roundPerfData = useMemo(() => {
    if (!activeRoundReplay) {
      return {
        sortedBulletTracers: [],
        blindsByVictim: new Map(),
        grenadeMeta: new Map(),
        sortedGrenades: [],
      };
    }

    const sortedBulletTracers = (activeRoundReplay.bulletTracers || [])
      .slice()
      .sort((a, b) => (a.timeSeconds ?? 0) - (b.timeSeconds ?? 0));

    const blindsByVictim = new Map();
    for (const be of activeRoundReplay.blindEvents || []) {
      if (!be?.victimSteamId) continue;
      let list = blindsByVictim.get(be.victimSteamId);
      if (!list) {
        list = [];
        blindsByVictim.set(be.victimSteamId, list);
      }
      list.push(be);
    }

    const grenadeMeta = new Map();
    const sortedGrenades = (activeRoundReplay.grenades || []).slice().sort((a, b) => {
      const ta = getGrenadeTimings(a).det;
      const tb = getGrenadeTimings(b).det;
      return ta - tb;
    });

    for (const g of activeRoundReplay.grenades || []) {
      const { throwT, det, endT } = getGrenadeTimings(g);
      const throwZ = getGrenadeZ(g, true);
      const endZ = getGrenadeZ(g, false);
      const bounces = (g.bounces || []).map((b) => estimateBounceInfo(b, g.trajectory, endZ));

      let hasUpper = matchesFloor(throwZ, 'upper', lowerLevelZThreshold) ||
        matchesFloor(endZ, 'upper', lowerLevelZThreshold);
      let hasLower = matchesFloor(throwZ, 'lower', lowerLevelZThreshold) ||
        matchesFloor(endZ, 'lower', lowerLevelZThreshold);

      if (lowerLevelZThreshold != null && g.trajectory?.length) {
        for (let i = 0; i < g.trajectory.length; i++) {
          const pz = g.trajectory[i].z;
          if (pz != null) {
            if (pz >= lowerLevelZThreshold) hasUpper = true;
            else hasLower = true;
            if (hasUpper && hasLower) break;
          }
        }
      }

      grenadeMeta.set(g, {
        throwT,
        det,
        endT,
        throwZ,
        endZ,
        hasUpper,
        hasLower,
        bounces,
      });
    }

    return { sortedBulletTracers, blindsByVictim, grenadeMeta, sortedGrenades };
  }, [activeRoundReplay, lowerLevelZThreshold]);

  const loadoutIndex = useMemo(
    () => buildLoadoutIndex(activeRoundReplay),
    [activeRoundReplay]
  );

  // Fallback roster when viewing legacy data without loadoutFrames
  const fallbackRoster = useMemo(() => {
    if (!activeRoundReplay || loadoutIndex.hasKeyframes) return [];
    const seen = new Map();
    for (const f of activeRoundReplay.frames || []) {
      for (const p of f.players || []) {
        if (!seen.has(p.steamId)) {
          seen.set(p.steamId, { steamId: p.steamId, name: p.name, team: p.team });
        }
      }
    }
    return Array.from(seen.values());
  }, [activeRoundReplay, loadoutIndex.hasKeyframes]);

  // Throttled (~10 Hz) UI-side snapshots for Loadout HUD, C4 HUD, alive counter & killfeed
  const uiLivePlayers = useMemo(() => {
    if (viewMode !== 'replay' || !activeRoundReplay) return [];
    return getInterpolatedPlayers(activeRoundReplay.frames, uiTime);
  }, [viewMode, activeRoundReplay, uiTime]);

  const liveBombHud = useMemo(() => {
    if (viewMode !== 'replay' || !activeRoundReplay) return null;
    return computeLiveBombHud(activeRoundReplay, uiTime, mapKey);
  }, [viewMode, activeRoundReplay, uiTime, mapKey]);

  const liveTeamLoadout = useMemo(() => {
    if (viewMode !== 'replay' || !activeRoundReplay) {
      return {
        ct: [],
        t: [],
        bySteamId: new Map(),
        ctTotalMoney: 0,
        tTotalMoney: 0,
        ctAlive: 0,
        tAlive: 0,
        hasMoneyData: false,
      };
    }
    return computeLiveTeamLoadout(
      activeRoundReplay,
      loadoutIndex,
      fallbackRoster,
      uiLivePlayers,
      uiTime,
      liveBombHud
    );
  }, [viewMode, activeRoundReplay, loadoutIndex, fallbackRoster, uiLivePlayers, uiTime, liveBombHud]);

  // #25: Keep .alive-counter strictly synced with Loadout HUD exact-tick death when keyframes exist
  const aliveCounts = useMemo(() => {
    if (loadoutIndex.hasKeyframes) {
      return { ct: liveTeamLoadout.ctAlive, t: liveTeamLoadout.tAlive };
    }
    let ct = 0;
    let t = 0;
    for (const p of uiLivePlayers) {
      if (p.team === 'CT') ct++;
      else if (p.team === 'T') t++;
    }
    return { ct, t };
  }, [loadoutIndex.hasKeyframes, liveTeamLoadout.ctAlive, liveTeamLoadout.tAlive, uiLivePlayers]);

  const highlightedGrenade = useMemo(() => {
    if (!effectiveHighlightedGrenadeId || !activeRoundReplay?.grenades) return null;
    return activeRoundReplay.grenades.find((g) => g.id === effectiveHighlightedGrenadeId) || null;
  }, [effectiveHighlightedGrenadeId, activeRoundReplay]);

  const visibleKillfeed = useMemo(() => {
    const allKills = activeRoundReplay?.kills || [];
    if (!liveOnlyKillfeed) return allKills;
    return allKills.filter((k) => k.timeSeconds <= uiTime);
  }, [activeRoundReplay, liveOnlyKillfeed, uiTime]);

  // #43: Sidebar round grenades list (all / mine)
  const sidebarGrenades = useMemo(() => {
    const all = roundPerfData.sortedGrenades;
    if (sidebarGrenadeScope === 'mine') {
      return all.filter((g) => g.isTargetPlayer);
    }
    return all;
  }, [roundPerfData.sortedGrenades, sidebarGrenadeScope]);

  const sidebarMineGrenadeCount = useMemo(
    () => roundPerfData.sortedGrenades.filter((g) => g.isTargetPlayer).length,
    [roundPerfData.sortedGrenades]
  );

  // #19: Memoize round <option> descriptors and scrubber grenade pins
  const roundSelectOptions = useMemo(() => {
    return roundReplays.map((r) => {
      const bm = getBuyTypeMeta(r.buyType, r.roundNumber);
      const bombTag = r.bombState?.defusedTimeSeconds
        ? ' · C4 Defused'
        : r.bombState?.explodeTimeSeconds
          ? ' · C4 Boom'
          : r.bombState?.plantTimeSeconds
            ? ' · C4 Plant'
            : '';
      const resLabel =
        r.result === 'Win' ? 'Перемога' : r.result === 'Loss' ? 'Поразка' : '—';
      return {
        roundNumber: r.roundNumber,
        label: `R${r.roundNumber} [${bm.label}] · ${r.playerSide} · ${resLabel} (${r.kills?.length || 0} кілів, ${r.grenades?.length || 0} гранат${bombTag})`,
      };
    });
  }, [roundReplays]);

  const scrubberGrenadePins = useMemo(() => {
    if (!activeRoundReplay?.grenades?.length) return [];
    return activeRoundReplay.grenades.map((g, idx) => {
      const meta = roundPerfData.grenadeMeta.get(g);
      const det = meta ? meta.det : getGrenadeTimings(g).det;
      const pct = Math.min(99, Math.max(1, (det / timelineMax) * 100));
      return {
        key: g.id || `g-${idx}`,
        cls: `scrubber-nade nade-dot-${(g.type || '').toLowerCase()}`,
        left: `${pct}%`,
      };
    });
  }, [activeRoundReplay, roundPerfData.grenadeMeta, timelineMax]);

  const matchesTrajectoryFilter = (g) => {
    if (trajectoryFilter === 'all') return true;
    if (trajectoryFilter === 'mine') return Boolean(g.isTargetPlayer);
    return g.type === trajectoryFilter;
  };

  // Direct 60 FPS Replay Canvas Renderer (invoked directly by rAF & non-time redraw effect)
  drawReplayFrameRef.current = (timeSec) => {
    if (viewMode !== 'replay' || !activeRoundReplay) return;
    const primaryCanvas = canvasRef.current;
    if (!primaryCanvas) return;
    const primaryCtx = primaryCanvas.getContext('2d');
    if (!primaryCtx) return;

    const lowerCanvas = isSplitView ? lowerCanvasRef.current : null;
    const lowerCtx = lowerCanvas ? lowerCanvas.getContext('2d') : null;

    const { cssSize, dpr } = canvasMetrics;
    const backingSize = Math.max(1, Math.round(cssSize * dpr));
    const logicalScale = backingSize / RADAR_SIZE;

    const prepCanvas = (canvas, ctx) => {
      if (!canvas || !ctx) return;
      if (canvas.width !== backingSize || canvas.height !== backingSize) {
        canvas.width = backingSize;
        canvas.height = backingSize;
      }
      ctx.setTransform(logicalScale, 0, 0, logicalScale, 0, 0);
      ctx.clearRect(0, 0, RADAR_SIZE, RADAR_SIZE);
    };

    const framePlayers = getInterpolatedPlayers(activeRoundReplay.frames, timeSec);
    const frameBombHud = computeLiveBombHud(activeRoundReplay, timeSec, mapKey);
    const frameDroppedBomb = computeLiveDroppedBomb(activeRoundReplay, timeSec);
    const frameLoadout = computeLiveTeamLoadout(
      activeRoundReplay,
      loadoutIndex,
      fallbackRoster,
      framePlayers,
      timeSec,
      frameBombHud
    );
    const fireSprite = getFireCellSprite();

    const renderReplayOnContext = (ctx, floorFilter) => {
      const grenades = activeRoundReplay.grenades || [];
      const inSplit = floorFilter !== 'all';
      const isLowerSingle = (z) =>
        !inSplit && lowerLevelZThreshold !== null && z != null && z < lowerLevelZThreshold;

      const grenadeTrajectoryVisibleOnFloor = (g, meta) => {
        if (!inSplit) return true;
        if (meta) return floorFilter === 'lower' ? meta.hasLower : meta.hasUpper;
        const throwZ = getGrenadeZ(g, true);
        const endZ = getGrenadeZ(g, false);
        return (
          matchesFloor(throwZ, floorFilter, lowerLevelZThreshold) ||
          matchesFloor(endZ, floorFilter, lowerLevelZThreshold)
        );
      };

      // 1. Optional static trajectories (ONLY when user explicitly toggles it ON)
      if (showAllStaticTrajectories) {
        for (const g of grenades) {
          if (Boolean(effectiveHighlightedGrenadeId && g.id === effectiveHighlightedGrenadeId)) continue;
          if (!matchesTrajectoryFilter(g)) continue;
          if (!g.trajectory || g.trajectory.length < 2) continue;
          const meta = roundPerfData.grenadeMeta.get(g);
          if (!grenadeTrajectoryVisibleOnFloor(g, meta)) continue;
          const dimMul = isLowerSingle(meta?.endZ ?? getGrenadeZ(g, false)) ? 0.55 : 1;

          drawFullGrenadeTrajectory(ctx, g, project, {
            isHighlighted: false,
            alpha: 0.4 * dimMul,
            lineWidth: 2.1,
            dashed: true,
            drawEndpoints: true,
            floorFilter,
            lowerLevelZThreshold,
            inSplit,
            grenadeMeta: meta,
          });
        }
      }

      // 2. Dynamic time-synced grenade trajectories (Z-clipped in Split View, zero shadowBlur)
      for (const g of grenades) {
        if (Boolean(effectiveHighlightedGrenadeId && g.id === effectiveHighlightedGrenadeId)) continue;
        if (!matchesTrajectoryFilter(g)) continue;
        if (!g.trajectory || g.trajectory.length < 2) continue;
        const meta = roundPerfData.grenadeMeta.get(g);
        if (!grenadeTrajectoryVisibleOnFloor(g, meta)) continue;

        const throwT = meta ? meta.throwT : getGrenadeTimings(g).throwT;
        const det = meta ? meta.det : getGrenadeTimings(g).det;
        if (timeSec < throwT) continue;

        const style = getNadeStyle(g.type);
        const endZ = meta?.endZ ?? getGrenadeZ(g, false);

        if (timeSec <= det) {
          const sampled = sampleTrajectoryAtTime(g.trajectory, timeSec);
          if (!sampled) continue;
          const headPt = project(sampled.x, sampled.y);
          if (!headPt) continue;

          const headZ = sampled.z ?? endZ;
          const headOnThisFloor =
            !inSplit || matchesFloor(headZ, floorFilter, lowerLevelZThreshold);
          const singleDim = isLowerSingle(headZ) ? 0.55 : 1;

          // Build trajectory prefix up to current flight point and Z-clip in Split View
          const activeRaw = g.trajectory.slice(0, sampled.upToIndex + 1);
          activeRaw.push({ x: sampled.x, y: sampled.y, z: sampled.z });
          const subpaths = buildClippedTrajectorySubpaths(
            activeRaw,
            project,
            floorFilter,
            lowerLevelZThreshold,
            inSplit,
            endZ
          );

          ctx.save();
          ctx.globalAlpha = (headOnThisFloor ? 1 : 0.48) * singleDim;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          if (subpaths.length > 0) {
            ctx.beginPath();
            for (const sp of subpaths) {
              ctx.moveTo(sp[0].x, sp[0].y);
              for (let i = 1; i < sp.length; i++) {
                ctx.lineTo(sp[i].x, sp[i].y);
              }
            }
            ctx.strokeStyle = style.stroke;
            ctx.lineWidth = 3.2;
            ctx.stroke();
          }

          // Precomputed floor-filtered bounce markers
          const bounces = meta?.bounces || [];
          for (let bi = 0; bi < bounces.length; bi++) {
            const b = bounces[bi];
            if (timeSec < b.timeSeconds) continue;
            if (inSplit && !matchesFloor(b.z ?? endZ, floorFilter, lowerLevelZThreshold)) continue;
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

          if (headOnThisFloor) {
            // Subtle crisp ring halo instead of expensive GPU shadowBlur
            ctx.beginPath();
            ctx.arc(headPt.x, headPt.y, 9.2, 0, Math.PI * 2);
            ctx.fillStyle = style.glow;
            ctx.fill();

            ctx.beginPath();
            ctx.arc(headPt.x, headPt.y, 6.0, 0, Math.PI * 2);
            ctx.fillStyle = style.fill;
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#08080A';
            ctx.stroke();
          }
          ctx.restore();
        } else {
          const fadeAge = timeSec - det;
          if (fadeAge <= TRAJECTORY_FADE_SECONDS) {
            const dimMul = isLowerSingle(endZ) ? 0.55 : 1;
            const fadeAlpha = 0.72 * (1 - fadeAge / TRAJECTORY_FADE_SECONDS) * dimMul;
            drawFullGrenadeTrajectory(ctx, g, project, {
              isHighlighted: false,
              alpha: fadeAlpha,
              lineWidth: 2.6,
              dashed: false,
              drawEndpoints: false,
              floorFilter,
              lowerLevelZThreshold,
              inSplit,
              grenadeMeta: meta,
            });
          }
        }
      }

      // 3. Active detonated grenade effects (Smoke & cached-sprite cell-by-cell Molotov)
      for (const g of grenades) {
        const meta = roundPerfData.grenadeMeta.get(g);
        const det = meta ? meta.det : getGrenadeTimings(g).det;
        const endT = meta ? meta.endT : getGrenadeTimings(g).endT;
        const detZ = meta?.endZ ?? getGrenadeZ(g, false);
        const age = timeSec - det;
        const remaining = endT - timeSec;

        // #21: Molotov with granular CInferno fireCells — offscreen sprite + true-to-scale radius
        if (g.type === 'Molotov' && g.fireCells && g.fireCells.length > 0) {
          if (timeSec < det - 0.05 || timeSec > endT + 0.15) continue;

          const baseCellR = Math.max(6, 46 / worldScale);
          const fadeOutDur = g.extinguishedBySmoke ? 0.45 : 1.0;

          ctx.save();
          for (let ci = 0; ci < g.fireCells.length; ci++) {
            const cell = g.fireCells[ci];
            const cellZ = cell.z ?? detZ;
            if (!matchesFloor(cellZ, floorFilter, lowerLevelZThreshold)) continue;

            const igniteT = cell.igniteTimeSeconds ?? det;
            const extT = cell.extinguishTimeSeconds > 0 ? cell.extinguishTimeSeconds : endT;
            if (timeSec < igniteT || timeSec > extT) continue;

            const cpt = project(cell.x, cell.y);
            if (!cpt) continue;

            const cellAge = timeSec - igniteT;
            const cellRem = extT - timeSec;
            const expandT = Math.min(1, Math.max(0, cellAge / 0.25));
            const expandEase = 1 - Math.pow(1 - expandT, 3);
            const fadeOut = Math.min(1, Math.max(0, cellRem / fadeOutDur));
            const flicker = 0.94 + 0.06 * Math.sin(timeSec * 14 + ci * 2.1);

            const radius =
              baseCellR * (0.28 + 0.72 * expandEase) * (0.85 + 0.15 * fadeOut) * flicker;
            const lowerDim = isLowerSingle(cellZ) ? 0.55 : 1;

            ctx.globalAlpha = fadeOut * lowerDim;
            if (fireSprite) {
              ctx.drawImage(fireSprite, cpt.x - radius, cpt.y - radius, radius * 2, radius * 2);
            } else {
              ctx.beginPath();
              ctx.arc(cpt.x, cpt.y, radius, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(234, 88, 12, 0.45)';
              ctx.fill();
            }
          }
          ctx.restore();
          continue;
        }

        if (timeSec < det || timeSec > endT) continue;
        if (!matchesFloor(detZ, floorFilter, lowerLevelZThreshold)) continue;
        const pt = project(g.x, g.y);
        if (!pt) continue;
        const lowerDim = isLowerSingle(detZ) ? 0.55 : 1;

        if (g.type === 'Smoke') {
          const baseRadius = Math.max(24, 144 / worldScale);
          const bloomRaw = Math.min(1, Math.max(0, age / 0.55));
          const bloomEase = 1 - Math.pow(1 - bloomRaw, 3);
          const fadeOut = Math.min(1, Math.max(0, remaining / 2.0));
          const radius = baseRadius * (0.25 + 0.75 * bloomEase);
          const alpha = 0.8 * (0.45 + 0.55 * bloomEase) * fadeOut;

          const grad = ctx.createRadialGradient(
            pt.x - radius * 0.12,
            pt.y - radius * 0.12,
            radius * 0.08,
            pt.x,
            pt.y,
            radius
          );
          grad.addColorStop(0, `rgba(232, 236, 242, ${(alpha * 0.94).toFixed(3)})`);
          grad.addColorStop(0.68, `rgba(176, 184, 196, ${(alpha * 0.82).toFixed(3)})`);
          grad.addColorStop(0.92, `rgba(130, 138, 150, ${(alpha * 0.44).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(120, 128, 140, 0)');

          const teamRing =
            g.throwerTeam === 'CT'
              ? `rgba(110, 168, 216, ${(alpha * 0.65).toFixed(3)})`
              : g.throwerTeam === 'T'
                ? `rgba(212, 154, 78, ${(alpha * 0.65).toFixed(3)})`
                : `rgba(220, 224, 230, ${(alpha * 0.52).toFixed(3)})`;

          ctx.save();
          ctx.globalAlpha = lowerDim;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.strokeStyle = teamRing;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
        } else if (g.type === 'Molotov') {
          const baseRadius = Math.max(22, 128 / worldScale);
          const fadeIn = Math.min(1, Math.max(0, age / 0.35));
          const fadeOut = Math.min(1, Math.max(0, remaining / 1.0));
          const radius = baseRadius * (0.35 + 0.65 * fadeIn) * (0.85 + 0.15 * fadeOut);
          const flicker = 0.92 + 0.08 * Math.sin(timeSec * 14 + pt.x);

          ctx.save();
          ctx.globalAlpha = 0.85 * fadeOut * flicker * lowerDim;
          if (fireSprite) {
            ctx.drawImage(fireSprite, pt.x - radius, pt.y - radius, radius * 2, radius * 2);
          } else {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(234, 88, 12, 0.5)';
            ctx.fill();
          }
          ctx.restore();
        } else if (g.type === 'Flash') {
          const progress = Math.min(1, age / 1.5);
          const radius = 14 + progress * 34;
          const alpha = Math.max(0, 1 - progress);

          ctx.save();
          ctx.globalAlpha = lowerDim;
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
          for (let rIdx = 0; rIdx < 8; rIdx++) {
            const a = (rIdx * Math.PI) / 4;
            ctx.beginPath();
            ctx.moveTo(pt.x + Math.cos(a) * 5, pt.y + Math.sin(a) * 5);
            ctx.lineTo(
              pt.x + Math.cos(a) * (radius * 0.75),
              pt.y + Math.sin(a) * (radius * 0.75)
            );
            ctx.stroke();
          }
          ctx.restore();
        } else if (g.type === 'HE') {
          const progress = Math.min(1, age / 1.0);
          const radius = 12 + progress * 32;
          const alpha = Math.max(0, 1 - progress);

          ctx.save();
          ctx.globalAlpha = lowerDim;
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

      // 4. Spotlight highlighted grenade from Sidebar Grenades tab / Utility hover/click
      if (highlightedGrenade) {
        const hMeta = roundPerfData.grenadeMeta.get(highlightedGrenade);
        if (grenadeTrajectoryVisibleOnFloor(highlightedGrenade, hMeta)) {
          drawFullGrenadeTrajectory(ctx, highlightedGrenade, project, {
            isHighlighted: true,
            alpha: 1,
            lineWidth: 4.2,
            dashed: false,
            drawEndpoints: true,
            floorFilter,
            lowerLevelZThreshold,
            inSplit,
            grenadeMeta: hMeta,
          });
        }
      }

      // 4b. #20 & #24: Binary-searched live bullet tracers (flat stroke, zero gradient allocations, vertical & cross-floor sparks)
      const tracers = roundPerfData.sortedBulletTracers;
      if (showBulletTracers && tracers.length > 0) {
        const minTracerT = timeSec - BULLET_TRACER_DURATION_SECONDS;
        let lo = 0;
        let hi = tracers.length;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if ((tracers[mid].timeSeconds ?? 0) < minTracerT) lo = mid + 1;
          else hi = mid;
        }

        ctx.save();
        ctx.lineCap = 'round';
        for (let ti = lo; ti < tracers.length; ti++) {
          const tr = tracers[ti];
          const trTime = tr.timeSeconds ?? 0;
          if (trTime > timeSec) break;
          const age = timeSec - trTime;
          if (age < 0 || age > BULLET_TRACER_DURATION_SECONDS) continue;

          const startOnFloor = matchesFloor(tr.startZ, floorFilter, lowerLevelZThreshold);
          const endOnFloor = matchesFloor(tr.endZ, floorFilter, lowerLevelZThreshold);
          if (!startOnFloor && !endOnFloor) continue;

          const sPt = project(tr.startX, tr.startY);
          const ePt = project(tr.endX, tr.endY);
          if (!sPt || !ePt) continue;

          const fade = Math.max(0, 1 - age / BULLET_TRACER_DURATION_SECONDS);
          const isTargetShot = tr.shooterSteamId === targetSteamId;
          const baseAlpha = isTargetShot ? 0.88 : 0.58;
          const rgb = isTargetShot
            ? '255, 255, 255'
            : tr.team === 'CT'
              ? '110, 168, 216'
              : tr.team === 'T'
                ? '212, 154, 78'
                : '212, 212, 216';

          const dx = ePt.x - sPt.x;
          const dy = ePt.y - sPt.y;
          const dist = Math.hypot(dx, dy);

          // Vertical shots (e.g. Nuke vents): render crisp muzzle/impact dot instead of dropping
          if (dist < 2) {
            const dotPt = endOnFloor ? ePt : sPt;
            ctx.beginPath();
            ctx.arc(dotPt.x, dotPt.y, isTargetShot ? 3.2 : 2.4, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${rgb}, ${(baseAlpha * fade).toFixed(3)})`;
            ctx.fill();
            if (isTargetShot) {
              ctx.beginPath();
              ctx.arc(dotPt.x, dotPt.y, 1.3, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(255, 255, 255, ${fade.toFixed(3)})`;
              ctx.fill();
            }
            continue;
          }

          if (!inSplit || (startOnFloor && endOnFloor)) {
            const muzzleOffset = Math.min(8, dist * 0.25);
            const sx = sPt.x + (dx / dist) * muzzleOffset;
            const sy = sPt.y + (dy / dist) * muzzleOffset;

            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ePt.x, ePt.y);
            ctx.strokeStyle = `rgba(${rgb}, ${(baseAlpha * fade * 0.82).toFixed(3)})`;
            ctx.lineWidth = isTargetShot ? 1.8 : 1.3;
            ctx.stroke();

            if (age <= 0.16) {
              const sparkFade = 1 - age / 0.16;
              ctx.beginPath();
              ctx.arc(ePt.x, ePt.y, isTargetShot ? 2.8 : 2.1, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(${rgb}, ${(baseAlpha * sparkFade).toFixed(3)})`;
              ctx.fill();
              if (isTargetShot) {
                ctx.beginPath();
                ctx.arc(ePt.x, ePt.y, 1.3, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 255, 255, ${sparkFade.toFixed(3)})`;
                ctx.fill();
              }
            }
          } else {
            // Cross-floor shot in 2-floor Split View: crisp directional stub + impact spark on landing floor
            const anchor = startOnFloor ? sPt : ePt;
            const dirX = startOnFloor ? dx / dist : -dx / dist;
            const dirY = startOnFloor ? dy / dist : -dy / dist;
            const stubLen = Math.min(36, dist);
            ctx.beginPath();
            ctx.moveTo(anchor.x, anchor.y);
            ctx.lineTo(anchor.x + dirX * stubLen, anchor.y + dirY * stubLen);
            ctx.strokeStyle = `rgba(${rgb}, ${(baseAlpha * fade * 0.85).toFixed(3)})`;
            ctx.lineWidth = isTargetShot ? 1.7 : 1.25;
            ctx.setLineDash([4, 3]);
            ctx.stroke();
            ctx.setLineDash([]);

            if (endOnFloor && age <= 0.16) {
              const sparkFade = 1 - age / 0.16;
              ctx.beginPath();
              ctx.arc(ePt.x, ePt.y, isTargetShot ? 2.8 : 2.1, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(${rgb}, ${(baseAlpha * sparkFade).toFixed(3)})`;
              ctx.fill();
            }
          }
        }
        ctx.restore();
      }

      // 5. Crisp 0.8s kill shot tracers (no expensive shadowBlur), ground X markers & cross-floor indicators
      for (const k of activeRoundReplay.kills || []) {
        if (timeSec < k.timeSeconds) continue;
        const age = timeSec - k.timeSeconds;
        const vPt = project(k.victimX, k.victimY);
        const aPt = project(k.attackerX, k.attackerY);

        const attackerOnFloor = matchesFloor(k.attackerZ, floorFilter, lowerLevelZThreshold);
        const victimOnFloor = matchesFloor(k.victimZ, floorFilter, lowerLevelZThreshold);
        const isCrossFloorKill = inSplit && attackerOnFloor !== victimOnFloor;

        if (vPt && victimOnFloor) {
          ctx.save();
          const xAlpha = age < 2.2 ? 0.94 : 0.42;
          ctx.strokeStyle =
            k.victimTeam === 'CT'
              ? `rgba(110, 168, 216, ${xAlpha})`
              : `rgba(212, 154, 78, ${xAlpha})`;
          ctx.lineWidth = k.isHeadshot && age < 1.5 ? 2.6 : 2.1;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(vPt.x - 5.5, vPt.y - 5.5);
          ctx.lineTo(vPt.x + 5.5, vPt.y + 5.5);
          ctx.moveTo(vPt.x + 5.5, vPt.y - 5.5);
          ctx.lineTo(vPt.x - 5.5, vPt.y + 5.5);
          ctx.stroke();

          if (isCrossFloorKill && age <= 2.6) {
            const badgeAlpha = Math.max(0.35, 1 - age / 2.6);
            ctx.fillStyle = `rgba(248, 250, 252, ${badgeAlpha.toFixed(2)})`;
            ctx.font = '800 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(floorFilter === 'lower' ? '↓' : '↑', vPt.x + 12, vPt.y - 9);
          }
          ctx.restore();
        }

        const tracerDur = isCrossFloorKill ? 1.1 : 0.8;
        if (age <= tracerDur && aPt && vPt) {
          const lineAlpha = Math.max(0, 1 - age / tracerDur);
          const isTargetKill = k.attackerSteamId === targetSteamId;
          const isTargetDeath = k.victimSteamId === targetSteamId;
          const baseStroke = isTargetKill
            ? `rgba(16, 185, 129, ${lineAlpha.toFixed(2)})`
            : isTargetDeath
              ? `rgba(255, 42, 68, ${lineAlpha.toFixed(2)})`
              : k.isHeadshot
                ? `rgba(253, 224, 71, ${(lineAlpha * 0.95).toFixed(2)})`
                : `rgba(248, 250, 252, ${(lineAlpha * 0.72).toFixed(2)})`;

          if (attackerOnFloor && victimOnFloor) {
            ctx.save();
            ctx.lineCap = 'round';
            if (k.isHeadshot) {
              // Crisp flat outer halo instead of GPU shadowBlur
              ctx.beginPath();
              ctx.moveTo(aPt.x, aPt.y);
              ctx.lineTo(vPt.x, vPt.y);
              ctx.strokeStyle = isTargetKill
                ? `rgba(16, 185, 129, ${(lineAlpha * 0.32).toFixed(2)})`
                : isTargetDeath
                  ? `rgba(255, 42, 68, ${(lineAlpha * 0.32).toFixed(2)})`
                  : `rgba(253, 224, 71, ${(lineAlpha * 0.34).toFixed(2)})`;
              ctx.lineWidth = 6;
              ctx.stroke();
            }

            ctx.beginPath();
            ctx.moveTo(aPt.x, aPt.y);
            ctx.lineTo(vPt.x, vPt.y);
            ctx.strokeStyle = baseStroke;
            ctx.lineWidth = k.isHeadshot ? 2.6 : isTargetKill || isTargetDeath ? 2.1 : 1.5;
            ctx.stroke();

            if (k.isHeadshot) {
              ctx.beginPath();
              ctx.moveTo(aPt.x, aPt.y);
              ctx.lineTo(vPt.x, vPt.y);
              ctx.strokeStyle = `rgba(255, 255, 255, ${(lineAlpha * 0.85).toFixed(2)})`;
              ctx.lineWidth = 1.05;
              ctx.stroke();
            }
            ctx.restore();
          } else if (isCrossFloorKill) {
            const anchor = attackerOnFloor ? aPt : vPt;
            const other = attackerOnFloor ? vPt : aPt;
            const dx = other.x - anchor.x;
            const dy = other.y - anchor.y;
            const dist = Math.hypot(dx, dy);
            const stubLen = Math.min(34, dist);

            ctx.save();
            if (dist > 4) {
              ctx.beginPath();
              ctx.moveTo(anchor.x, anchor.y);
              ctx.lineTo(anchor.x + (dx / dist) * stubLen, anchor.y + (dy / dist) * stubLen);
              ctx.strokeStyle = baseStroke;
              ctx.lineWidth = 2;
              ctx.setLineDash([4, 3]);
              ctx.stroke();
              ctx.setLineDash([]);
            }

            ctx.beginPath();
            ctx.arc(anchor.x, anchor.y, 13, 0, Math.PI * 2);
            ctx.strokeStyle = baseStroke;
            ctx.lineWidth = 1.6;
            ctx.setLineDash([3, 3]);
            ctx.stroke();
            ctx.setLineDash([]);

            if (attackerOnFloor) {
              ctx.fillStyle = baseStroke;
              ctx.font = '800 11px "JetBrains Mono", monospace';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(floorFilter === 'upper' ? '↓' : '↑', anchor.x + 12, anchor.y - 11);
            }
            ctx.restore();
          }
        }
      }

      // 6. #23 & #25: Alive players (strictly synced with loadoutFrames exact-tick death when available)
      const projectedPlayerItems = [];
      for (const p of framePlayers) {
        const loadoutNow = frameLoadout.bySteamId.get(p.steamId);
        if (loadoutIndex.hasKeyframes && (!loadoutNow || !loadoutNow.isAlive)) {
          continue;
        }
        if (!matchesFloor(p.z, floorFilter, lowerLevelZThreshold)) continue;
        const pt = project(p.x, p.y);
        if (!pt) continue;
        const isTarget = p.steamId === targetSteamId;
        const isLowerLevel = isLowerSingle(p.z);
        const canvasAngle = (-p.yaw * Math.PI) / 180;
        const fx = Math.cos(canvasAngle);
        const fy = Math.sin(canvasAngle);
        projectedPlayerItems.push({
          player: p,
          loadoutNow,
          pt,
          isTarget,
          isLowerLevel,
          r: isTarget ? 10 : 9,
          canvasAngle,
          fx,
          fy,
          facingDown: fy > 0.65,
        });
      }

      projectedPlayerItems.sort((a, b) => Number(b.isLowerLevel) - Number(a.isLowerLevel));

      for (const item of projectedPlayerItems) {
        const {
          player: p,
          loadoutNow,
          pt,
          isTarget,
          isLowerLevel,
          r,
          canvasAngle,
          fx,
          facingDown,
        } = item;
        const isCT = p.team === 'CT';
        const baseColor = isCT ? '#6EA8D8' : '#D49A4E';
        const coneColor = isCT ? 'rgba(110, 168, 216, 0.22)' : 'rgba(212, 154, 78, 0.22)';
        const levelAlpha = isLowerLevel ? 0.72 : 1;

        ctx.save();
        ctx.globalAlpha = levelAlpha;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.arc(pt.x, pt.y, isTarget ? 42 : 34, canvasAngle - 0.36, canvasAngle + 0.36);
        ctx.closePath();
        ctx.fillStyle = isTarget ? 'rgba(255, 42, 68, 0.24)' : coneColor;
        ctx.fill();
        ctx.restore();

        // #23: Separated concentric focus ring (r + 4.0 white, r + 6.8 dashed red — zero shadowBlur)
        if (isTarget) {
          ctx.save();
          ctx.globalAlpha = levelAlpha;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r + 4.0, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r + 6.8, 0, Math.PI * 2);
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = 'rgba(255, 42, 68, 0.85)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        // #34 & #23: Indexed victim blind events + Flash Arc at r + 10.5 (never collides with focus ring)
        const victimBlinds = roundPerfData.blindsByVictim.get(p.steamId);
        let activeBlind = null;
        if (victimBlinds) {
          let bestPriority = -1;
          for (let bi = 0; bi < victimBlinds.length; bi++) {
            const be = victimBlinds[bi];
            const start = be.startTimeSeconds ?? 0;
            const rawDur = be.durationSeconds ?? 0;
            const isHalf = be.isHalfFlash ?? rawDur < 1.75;
            const effDur =
              be.effectiveDurationSeconds ??
              (isHalf ? Math.min(rawDur * 0.6, 0.9) : Math.max(0.6, rawDur - 0.6));
            const fullDur =
              be.fullBlindDurationSeconds ??
              (isHalf ? Math.max(0, rawDur - 1.35) : Math.max(0.3, rawDur - 1.4));

            if (effDur > 0 && timeSec >= start && timeSec < start + effDur) {
              const elapsed = timeSec - start;
              const rem = start + effDur - timeSec;
              const inFullPhase = !isHalf && elapsed < fullDur;
              const priority = (inFullPhase ? 100 : 0) + rem;
              if (priority > bestPriority) {
                bestPriority = priority;
                activeBlind = { effDur, fullDur, elapsed, rem, isHalf, inFullPhase };
              }
            }
          }
        }

        if (activeBlind) {
          const progress = Math.max(0, Math.min(1, activeBlind.rem / activeBlind.effDur));
          const isFadingOrHalf =
            activeBlind.isHalf || activeBlind.elapsed >= activeBlind.fullDur;
          ctx.save();
          ctx.globalAlpha = levelAlpha;
          ctx.beginPath();
          ctx.setLineDash([4, 3]);
          ctx.arc(pt.x, pt.y, r + 10.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
          ctx.strokeStyle = isFadingOrHalf
            ? 'rgba(250, 204, 21, 0.55)'
            : 'rgba(255, 255, 255, 0.95)';
          ctx.lineWidth = isFadingOrHalf ? 1.6 : 2.5;
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        const activeName = loadoutNow?.activeWeapon || p.activeWeapon || '';
        const activeCat =
          loadoutNow?.activeItemCategory ||
          p.activeItemCategory ||
          inferItemCategory(activeName);
        const hasBomb = loadoutIndex.hasKeyframes
          ? Boolean(loadoutNow?.hasC4)
          : Boolean(p.hasBomb && !frameBombHud);
        const showBackC4 = hasBomb && !frameBombHud && activeCat !== 'c4';
        const effectiveHp =
          loadoutIndex.hasKeyframes && loadoutNow ? (loadoutNow.health ?? p.hp) : p.hp;

        ctx.save();
        ctx.globalAlpha = levelAlpha;

        // Player circle
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fillStyle = baseColor;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = isTarget ? '#FFFFFF' : '#08090D';
        ctx.stroke();

        // #23: HP bar drawn BEFORE active weapon/item, flipped above player when looking sharply downward
        const barW = 24;
        const barH = 3.5;
        const barX = pt.x - barW / 2;
        const barY = facingDown ? pt.y - r - 11 : pt.y + r + 9;
        const hpRatio = Math.max(0, Math.min(1, (effectiveHp || 0) / 100));
        ctx.fillStyle = 'rgba(8, 9, 13, 0.9)';
        ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
        ctx.fillStyle = hpRatio > 0.5 ? '#10B981' : hpRatio > 0.25 ? '#F59E0B' : '#FF2A44';
        ctx.fillRect(barX, barY, barW * hpRatio, barH);

        // #23: Active item in hand drawn AFTER HP bar so barrel/blade/orb/Zeus/C4 is never obscured
        drawPlayerActiveItem(ctx, pt, r, canvasAngle, activeCat, activeName);

        // #23: Single-map lower-floor marker (▼) flipped to opposite horizontal side of facing direction
        if (isLowerLevel) {
          const sideSign = fx >= 0 ? -1 : 1;
          const ix = pt.x + sideSign * (r + 7);
          const iy = showBackC4 ? pt.y + r - 1 : pt.y - r + 2;
          drawLowerIndicatorTriangle(ctx, ix, iy);
        }
        ctx.restore();

        // #23: Back-shoulder C4 flipped opposite facing direction
        if (showBackC4) {
          drawCarrierC4Icon(ctx, pt.x, pt.y, r, fx, facingDown);
        }
      }

      // 6b. #23 & #34: Anti-overlapping player nicknames with width cache & circle exclusion
      if (projectedPlayerItems.length > 0) {
        const proximityLogical = 28 * (RADAR_SIZE / Math.max(240, cssSize));
        const layout = resolvePlayerLabelLayout(
          ctx,
          projectedPlayerItems,
          proximityLogical,
          labelWidthCacheRef.current
        );
        for (const entry of layout) {
          const { item, label, pillW, pillH, cx, cy } = entry;
          const rx = cx - pillW / 2;
          const ry = cy - pillH / 2;

          ctx.save();
          ctx.globalAlpha = item.isLowerLevel ? 0.82 : 1;
          ctx.beginPath();
          ctx.roundRect(rx, ry, pillW, pillH, 4.5);
          ctx.fillStyle = 'rgba(8, 9, 13, 0.76)';
          ctx.fill();
          if (item.isTarget) {
            ctx.lineWidth = 1;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.stroke();
          }

          ctx.font = item.isTarget
            ? '700 12.5px "Inter", sans-serif'
            : '600 11.5px "Inter", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = item.isTarget ? '#FFFFFF' : '#E5E7EB';
          ctx.fillText(label, cx, cy + 0.5);
          ctx.restore();
        }
      }

      // 7. Dropped C4 on ground (filtered by floor + single-map dimming)
      if (
        frameDroppedBomb &&
        !frameBombHud &&
        matchesFloor(frameDroppedBomb.z, floorFilter, lowerLevelZThreshold)
      ) {
        const dropPt = project(frameDroppedBomb.x, frameDroppedBomb.y);
        if (dropPt) {
          drawDroppedC4Icon(ctx, dropPt.x, dropPt.y, isLowerSingle(frameDroppedBomb.z));
        }
      }

      // 8. Planted C4 beacon, countdown & active defuse progress arc (filtered by floor + single-map dimming)
      if (frameBombHud && matchesFloor(frameBombHud.plantZ, floorFilter, lowerLevelZThreshold)) {
        const pulseSpeed =
          frameBombHud.urgency === 'critical' ? 10 : frameBombHud.urgency === 'warning' ? 6 : 3.5;
        const pulse = (Math.sin(timeSec * pulseSpeed * Math.PI * 0.5) + 1) / 2;
        drawPlantedBombOverlay(
          ctx,
          frameBombHud,
          project,
          pulse,
          isLowerSingle(frameBombHud.plantZ)
        );
      }
    };

    if (isSplitView) {
      prepCanvas(primaryCanvas, primaryCtx);
      renderReplayOnContext(primaryCtx, 'upper');
      if (lowerCanvas && lowerCtx) {
        prepCanvas(lowerCanvas, lowerCtx);
        renderReplayOnContext(lowerCtx, 'lower');
      }
    } else {
      prepCanvas(primaryCanvas, primaryCtx);
      renderReplayOnContext(primaryCtx, 'all');
    }
  };

  // Main Dynamic Foreground Canvas Effect (Replay non-time redraws, Cached Heatmap, Overview)
  useEffect(() => {
    if (viewMode === 'replay' && activeRoundReplay) {
      drawReplayFrameRef.current(currentTimeRef.current);
      return;
    }

    const primaryCanvas = canvasRef.current;
    if (!primaryCanvas) return;
    const primaryCtx = primaryCanvas.getContext('2d');
    if (!primaryCtx) return;

    const lowerCanvas = isSplitView ? lowerCanvasRef.current : null;
    const lowerCtx = lowerCanvas ? lowerCanvas.getContext('2d') : null;

    const { cssSize, dpr } = canvasMetrics;
    const backingSize = Math.max(1, Math.round(cssSize * dpr));
    const logicalScale = backingSize / RADAR_SIZE;

    const prepCanvas = (canvas, ctx) => {
      if (!canvas || !ctx) return;
      if (canvas.width !== backingSize || canvas.height !== backingSize) {
        canvas.width = backingSize;
        canvas.height = backingSize;
      }
      ctx.setTransform(logicalScale, 0, 0, logicalScale, 0, 0);
      ctx.clearRect(0, 0, RADAR_SIZE, RADAR_SIZE);
    };

    // #22: Heatmap Mode — uses pre-baked offscreen thermal canvas(es) (zero getImageData on hover!)
    if (viewMode === 'heatmap') {
      if (isSplitView) {
        const sidebarIsUpper =
          sidebarHoveredCluster &&
          (sidebarHoveredCluster.floor
            ? sidebarHoveredCluster.floor === 'upper'
            : matchesFloor(sidebarHoveredCluster.z, 'upper', lowerLevelZThreshold));
        const sidebarIsLower =
          sidebarHoveredCluster &&
          (sidebarHoveredCluster.floor
            ? sidebarHoveredCluster.floor === 'lower'
            : matchesFloor(sidebarHoveredCluster.z, 'lower', lowerLevelZThreshold));

        const activeUpperCluster =
          (hoveredHeatmapCluster && hoveredFloor === 'upper' ? hoveredHeatmapCluster : null) ||
          (sidebarIsUpper ? sidebarHoveredCluster : null);
        const activeLowerCluster =
          (hoveredHeatmapCluster && hoveredFloor === 'lower' ? hoveredHeatmapCluster : null) ||
          (sidebarIsLower ? sidebarHoveredCluster : null);

        prepCanvas(primaryCanvas, primaryCtx);
        drawHeatmapOverlay(
          primaryCtx,
          cachedHeatmapCanvases.upperCanvas,
          cachedHeatmapCanvases.upperPts,
          activeUpperCluster
        );
        if (lowerCanvas && lowerCtx) {
          prepCanvas(lowerCanvas, lowerCtx);
          drawHeatmapOverlay(
            lowerCtx,
            cachedHeatmapCanvases.lowerCanvas,
            cachedHeatmapCanvases.lowerPts,
            activeLowerCluster
          );
        }
      } else {
        prepCanvas(primaryCanvas, primaryCtx);
        drawHeatmapOverlay(
          primaryCtx,
          cachedHeatmapCanvases.allCanvas,
          cachedHeatmapCanvases.allPts,
          hoveredHeatmapCluster || sidebarHoveredCluster
        );
      }
      return;
    }

    // Overview Mode (All Match Duels — supports Split View & cross-floor duel stubs!)
    const hasEarlyDeaths = projectedOverviewMarkers.some(
      (m) => !m.event.isPlayerKill && m.event.isEarlyDeath
    );
    let animationId = null;

    const renderOverviewOnContext = (ctx, floorFilter, pulse) => {
      const inSplit = floorFilter !== 'all';
      if (hoveredIndex !== null && projectedOverviewMarkers[hoveredIndex]) {
        const hovered = projectedOverviewMarkers[hoveredIndex];
        const { attackerPt, victimPt, event } = hovered;
        const aOnFloor = matchesFloor(hovered.attackerZ, floorFilter, lowerLevelZThreshold);
        const vOnFloor = matchesFloor(hovered.victimZ, floorFilter, lowerLevelZThreshold);
        const strokeCol = event.isPlayerKill
          ? 'rgba(16, 185, 129, 0.95)'
          : 'rgba(255, 42, 68, 0.95)';
        const solidCol = event.isPlayerKill ? '#10B981' : '#FF2A44';

        if (attackerPt && victimPt && aOnFloor && vOnFloor) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(attackerPt.x, attackerPt.y);
          ctx.lineTo(victimPt.x, victimPt.y);
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = 3.2;
          ctx.setLineDash([10, 6]);
          ctx.stroke();
          ctx.setLineDash([]);

          const secondary = event.isPlayerKill ? victimPt : attackerPt;
          ctx.beginPath();
          ctx.arc(secondary.x, secondary.y, 7.5, 0, Math.PI * 2);
          ctx.fillStyle = event.isPlayerKill
            ? 'rgba(16, 185, 129, 0.25)'
            : 'rgba(255, 42, 68, 0.25)';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = solidCol;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(secondary.x - 4, secondary.y - 4);
          ctx.lineTo(secondary.x + 4, secondary.y + 4);
          ctx.moveTo(secondary.x + 4, secondary.y - 4);
          ctx.lineTo(secondary.x - 4, secondary.y + 4);
          ctx.stroke();
          ctx.restore();
        } else if (inSplit && attackerPt && victimPt && aOnFloor !== vOnFloor) {
          // #24: Cross-floor duel in Overview Split View — render directional stub + ↓/↑ badge
          const anchor = aOnFloor ? attackerPt : victimPt;
          const other = aOnFloor ? victimPt : attackerPt;
          const dx = other.x - anchor.x;
          const dy = other.y - anchor.y;
          const dist = Math.hypot(dx, dy);
          const stubLen = Math.min(36, dist);

          ctx.save();
          if (dist > 4) {
            ctx.beginPath();
            ctx.moveTo(anchor.x, anchor.y);
            ctx.lineTo(anchor.x + (dx / dist) * stubLen, anchor.y + (dy / dist) * stubLen);
            ctx.strokeStyle = strokeCol;
            ctx.lineWidth = 2.8;
            ctx.setLineDash([6, 4]);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          ctx.beginPath();
          ctx.arc(anchor.x, anchor.y, 14, 0, Math.PI * 2);
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = 1.8;
          ctx.setLineDash([3, 3]);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = '#FFFFFF';
          ctx.font = '800 12px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(floorFilter === 'upper' ? '↓' : '↑', anchor.x + 15, anchor.y - 12);
          ctx.restore();
        }
      }

      projectedOverviewMarkers.forEach((marker, idx) => {
        if (inSplit && !matchesFloor(marker.z, floorFilter, lowerLevelZThreshold)) return;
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
          ctx.fillStyle = isKill ? 'rgba(16, 185, 129, 0.25)' : 'rgba(255, 42, 68, 0.28)';
          ctx.fill();
        }

        const radius = isHovered ? 11.5 : isEarly ? 10 : 8.5;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = isKill ? '#10B981' : isEarly ? '#FF2A44' : '#E11D48';
        ctx.fill();
        ctx.lineWidth = isHovered ? 3 : 2.2;
        ctx.strokeStyle = isHovered ? '#FFFFFF' : '#08090D';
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
    };

    const renderOverview = (timestamp = 0) => {
      const pulse = (Math.sin(timestamp / 260) + 1) / 2;

      if (isSplitView) {
        prepCanvas(primaryCanvas, primaryCtx);
        renderOverviewOnContext(primaryCtx, 'upper', pulse);
        if (lowerCanvas && lowerCtx) {
          prepCanvas(lowerCanvas, lowerCtx);
          renderOverviewOnContext(lowerCtx, 'lower', pulse);
        }
      } else {
        prepCanvas(primaryCanvas, primaryCtx);
        renderOverviewOnContext(primaryCtx, 'all', pulse);
      }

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
    isSplitView,
    activeRoundReplay,
    roundPerfData,
    loadoutIndex,
    fallbackRoster,
    canvasMetrics,
    lowerLevelZThreshold,
    mapKey,
    mapName,
    project,
    worldScale,
    targetSteamId,
    showAllStaticTrajectories,
    showBulletTracers,
    trajectoryFilter,
    effectiveHighlightedGrenadeId,
    highlightedGrenade,
    cachedHeatmapCanvases,
    hoveredHeatmapCluster,
    hoveredFloor,
    sidebarHoveredCluster,
    projectedOverviewMarkers,
    hoveredIndex,
  ]);

  const handleMouseMove = (e, floor = 'all') => {
    const isLower = floor === 'lower';
    const canvas = isLower ? lowerCanvasRef.current : canvasRef.current;
    const container = isLower ? lowerContainerRef.current : containerRef.current;
    if (!canvas || !container) return;

    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const scaleX = RADAR_SIZE / rect.width;
    const scaleY = RADAR_SIZE / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;
    const effectiveFilter = isSplitView ? (isLower ? 'lower' : 'upper') : 'all';

    if (viewMode === 'heatmap') {
      const floorPts = isSplitView
        ? isLower
          ? cachedHeatmapCanvases.lowerPts
          : cachedHeatmapCanvases.upperPts
        : cachedHeatmapCanvases.allPts;

      if (floorPts.length === 0) {
        if (lastHeatmapHoverSigRef.current !== '') {
          lastHeatmapHoverSigRef.current = '';
          setHoveredHeatmapCluster(null);
        }
        return;
      }

      const hitIndices = [];
      const hitMembers = [];
      for (let i = 0; i < floorPts.length; i++) {
        const pt = floorPts[i];
        if (Math.hypot(pt.x - mx, pt.y - my) <= HEATMAP_HOVER_RADIUS_PX) {
          hitIndices.push(i);
          hitMembers.push(pt);
        }
      }

      if (hitMembers.length === 0) {
        if (lastHeatmapHoverSigRef.current !== '') {
          lastHeatmapHoverSigRef.current = '';
          setHoveredHeatmapCluster(null);
        }
        return;
      }

      const containerRect = container.getBoundingClientRect();
      setTooltipPos({
        x: e.clientX - containerRect.left,
        y: e.clientY - containerRect.top,
      });

      // #22: Skip setHoveredHeatmapCluster when hovered point set signature hasn't changed
      const sig = `${effectiveFilter}:${hitIndices.join(',')}`;
      if (sig === lastHeatmapHoverSigRef.current) return;
      lastHeatmapHoverSigRef.current = sig;

      const avgX = hitMembers.reduce((s, m) => s + m.x, 0) / hitMembers.length;
      const avgY = hitMembers.reduce((s, m) => s + m.y, 0) / hitMembers.length;
      const deaths = hitMembers.filter((m) => m.type === 'death').length;
      const kills = hitMembers.filter((m) => m.type === 'kill').length;
      const ctCount = hitMembers.filter((m) => m.side === 'CT').length;
      const tCount = hitMembers.filter((m) => m.side === 'T').length;
      const rounds = [...new Set(hitMembers.map((m) => m.roundNumber))].sort((a, b) => a - b);

      setHoveredFloor(isLower ? 'lower' : 'upper');
      setHoveredHeatmapCluster({
        x: avgX,
        y: avgY,
        total: hitMembers.length,
        deaths,
        kills,
        ctCount,
        tCount,
        rounds,
      });
      return;
    }

    if (viewMode !== 'overview' || projectedOverviewMarkers.length === 0) return;

    let closestIdx = null;
    let closestDistSq = HOVER_HIT_RADIUS_PX * HOVER_HIT_RADIUS_PX;

    for (let i = 0; i < projectedOverviewMarkers.length; i++) {
      if (
        effectiveFilter !== 'all' &&
        !matchesFloor(projectedOverviewMarkers[i].z, effectiveFilter, lowerLevelZThreshold)
      ) {
        continue;
      }
      const dx = projectedOverviewMarkers[i].x - mx;
      const dy = projectedOverviewMarkers[i].y - my;
      const distSq = dx * dx + dy * dy;
      if (distSq <= closestDistSq) {
        closestDistSq = distSq;
        closestIdx = i;
      }
    }

    setHoveredFloor(isLower ? 'lower' : 'upper');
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
    lastHeatmapHoverSigRef.current = '';
    setHoveredHeatmapCluster(null);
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
    if (currentTimeRef.current >= maxReplayDuration - 0.05) {
      setReplayTimeImmediate(0);
      setIsPlaying(true);
    } else if (isPlaying) {
      // Snap React HUDs cleanly to exact paused moment (outside state updater for StrictMode purity)
      setUiTime(currentTimeRef.current);
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
    }
  };

  const handleClearHighlight = () => {
    setLocalHoveredGrenadeId(null);
    setLocalPinnedGrenadeId(null);
    onClearHighlightedGrenade?.();
  };

  const handleHoverSidebarGrenade = (id) => {
    const safeId = id || null;
    setLocalHoveredGrenadeId(safeId);
    onHoverGrenade?.(safeId);
  };

  const handleJumpToSidebarGrenade = (g) => {
    const meta = roundPerfData.grenadeMeta.get(g);
    const throwT = meta ? meta.throwT : getGrenadeTimings(g).throwT;
    const rewind = Math.max(0, throwT - 1.5);
    const safeId = g.id || null;
    setLocalPinnedGrenadeId(safeId);
    onPinGrenade?.(safeId);
    setReplayTimeImmediate(rewind);
    setIsPlaying(true);
  };

  const timelineMarkers = useMemo(() => {
    if (!activeRoundReplay) return [];
    const list = [];

    for (let i = 0; i < (activeRoundReplay.kills || []).length; i++) {
      const k = activeRoundReplay.kills[i];
      const pct = Math.min(99, Math.max(1, (k.timeSeconds / timelineMax) * 100));
      if (k.attackerSteamId === targetSteamId) {
        list.push({
          id: `tl-kill-${i}`,
          kind: 'kill',
          timeSeconds: k.timeSeconds,
          pct,
          label: `${formatClock(k.timeSeconds)} · Фраг з ${k.weapon}${k.isHeadshot ? ' (HS)' : ''}`,
          sub: `Жертва: ${k.victimName}`,
          z: 5,
        });
      } else if (k.victimSteamId === targetSteamId) {
        list.push({
          id: `tl-death-${i}`,
          kind: 'death',
          timeSeconds: k.timeSeconds,
          pct,
          label: `${formatClock(k.timeSeconds)} · Смерть від ${k.weapon}`,
          sub: `Вбивця: ${k.attackerName}${k.isHeadshot ? ' (HS)' : ''}`,
          z: 6,
        });
      } else {
        list.push({
          id: `tl-other-${i}`,
          kind: 'other_kill',
          timeSeconds: k.timeSeconds,
          pct,
          label: `${formatClock(k.timeSeconds)} · ${k.attackerName} → ${k.victimName}`,
          sub: `${k.weapon}${k.isHeadshot ? ' (HS)' : ''}`,
          z: 2,
        });
      }
    }

    if (activeRoundReplay.bombState?.plantTimeSeconds != null) {
      const pt = activeRoundReplay.bombState.plantTimeSeconds;
      list.push({
        id: 'tl-c4-plant',
        kind: 'c4_plant',
        timeSeconds: pt,
        pct: Math.min(99, Math.max(1, (pt / timelineMax) * 100)),
        label: `${formatClock(pt)} · Плент C4${activeRoundReplay.bombState.site ? ` (${activeRoundReplay.bombState.site})` : ''}`,
        sub: activeRoundReplay.bombState.planterName
          ? `Встановив: ${activeRoundReplay.bombState.planterName}`
          : 'Бомба встановлена',
        z: 7,
      });
    }

    if (activeRoundReplay.bombState?.defusedTimeSeconds != null) {
      const dt = activeRoundReplay.bombState.defusedTimeSeconds;
      list.push({
        id: 'tl-c4-defused',
        kind: 'c4_defused',
        timeSeconds: dt,
        pct: Math.min(99, Math.max(1, (dt / timelineMax) * 100)),
        label: `${formatClock(dt)} · Дефʼюз C4`,
        sub: 'Бомбу розміновано',
        z: 6,
      });
    }

    return list;
  }, [activeRoundReplay, targetSteamId, timelineMax]);

  const handleJumpToMarker = (timeSeconds) => {
    const rewind = Math.max(0, (timeSeconds ?? 0) - 2.5);
    setReplayTimeImmediate(rewind);
    setIsPlaying(true);
  };

  // Keyboard hotkeys for 2D Replay Player (when focus is not inside an input/select/textarea)
  const hotkeyCtxRef = useRef({});
  hotkeyCtxRef.current = {
    enabled: viewMode === 'replay' && Boolean(activeRoundReplay),
    timelineMax,
    handleTogglePlay,
    handlePrevRound,
    handleNextRound,
    setReplayTimeImmediate,
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      const ctx = hotkeyCtxRef.current;
      if (!ctx.enabled) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const el = document.activeElement;
      const tag = el?.tagName?.toUpperCase();
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        el?.isContentEditable
      ) {
        return;
      }

      // Only activate hotkeys when the 2D radar stage is actually visible in the viewport
      const wrapEl = containerRef.current;
      if (!wrapEl) return;
      const rect = wrapEl.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight || 0;
      const isVisibleInViewport =
        rect.width > 0 && rect.height > 0 && rect.bottom > 60 && rect.top < vh - 60;
      if (!isVisibleInViewport) return;

      // Do not hijack Space when user has keyboard focus on a button/link outside the radar panel
      if (e.code === 'Space') {
        const isInteractiveOutside =
          (tag === 'BUTTON' || tag === 'A' || el?.getAttribute?.('role') === 'button') &&
          !radarPanelRef.current?.contains(el);
        if (isInteractiveOutside) return;
        e.preventDefault();
        ctx.handleTogglePlay();
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        ctx.setReplayTimeImmediate(
          Math.max(0, Number((currentTimeRef.current - 3).toFixed(2)))
        );
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        ctx.setReplayTimeImmediate(
          Math.min(ctx.timelineMax, Number((currentTimeRef.current + 3).toFixed(2)))
        );
        return;
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        ctx.handlePrevRound();
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        ctx.handleNextRound();
        return;
      }

      const speedIndexMap = { '1': 0, '2': 1, '3': 2, '4': 3 };
      if (Object.prototype.hasOwnProperty.call(speedIndexMap, e.key)) {
        const nextSpeed = PLAYBACK_SPEEDS[speedIndexMap[e.key]];
        if (nextSpeed) {
          e.preventDefault();
          setSpeed(nextSpeed);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const highlightedSummaryText = useMemo(() => {
    if (!highlightedGrenade) return null;
    const meta = roundPerfData.grenadeMeta.get(highlightedGrenade);
    const throwT = meta ? meta.throwT : getGrenadeTimings(highlightedGrenade).throwT;
    const det = meta ? meta.det : getGrenadeTimings(highlightedGrenade).det;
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
  }, [highlightedGrenade, roundPerfData.grenadeMeta]);

  const activeBuyMeta = activeRoundReplay
    ? getBuyTypeMeta(activeRoundReplay.buyType, activeRoundReplay.roundNumber)
    : null;

  const clampedUiClock = formatClock(Math.min(uiTime, timelineMax));
  const roundResultCls =
    activeRoundReplay?.result === 'Win'
      ? 'win'
      : activeRoundReplay?.result === 'Loss'
        ? 'loss'
        : 'unknown';
  const roundResultText =
    activeRoundReplay?.result === 'Win'
      ? 'Перемога'
      : activeRoundReplay?.result === 'Loss'
        ? 'Поразка'
        : '—';

  const renderBombAndClockItems = () => (
    <>
      {liveBombHud?.phase === 'planted' && (
        <div className={`c4-hud-badge urgency-${liveBombHud.urgency} mono`}>
          <span>C4{liveBombHud.site ? ` ${liveBombHud.site}` : ''}</span>
          <span>·</span>
          <strong>{(liveBombHud.remaining ?? 0).toFixed(1)}s</strong>
        </div>
      )}
      {liveBombHud?.activeDefuse && (
        <div
          className={`defuse-hud-badge mono ${
            liveBombHud.activeDefuse.hasEnoughTime ? '' : 'no-time'
          }`}
        >
          DEFUSING ({liveBombHud.activeDefuse.durationSeconds}s) ·{' '}
          {(liveBombHud.activeDefuse.defRemaining ?? 0).toFixed(1)}s
        </div>
      )}
      {liveBombHud?.phase === 'defused' && (
        <div className="c4-hud-badge is-defused mono">✓ C4 DEFUSED</div>
      )}
      {liveBombHud?.phase === 'exploded' && (
        <div className="c4-hud-badge is-exploded mono">✹ C4 EXPLODED</div>
      )}
      <div className="radar-hud-clock mono">{clampedUiClock}</div>
    </>
  );

  const renderHighlightedNadeBanner = (extraClass = '') => {
    if (viewMode !== 'replay' || !highlightedGrenade || !highlightedSummaryText) return null;
    return (
      <div className={`radar-nade-banner ${extraClass}`.trim()}>
        <div className="radar-nade-banner-top">
          <span className={`grenade-badge nade-${highlightedGrenade.type.toLowerCase()}`}>
            {highlightedGrenade.type}
          </span>
          <strong className="radar-nade-thrower">{highlightedGrenade.throwerName}</strong>
          <span className="mono muted">
            {highlightedSummaryText.throwClock} → {highlightedSummaryText.detClock}
          </span>
          <button
            type="button"
            className="radar-nade-close"
            onClick={handleClearHighlight}
            aria-label="Скинути підсвічування гранати"
          >
            ✕
          </button>
        </div>
        <div className="radar-nade-banner-sub mono">
          <span>{highlightedSummaryText.effect}</span>
          {highlightedSummaryText.bounces > 0 && (
            <span>· Відскоків: {highlightedSummaryText.bounces}</span>
          )}
        </div>
      </div>
    );
  };

  return (
    <section className="panel radar-panel" ref={radarPanelRef}>
      <div className="panel-header radar-header">
        <div className="radar-header-text">
          <div className="radar-title-row">
            <h3 className="panel-title">
              {viewMode === 'replay'
                ? '2D-реплей раунду (Refrag View)'
                : viewMode === 'heatmap'
                  ? 'Теплова карта позицій (Heatmap)'
                  : 'Загальна карта дуелей матчу'}
            </h3>
            <span className="pill pill-crimson mono">
              {mapConfig ? `${mapConfig.label} (${mapKey})` : mapName || 'Unknown'}
            </span>
            {showBackToMistakes && onBackToMistakes && (
              <div className="mistake-return-group">
                <button
                  type="button"
                  className="btn-back-mistakes"
                  onClick={onBackToMistakes}
                >
                  ← Назад до моїх помилок
                </button>
                {mistakeQueue && mistakeQueue.items?.length > 0 && (
                  <div
                    className="mistake-playlist-nav"
                    role="group"
                    aria-label="Навігація по списку помилок"
                  >
                    <button
                      type="button"
                      className="mpn-btn"
                      onClick={() => onNavigateMistake?.(-1)}
                      disabled={mistakeQueue.index <= 0}
                      aria-label="Попередня помилка"
                      title="Попередня помилка"
                    >
                      ‹
                    </button>
                    <span className="mpn-counter mono tabular">
                      {mistakeQueue.index + 1}/{mistakeQueue.items.length}
                    </span>
                    <button
                      type="button"
                      className="mpn-btn"
                      onClick={() => onNavigateMistake?.(1)}
                      disabled={mistakeQueue.index >= mistakeQueue.items.length - 1}
                      aria-label="Наступна помилка"
                      title="Наступна помилка"
                    >
                      ›
                    </button>
                    {mistakeQueue.items[mistakeQueue.index]?.title && (
                      <span
                        className="mpn-title"
                        title={mistakeQueue.items[mistakeQueue.index].title}
                      >
                        {mistakeQueue.items[mistakeQueue.index].title}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
          <p className="panel-subtitle">
            {viewMode === 'replay'
              ? 'Живе відтворення раунду: гравці, C4 і дефʼюз, динамічні траєкторії гранат у польоті та синхронізований CS2 кілфід.'
              : viewMode === 'heatmap'
                ? 'Теплова карта скупчення твоїх смертей та фрагів. Наводь на гарячі плями, щоб побачити кількість подій і номери раундів.'
                : 'Наведіть на точку, щоб побачити вектор пострілу, раунд, час та зброю. Пульсуючі червоні точки — ранні смерті <25с.'}
          </p>
        </div>

        <div className="radar-mode-controls">
          {multiLevelCfg && (
            <div className="floor-layout-switch" role="group" aria-label="Відображення поверхів карти">
              <button
                type="button"
                className={`floor-switch-btn ${floorLayoutMode === 'split' ? 'active' : ''}`}
                onClick={() => setFloorLayoutMode('split')}
              >
                2 поверхи
              </button>
              <button
                type="button"
                className={`floor-switch-btn ${floorLayoutMode === 'single' ? 'active' : ''}`}
                onClick={() => setFloorLayoutMode('single')}
              >
                1 карта
              </button>
            </div>
          )}

          <div className="mode-switch" role="tablist" aria-label="Режим радару">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'replay'}
              className={`mode-btn ${viewMode === 'replay' ? 'active' : ''}`}
              onClick={() => setViewMode('replay')}
              disabled={!hasReplayData}
            >
              ▶ 2D-Реплей раунду
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'heatmap'}
              className={`mode-btn ${viewMode === 'heatmap' ? 'active' : ''}`}
              onClick={() => {
                setIsPlaying(false);
                setViewMode('heatmap');
              }}
            >
              🔥 Теплова карта
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'overview'}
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
              {roundSelectOptions.map((opt) => (
                <option key={opt.roundNumber} value={opt.roundNumber}>
                  {opt.label}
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
            {activeBuyMeta && (
              <span
                className={`buy-badge ${activeBuyMeta.cls}`}
                title={
                  activeRoundReplay.teamEquipmentValue
                    ? `Закуп команди: $${activeRoundReplay.teamEquipmentValue.toLocaleString('en-US')} vs Ворог: $${(activeRoundReplay.enemyEquipmentValue || 0).toLocaleString('en-US')}`
                    : activeBuyMeta.label
                }
              >
                {activeBuyMeta.label}
              </span>
            )}
            <span className={`side-tag side-${(activeRoundReplay.playerSide || '').toLowerCase()}`}>
              ВИ: {activeRoundReplay.playerSide}
            </span>
            <span className={`result-badge ${roundResultCls}`}>{roundResultText}</span>
            <span className="alive-counter">
              <span className="ct-txt">CT {aliveCounts.ct}</span>
              <span className="muted">vs</span>
              <span className="t-txt">{aliveCounts.t} T</span>
            </span>
          </div>
        </div>
      ) : viewMode === 'heatmap' ? (
        <div className="overview-filter-bar heatmap-filter-bar">
          <div className="filter-tabs" role="tablist" aria-label="Тип подій теплової карти">
            {HEATMAP_TYPE_FILTERS.map((f) => {
              const count =
                f.key === 'death'
                  ? heatmapCounts.deaths
                  : f.key === 'kill'
                    ? heatmapCounts.kills
                    : heatmapCounts.all;
              return (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={heatmapTypeFilter === f.key}
                  className={`filter-tab ${f.key === 'death' ? 'danger' : f.key === 'kill' ? 'good' : ''} ${
                    heatmapTypeFilter === f.key ? 'active' : ''
                  }`}
                  onClick={() => setHeatmapTypeFilter(f.key)}
                >
                  {f.label} <span className="mono">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="traj-filter-pills" role="group" aria-label="Фільтр сторони теплової карти">
            {HEATMAP_SIDE_FILTERS.map((s) => (
              <button
                key={s.key}
                type="button"
                className={`traj-pill ${heatmapSideFilter === s.key ? 'active' : ''}`}
                onClick={() => setHeatmapSideFilter(s.key)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="overview-filter-bar">
          <div className="filter-tabs" role="tablist" aria-label="Фільтри дуелей">
            <button
              type="button"
              role="tab"
              aria-selected={overviewFilter === 'all'}
              className={`filter-tab ${overviewFilter === 'all' ? 'active' : ''}`}
              onClick={() => setOverviewFilter('all')}
            >
              Усі дуелі <span className="mono">{overviewCounts.all}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={overviewFilter === 'deaths'}
              className={`filter-tab ${overviewFilter === 'deaths' ? 'active' : ''}`}
              onClick={() => setOverviewFilter('deaths')}
            >
              Тільки смерті <span className="mono">{overviewCounts.deaths}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={overviewFilter === 'earlyDeaths'}
              className={`filter-tab danger ${overviewFilter === 'earlyDeaths' ? 'active' : ''}`}
              onClick={() => setOverviewFilter('earlyDeaths')}
            >
              Ранні смерті (&lt;25с) <span className="mono">{overviewCounts.earlyDeaths}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={overviewFilter === 'kills'}
              className={`filter-tab good ${overviewFilter === 'kills' ? 'active' : ''}`}
              onClick={() => setOverviewFilter('kills')}
            >
              Тільки кіли <span className="mono">{overviewCounts.kills}</span>
            </button>
          </div>
        </div>
      )}

      <div className={`radar-body ${isSplitView ? 'is-split-view' : ''}`}>
        <div className="radar-stage">
          {/* #37: Shared compact C4/Defuse/Clock header strip above Split View so it never collides with floor badges */}
          {isSplitView && viewMode === 'replay' && activeRoundReplay && (
            <div className="radar-split-hud-bar">
              <span className="radar-split-hud-label mono">
                R{activeRoundReplay.roundNumber} · 2-FLOOR SYNC
              </span>
              <div className="radar-split-hud-items">{renderBombAndClockItems()}</div>
            </div>
          )}

          <div className={isSplitView ? 'radar-split-grid' : 'radar-single-holder'}>
            <div className={`radar-canvas-wrap ${isSplitView ? 'split-pane' : ''}`} ref={containerRef}>
              {isSplitView && multiLevelCfg && (
                <div className="radar-floor-badge floor-upper display-font">
                  {multiLevelCfg.upperBadge}
                </div>
              )}

              {useStaticRadarImg ? (
                <>
                  <img
                    src={`/radars/${mapKey}.png`}
                    alt=""
                    className="radar-bg-layer"
                    draggable={false}
                    onError={() => setRadarImgError(true)}
                  />
                  <div
                    className={`radar-scrim-layer scrim-${viewMode}`}
                    aria-hidden="true"
                  />
                </>
              ) : (
                <canvas
                  ref={bgCanvasRef}
                  className="radar-bg-layer"
                  aria-hidden="true"
                />
              )}

              <canvas
                ref={canvasRef}
                className={`radar-canvas radar-fg-layer ${hoveredEvent || hoveredHeatmapCluster ? 'cursor-pointer' : ''}`}
                onMouseMove={(e) => handleMouseMove(e, isSplitView ? 'upper' : 'all')}
                onMouseLeave={handleMouseLeave}
              />

              {!isSplitView && viewMode === 'replay' && activeRoundReplay && (
                <div className="radar-hud-top-right">{renderBombAndClockItems()}</div>
              )}

              {!isSplitView && renderHighlightedNadeBanner()}

              {hoveredEvent && (!isSplitView || hoveredFloor === 'upper') && (
                <div
                  className="radar-tooltip"
                  style={getClampedTooltipStyle(tooltipPos, containerRef.current, 215, 136)}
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
                      R{hoveredEvent.roundNumber} · {(hoveredEvent.roundTimeSeconds ?? 0).toFixed(1)}с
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

              {viewMode === 'heatmap' && hoveredHeatmapCluster && (!isSplitView || hoveredFloor === 'upper') && (
                <div
                  className="radar-tooltip heatmap-tooltip"
                  style={getClampedTooltipStyle(tooltipPos, containerRef.current, 230, 146)}
                >
                  <div className="radar-tooltip-head">
                    <span
                      className={`radar-tooltip-badge ${
                        hoveredHeatmapCluster.deaths >= hoveredHeatmapCluster.kills ? 'death' : 'kill'
                      }`}
                    >
                      Гаряча зона · {hoveredHeatmapCluster.total} подій
                    </span>
                  </div>
                  {hoveredHeatmapCluster.deaths > 0 && (
                    <div className="radar-tooltip-row">
                      <span className="muted">Смертей тут:</span>
                      <strong className="text-danger mono">{hoveredHeatmapCluster.deaths}</strong>
                    </div>
                  )}
                  {hoveredHeatmapCluster.kills > 0 && (
                    <div className="radar-tooltip-row">
                      <span className="muted">Фрагів тут:</span>
                      <strong className="text-good mono">{hoveredHeatmapCluster.kills}</strong>
                    </div>
                  )}
                  <div className="radar-tooltip-row">
                    <span className="muted">Раунди:</span>
                    <span className="mono">
                      {hoveredHeatmapCluster.rounds.map((r) => `R${r}`).join(', ')}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {isSplitView && multiLevelCfg && (
              <div className="radar-canvas-wrap split-pane" ref={lowerContainerRef}>
                <div className="radar-floor-badge floor-lower display-font">
                  {multiLevelCfg.lowerBadge}
                </div>

                {useStaticRadarImg && !lowerImgError ? (
                  <>
                    <img
                      src={multiLevelCfg.lowerImg}
                      alt=""
                      className="radar-bg-layer"
                      draggable={false}
                      onError={() => setLowerImgError(true)}
                    />
                    <div
                      className={`radar-scrim-layer scrim-${viewMode}`}
                      aria-hidden="true"
                    />
                  </>
                ) : (
                  <canvas
                    ref={lowerBgCanvasRef}
                    className="radar-bg-layer"
                    aria-hidden="true"
                  />
                )}

                <canvas
                  ref={lowerCanvasRef}
                  className={`radar-canvas radar-fg-layer ${hoveredEvent || hoveredHeatmapCluster ? 'cursor-pointer' : ''}`}
                  onMouseMove={(e) => handleMouseMove(e, 'lower')}
                  onMouseLeave={handleMouseLeave}
                />

                {hoveredEvent && hoveredFloor === 'lower' && (
                  <div
                    className="radar-tooltip"
                    style={getClampedTooltipStyle(tooltipPos, lowerContainerRef.current, 215, 136)}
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
                        R{hoveredEvent.roundNumber} · {(hoveredEvent.roundTimeSeconds ?? 0).toFixed(1)}с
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
                  </div>
                )}

                {viewMode === 'heatmap' && hoveredHeatmapCluster && hoveredFloor === 'lower' && (
                  <div
                    className="radar-tooltip heatmap-tooltip"
                    style={getClampedTooltipStyle(tooltipPos, lowerContainerRef.current, 230, 146)}
                  >
                    <div className="radar-tooltip-head">
                      <span
                        className={`radar-tooltip-badge ${
                          hoveredHeatmapCluster.deaths >= hoveredHeatmapCluster.kills ? 'death' : 'kill'
                        }`}
                      >
                        Гаряча зона · {hoveredHeatmapCluster.total} подій
                      </span>
                    </div>
                    {hoveredHeatmapCluster.deaths > 0 && (
                      <div className="radar-tooltip-row">
                        <span className="muted">Смертей тут:</span>
                        <strong className="text-danger mono">{hoveredHeatmapCluster.deaths}</strong>
                      </div>
                    )}
                    {hoveredHeatmapCluster.kills > 0 && (
                      <div className="radar-tooltip-row">
                        <span className="muted">Фрагів тут:</span>
                        <strong className="text-good mono">{hoveredHeatmapCluster.kills}</strong>
                      </div>
                    )}
                    <div className="radar-tooltip-row">
                      <span className="muted">Раунди:</span>
                      <span className="mono">
                        {hoveredHeatmapCluster.rounds.map((r) => `R${r}`).join(', ')}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {isSplitView && renderHighlightedNadeBanner('radar-nade-banner-split')}

          {viewMode === 'replay' && activeRoundReplay && (
            <div className="replay-controls replay-player-dock">
              <div className="replay-controls-top">
                <div className="replay-buttons">
                  <button
                    type="button"
                    className="btn-play display-font"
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
                      setReplayTimeImmediate(0);
                    }}
                    title="Спочатку раунду"
                    aria-label="Спочатку"
                  >
                    ↺
                  </button>
                </div>

                <div className="replay-time-readout display-font tabular">
                  <span className="replay-time-cur">{clampedUiClock}</span>
                  <span className="muted"> / {formatClock(timelineMax)}</span>
                </div>

                <div className="speed-group" aria-label="Швидкість відтворення">
                  {PLAYBACK_SPEEDS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={`speed-btn display-font tabular ${speed === s ? 'active' : ''}`}
                      onClick={() => setSpeed(s)}
                    >
                      {s}x
                    </button>
                  ))}

                  <div className="replay-hotkeys-wrap">
                    <button
                      type="button"
                      className="replay-hotkeys-btn"
                      aria-label="Гарячі клавіші 2D-плеєра"
                    >
                      <span aria-hidden="true">⌨</span>
                      <span>Клавіші</span>
                    </button>
                    <div className="replay-hotkeys-popover" role="tooltip">
                      <div className="rhp-title display-font">Гарячі клавіші плеєра</div>
                      <div className="rhp-row">
                        <kbd>Space</kbd>
                        <span>Play / Pause</span>
                      </div>
                      <div className="rhp-row">
                        <kbd>←</kbd> <kbd>→</kbd>
                        <span>Перемотка -3с / +3с</span>
                      </div>
                      <div className="rhp-row">
                        <kbd>↑</kbd> <kbd>↓</kbd>
                        <span>Попередній / Наступний раунд</span>
                      </div>
                      <div className="rhp-row">
                        <kbd>1</kbd>–<kbd>4</kbd>
                        <span>Швидкість 0.5x / 1x / 2x / 4x</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="scrubber-wrap">
                <div className="scrubber-track-zone">
                  {hoveredTimelineMarker && (
                    <div
                      className={`timeline-marker-tooltip tone-${hoveredTimelineMarker.kind}`}
                      style={
                        hoveredTimelineMarker.pct < 18
                          ? { left: '0px', transform: 'none' }
                          : hoveredTimelineMarker.pct > 82
                            ? { right: '0px', left: 'auto', transform: 'none' }
                            : {
                                left: `${hoveredTimelineMarker.pct}%`,
                                transform: 'translateX(-50%)',
                              }
                      }
                      role="tooltip"
                    >
                      <div className="tmt-main tabular">{hoveredTimelineMarker.label}</div>
                      <div className="tmt-sub">
                        <span>{hoveredTimelineMarker.sub}</span>
                        <span className="tmt-hint mono">Клік → -2.5с</span>
                      </div>
                    </div>
                  )}

                  <input
                    ref={scrubberInputRef}
                    type="range"
                    min={0}
                    max={timelineMax}
                    step={0.05}
                    defaultValue={0}
                    onChange={(e) => {
                      setIsPlaying(false);
                      setReplayTimeImmediate(Number(e.target.value));
                    }}
                    className="replay-scrubber"
                    aria-label="Час раунду"
                  />

                  <div className="scrubber-overlay-pins">
                    {scrubberGrenadePins.map((pin) => (
                      <span
                        key={pin.key}
                        className={pin.cls}
                        style={{ left: pin.left }}
                        aria-hidden="true"
                      />
                    ))}
                    {timelineMarkers.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className={`tl-marker tl-marker-${m.kind} ${
                          hoveredTimelineMarker?.id === m.id ? 'is-hovered' : ''
                        }`}
                        style={{ left: `${m.pct}%`, zIndex: m.z }}
                        onMouseEnter={() => setHoveredTimelineMarker(m)}
                        onMouseLeave={() => setHoveredTimelineMarker(null)}
                        onFocus={() => setHoveredTimelineMarker(m)}
                        onBlur={() => setHoveredTimelineMarker(null)}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleJumpToMarker(m.timeSeconds);
                        }}
                        aria-label={`${m.label} — перемотати за 2.5 секунди до події`}
                      >
                        {m.kind === 'death' ? (
                          <svg
                            viewBox="0 0 12 12"
                            width="11"
                            height="11"
                            aria-hidden="true"
                            className="tl-death-x"
                          >
                            <path
                              d="M2.2 2.2L9.8 9.8M9.8 2.2L2.2 9.8"
                              stroke="currentColor"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                            />
                          </svg>
                        ) : (
                          <span className="tl-shape" aria-hidden="true" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="scrubber-bottom-row">
                  <div className="scrubber-ticks mono tabular">
                    <span>0:00</span>
                    <span>{formatClock(timelineMax * 0.25)}</span>
                    <span>{formatClock(timelineMax * 0.5)}</span>
                    <span>{formatClock(timelineMax * 0.75)}</span>
                    <span>{formatClock(timelineMax)}</span>
                  </div>
                  <div className="scrubber-pin-legend">
                    <span className="spl-item">
                      <span className="spl-dot spl-kill" />
                      Фраг
                    </span>
                    <span className="spl-item">
                      <span className="spl-cross">✕</span>
                      Смерть
                    </span>
                    <span className="spl-item">
                      <span className="spl-diamond" />
                      C4
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Right Column: 3-Tab Replay Sidebar (Затар | Кілфід | Гранати R{n}), Controls & Legend */}
        <aside className="radar-sidebar">
          {viewMode === 'replay' && activeRoundReplay ? (
            <>
              <div className="sidebar-tabs" role="tablist" aria-label="Панель раунду">
                <button
                  type="button"
                  role="tab"
                  aria-selected={sidebarTab === 'loadout'}
                  className={`sidebar-tab-btn ${sidebarTab === 'loadout' ? 'active' : ''}`}
                  onClick={() => setSidebarTab('loadout')}
                >
                  <span>Затар</span>
                  <span className="sidebar-tab-cnt mono tabular">
                    {aliveCounts.ct}v{aliveCounts.t}
                  </span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={sidebarTab === 'killfeed'}
                  className={`sidebar-tab-btn ${sidebarTab === 'killfeed' ? 'active' : ''}`}
                  onClick={() => setSidebarTab('killfeed')}
                >
                  <span>Кілфід</span>
                  <span className="sidebar-tab-cnt mono tabular">
                    {activeRoundReplay.kills?.length || 0}
                  </span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={sidebarTab === 'grenades'}
                  className={`sidebar-tab-btn ${sidebarTab === 'grenades' ? 'active' : ''}`}
                  onClick={() => setSidebarTab('grenades')}
                >
                  <span>Гранати R{activeRoundReplay.roundNumber}</span>
                  <span className="sidebar-tab-cnt mono tabular">
                    {roundPerfData.sortedGrenades.length}
                  </span>
                </button>
              </div>

              {sidebarTab === 'loadout' &&
                (liveTeamLoadout.ct.length > 0 || liveTeamLoadout.t.length > 0) && (
                  <div className="radar-stats-card loadout-hud-panel">
                    <div className="loadout-hud-head">
                      <h4 className="radar-side-title loadout-hud-title">Затар команд</h4>
                      <span className="loadout-live-pill mono tabular">{clampedUiClock}</span>
                    </div>

                    {[
                      {
                        side: 'CT',
                        label: 'CT',
                        players: liveTeamLoadout.ct,
                        alive: liveTeamLoadout.ctAlive,
                        totalMoney: liveTeamLoadout.ctTotalMoney,
                      },
                      {
                        side: 'T',
                        label: 'T',
                        players: liveTeamLoadout.t,
                        alive: liveTeamLoadout.tAlive,
                        totalMoney: liveTeamLoadout.tTotalMoney,
                      },
                    ].map((group) => (
                      <div
                        key={group.side}
                        className={`lh-team-block side-${group.side.toLowerCase()}`}
                      >
                        <div className="lh-team-header">
                          <span className={`lh-team-label side-${group.side.toLowerCase()} mono`}>
                            {group.label} · {group.alive}/{group.players.length}
                          </span>
                          {liveTeamLoadout.hasMoneyData && (
                            <span className="lh-team-money mono tabular">
                              ${group.totalMoney.toLocaleString('en-US')}
                            </span>
                          )}
                        </div>

                        <div className="lh-player-list">
                          {group.players.map((pl) => {
                            const isTarget = pl.steamId === targetSteamId;
                            const hp = pl.isAlive ? Math.max(0, Math.min(100, pl.health || 0)) : 0;
                            const hpCls = !pl.isAlive
                              ? 'is-dead'
                              : hp > 50
                                ? 'hp-high'
                                : hp > 25
                                  ? 'hp-mid'
                                  : 'hp-low';
                            const activeCat =
                              pl.activeItemCategory || inferItemCategory(pl.activeWeapon);
                            const activeName = (pl.activeWeapon || '').toLowerCase();
                            const primaryNorm = (pl.primaryWeapon || '').toLowerCase();
                            const secondaryNorm = (pl.secondaryWeapon || '').toLowerCase();
                            const primaryHeld =
                              activeCat === 'primary' &&
                              (!activeName || activeName === primaryNorm);
                            const secondaryHeld =
                              activeCat === 'secondary' &&
                              (!activeName || activeName === secondaryNorm);
                            const showTaserTag = pl.isAlive && activeCat === 'taser';
                            const g = pl.grenades || {};

                            const nadeSlots = [];
                            for (let i = 0; i < Math.min(g.smoke || 0, 2); i++) {
                              nadeSlots.push({
                                key: `s-${i}`,
                                code: 'S',
                                cls: 'nade-s',
                                title: 'Smoke',
                                held:
                                  i === 0 &&
                                  activeCat === 'grenade' &&
                                  activeName.includes('smoke'),
                              });
                            }
                            for (let i = 0; i < Math.min(g.flash || 0, 2); i++) {
                              nadeSlots.push({
                                key: `f-${i}`,
                                code: 'F',
                                cls: 'nade-f',
                                title: 'Flashbang',
                                held:
                                  i === 0 &&
                                  activeCat === 'grenade' &&
                                  activeName.includes('flash'),
                              });
                            }
                            for (let i = 0; i < Math.min(g.he || 0, 2); i++) {
                              nadeSlots.push({
                                key: `h-${i}`,
                                code: 'H',
                                cls: 'nade-h',
                                title: 'HE Grenade',
                                held:
                                  i === 0 &&
                                  activeCat === 'grenade' &&
                                  (activeName === 'he' || activeName.includes('he ')),
                              });
                            }
                            for (let i = 0; i < Math.min(g.molotov || 0, 2); i++) {
                              nadeSlots.push({
                                key: `m-${i}`,
                                code: 'M',
                                cls: 'nade-m',
                                title: group.side === 'CT' ? 'Incendiary' : 'Molotov',
                                held:
                                  i === 0 &&
                                  activeCat === 'grenade' &&
                                  (activeName.includes('molotov') ||
                                    activeName.includes('incendiary')),
                              });
                            }
                            const decoyCount = Math.min(g.decoy || 0, 2);
                            if (decoyCount > 0) {
                              for (let i = 0; i < decoyCount; i++) {
                                nadeSlots.push({
                                  key: `d-${i}`,
                                  code: 'D',
                                  cls: 'nade-d',
                                  title: 'Decoy',
                                  held:
                                    i === 0 &&
                                    activeCat === 'grenade' &&
                                    activeName.includes('decoy'),
                                });
                              }
                            } else if (activeCat === 'grenade' && activeName.includes('decoy')) {
                              nadeSlots.push({
                                key: 'd-0',
                                code: 'D',
                                cls: 'nade-d',
                                title: 'Decoy',
                                held: true,
                              });
                            }

                            const showKnifeTag =
                              pl.isAlive &&
                              !showTaserTag &&
                              (activeCat === 'knife' ||
                                (!pl.primaryWeapon && !pl.secondaryWeapon));
                            // In compact 288px Split View sidebar keep weapons strictly on 1 line
                            const hideNonHeldSecondary =
                              isSplitView &&
                              Boolean(pl.primaryWeapon) &&
                              !secondaryHeld &&
                              (showKnifeTag || showTaserTag || nadeSlots.length >= 3);

                            return (
                              <div
                                key={pl.steamId}
                                className={[
                                  'lh-row',
                                  pl.isAlive ? 'is-alive' : 'is-dead',
                                  isTarget ? 'is-target' : '',
                                  `side-${group.side.toLowerCase()}`,
                                ]
                                  .filter(Boolean)
                                  .join(' ')}
                              >
                                {pl.isAlive && (
                                  <span
                                    className={`lh-hp-bar ${hpCls}`}
                                    style={{ width: `${hp}%` }}
                                    aria-hidden="true"
                                  />
                                )}

                                <div className="lh-row-top">
                                  <span className={`lh-hp mono tabular ${hpCls}`}>
                                    {pl.isAlive ? hp : '✕'}
                                  </span>

                                  <span
                                    className={`lh-name ${isTarget ? 'is-target' : ''}`}
                                    title={pl.name}
                                  >
                                    {pl.name}
                                  </span>

                                  <div className="lh-meta-right mono tabular">
                                    {pl.isAlive && pl.armor > 0 && (
                                      <span
                                        className={`lh-armor ${pl.hasHelmet ? 'has-helmet' : ''}`}
                                        title={
                                          pl.hasHelmet
                                            ? `Броня ${pl.armor} + шолом`
                                            : `Броня ${pl.armor}`
                                        }
                                      >
                                        {pl.hasHelmet ? 'A+' : 'A'}
                                      </span>
                                    )}
                                    {pl.isAlive && pl.hasDefuseKit && (
                                      <span className="lh-kit" title="Defuse Kit">
                                        KIT
                                      </span>
                                    )}
                                    {pl.isAlive && pl.hasC4 && !liveBombHud && (
                                      <span
                                        className={`lh-c4 ${activeCat === 'c4' ? 'is-held' : ''}`}
                                        title={activeCat === 'c4' ? 'C4 у руках' : 'Несе C4'}
                                      >
                                        C4
                                      </span>
                                    )}
                                    {pl.money != null && (
                                      <span className="lh-money">
                                        ${pl.money.toLocaleString('en-US')}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {pl.isAlive && (
                                  <div className="lh-row-bot">
                                    <div className="lh-weapons">
                                      {pl.primaryWeapon && (
                                        <span
                                          className={`lh-item ${primaryHeld ? 'is-held' : ''}`}
                                        >
                                          {pl.primaryWeapon}
                                        </span>
                                      )}
                                      {pl.secondaryWeapon && !hideNonHeldSecondary && (
                                        <span
                                          className={`lh-item lh-sec ${secondaryHeld ? 'is-held' : ''}`}
                                        >
                                          {pl.secondaryWeapon}
                                        </span>
                                      )}
                                      {showTaserTag && (
                                        <span className="lh-item lh-taser is-held" title="Zeus x27">
                                          Zeus
                                        </span>
                                      )}
                                      {showKnifeTag && (
                                        <span
                                          className={`lh-item lh-knife ${activeCat === 'knife' ? 'is-held' : ''}`}
                                        >
                                          Ніж
                                        </span>
                                      )}
                                    </div>

                                    {nadeSlots.length > 0 && (
                                      <div className="lh-nades mono">
                                        {nadeSlots.map((n) => (
                                          <span
                                            key={n.key}
                                            className={`lh-nade ${n.cls} ${n.held ? 'is-held' : ''}`}
                                            title={n.held ? `${n.title} (у руках)` : n.title}
                                          >
                                            {n.code}
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

              {sidebarTab === 'killfeed' && (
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
                        const delta = uiTime - k.timeSeconds;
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
                              setReplayTimeImmediate(Math.max(0, k.timeSeconds - 2.5));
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
              )}

              {sidebarTab === 'grenades' && (
                <div className="radar-stats-card sidebar-nade-panel">
                  <div className="sidebar-nade-head">
                    <h4 className="radar-side-title killfeed-title">
                      Гранати R{activeRoundReplay.roundNumber}
                    </h4>
                    <div className="sidebar-nade-scope" role="group" aria-label="Фільтр гранат раунду">
                      <button
                        type="button"
                        className={`sidebar-scope-btn ${sidebarGrenadeScope === 'all' ? 'active' : ''}`}
                        onClick={() => setSidebarGrenadeScope('all')}
                      >
                        Усі <span className="mono">{roundPerfData.sortedGrenades.length}</span>
                      </button>
                      <button
                        type="button"
                        className={`sidebar-scope-btn ${sidebarGrenadeScope === 'mine' ? 'active' : ''}`}
                        onClick={() => setSidebarGrenadeScope('mine')}
                      >
                        Мої <span className="mono">{sidebarMineGrenadeCount}</span>
                      </button>
                    </div>
                  </div>

                  {sidebarGrenades.length === 0 ? (
                    <p className="radar-fallback-note">
                      {sidebarGrenadeScope === 'mine'
                        ? 'Ви не кидали гранат у цьому раунді.'
                        : 'У цьому раунді кидків гранат не зафіксовано.'}
                    </p>
                  ) : (
                    <div className="sidebar-nade-list">
                      {sidebarGrenades.map((g, idx) => {
                        const meta = roundPerfData.grenadeMeta.get(g);
                        const throwT = meta ? meta.throwT : getGrenadeTimings(g).throwT;
                        const det = meta ? meta.det : getGrenadeTimings(g).det;
                        const endT = meta ? meta.endT : getGrenadeTimings(g).endT;
                        const nMeta = SIDEBAR_GRENADE_META[g.type] || {
                          label: g.type || 'Nade',
                          icon: '•',
                          cls: 'nade-smoke',
                        };
                        const isActive = Boolean(
                          effectiveHighlightedGrenadeId && g.id === effectiveHighlightedGrenadeId
                        );
                        const flashedCount = g.flashedEnemies?.length || 0;
                        const totalBlind = (g.flashedEnemies || []).reduce(
                          (acc, f) => acc + (f.duration || 0),
                          0
                        );
                        const bounceCount = g.bounces?.length || 0;
                        const sideCls =
                          g.throwerTeam === 'CT'
                            ? 'side-text-ct'
                            : g.throwerTeam === 'T'
                              ? 'side-text-t'
                              : '';

                        return (
                          <button
                            key={g.id || `sn-${idx}`}
                            type="button"
                            className={`sidebar-nade-row ${isActive ? 'is-active' : ''} ${
                              g.isTargetPlayer ? 'is-mine' : ''
                            }`}
                            onMouseEnter={() => handleHoverSidebarGrenade(g.id)}
                            onMouseLeave={() => handleHoverSidebarGrenade(null)}
                            onFocus={() => handleHoverSidebarGrenade(g.id)}
                            onBlur={() => handleHoverSidebarGrenade(null)}
                            onClick={() => handleJumpToSidebarGrenade(g)}
                            title="Наведіть для підсвітки траєкторії · Клік перемотує за 1.5с до кидка"
                          >
                            <div className="sn-row-top">
                              <span className={`grenade-badge ${nMeta.cls}`}>
                                {nMeta.label}
                              </span>
                              <span className={`sn-thrower ${sideCls}`}>
                                {g.throwerName}
                                {g.isTargetPlayer ? ' ★' : ''}
                              </span>
                              <span className="sn-time mono tabular">
                                {formatClock(throwT)}→{formatClock(det)}
                              </span>
                            </div>
                            <div className="sn-row-meta mono tabular">
                              {g.type === 'Flash' && (
                                <span className={flashedCount > 0 ? 'sn-hit' : 'muted'}>
                                  {flashedCount > 0
                                    ? `✦ ${flashedCount} осліп. (${totalBlind.toFixed(1)}с)`
                                    : '0 осліплених'}
                                </span>
                              )}
                              {(g.type === 'HE' || g.type === 'Molotov') && (
                                <span className={g.damage > 0 ? 'sn-dmg' : 'muted'}>
                                  {g.damage > 0 ? `-${g.damage} HP` : '0 урону'}
                                </span>
                              )}
                              {g.type === 'Smoke' && (
                                <span className="muted">
                                  Дим {Math.max(1, endT - det).toFixed(0)}с
                                </span>
                              )}
                              {g.type === 'Decoy' && <span className="muted">Decoy</span>}
                              {bounceCount > 0 && (
                                <span className="sn-bounce">↺ {bounceCount}</span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <p className="killfeed-hint">
                    Наведення підсвічує траєкторію на радарі · клік перемотує за 1.5с до кидка.
                  </p>
                </div>
              )}

              <div className="radar-stats-card radar-sidebar-controls">
                <h4 className="radar-side-title">Траєкторії та трасери</h4>
                <label className="traj-toggle">
                  <input
                    type="checkbox"
                    checked={showBulletTracers}
                    onChange={(e) => setShowBulletTracers(e.target.checked)}
                  />
                  <span>Трасери куль</span>
                </label>
                <label className="traj-toggle">
                  <input
                    type="checkbox"
                    checked={showAllStaticTrajectories}
                    onChange={(e) => setShowAllStaticTrajectories(e.target.checked)}
                  />
                  <span>Усі траєкторії раунду статично</span>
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
          ) : viewMode === 'heatmap' ? (
            <div className="radar-stats-card heatmap-sidebar-card">
              <h4 className="radar-side-title">Аналіз теплової карти</h4>
              <div className="radar-stat-row">
                <span>Точок на карті</span>
                <strong className="mono">{projectedHeatmapPoints.length}</strong>
              </div>
              <div className="radar-stat-row">
                <span>Усього смертей / фрагів</span>
                <strong className="mono">
                  <span className="text-danger">{heatmapCounts.deaths}</span> /{' '}
                  <span className="text-good">{heatmapCounts.kills}</span>
                </strong>
              </div>
              <div className="radar-stat-row">
                <span>За CT / За T</span>
                <strong className="mono">
                  <span className="ct-txt">{heatmapCounts.ct}</span> /{' '}
                  <span className="t-txt">{heatmapCounts.t}</span>
                </strong>
              </div>

              <div className="hotspot-section">
                <h5 className="hotspot-heading">Найгарячіші зони</h5>
                {topHeatmapClusters.length === 0 ? (
                  <p className="radar-fallback-note">
                    За обраним фільтром подій немає.
                  </p>
                ) : (
                  <div className="hotspot-list">
                    {topHeatmapClusters.map((c, idx) => {
                      const isActive = sidebarHoveredCluster?.id === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          className={`hotspot-item ${isActive ? 'active' : ''}`}
                          onMouseEnter={() => setSidebarHoveredCluster(c)}
                          onMouseLeave={() => setSidebarHoveredCluster(null)}
                          onFocus={() => setSidebarHoveredCluster(c)}
                          onBlur={() => setSidebarHoveredCluster(null)}
                          onClick={() => {
                            if (c.rounds?.length > 0 && hasReplayData) {
                              onSelectRound?.(c.rounds[0]);
                              setViewMode('replay');
                            }
                          }}
                          title={
                            c.rounds?.length > 0 && hasReplayData
                              ? `Відкрити R${c.rounds[0]} у 2D-реплеї`
                              : undefined
                          }
                        >
                          <div className="hotspot-top">
                            <span className="hotspot-rank mono">#{idx + 1}</span>
                            {multiLevelCfg && c.floor && (
                              <span
                                className={`hotspot-floor-tag mono floor-${c.floor}`}
                              >
                                {c.floor === 'upper' ? 'ВЕРХ' : 'НИЗ'}
                              </span>
                            )}
                            <strong className="hotspot-count">
                              {c.deaths > 0 && c.kills === 0
                                ? `Помер ${c.deaths} ${pluralUk(c.deaths, 'раз', 'рази', 'разів')}`
                                : c.kills > 0 && c.deaths === 0
                                  ? `${c.kills} ${pluralUk(c.kills, 'фраг', 'фраги', 'фрагів')}`
                                  : `${c.total} ${pluralUk(c.total, 'подія', 'події', 'подій')} (${c.kills}K / ${c.deaths}D)`}
                            </strong>
                          </div>
                          <span className="hotspot-rounds mono">
                            Раунди: {c.rounds.map((r) => `R${r}`).join(', ')}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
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

          {/* Compact Legend Card docked in right sidebar */}
          <div className="compact-legend-strip radar-sidebar-legend">
            {viewMode === 'replay' ? (
              <>
                <span className="cl-item"><span className="cl-dot ct-dot" />CT</span>
                <span className="cl-item"><span className="cl-dot t-dot" />T</span>
                <span className="cl-item"><span className="cl-dot target-dot" />Ви</span>
                {lowerLevelZThreshold !== null && !isSplitView && (
                  <span className="cl-item"><span className="mono">▼</span>Нижній рівень</span>
                )}
                {isSplitView && (
                  <span className="cl-item"><span className="mono">↕</span>Між поверхами</span>
                )}
                <span className="cl-item"><span className="cl-c4-carry" />C4</span>
                <span className="cl-item"><span className="cl-c4-defuse" />Дефʼюз</span>
                <span className="cl-item"><span className="cl-line line-smoke" />Smoke</span>
                <span className="cl-item"><span className="cl-line line-flash" />Flash</span>
                <span className="cl-item"><span className="cl-line line-molotov" />Molotov</span>
                <span className="cl-item"><span className="cl-line line-he" />HE</span>
                <span className="cl-item"><span className="cl-line line-tracer" />Трасер</span>
                <span className="cl-item"><span className="cl-bounce" />Відскік</span>
              </>
            ) : viewMode === 'heatmap' ? (
              <>
                <span className="cl-item">Низька щільність</span>
                <span className="heatmap-scale-bar" aria-hidden="true" />
                <span className="cl-item">Гаряча зона</span>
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
        </aside>
      </div>
    </section>
  );
}
