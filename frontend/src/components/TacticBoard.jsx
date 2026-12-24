import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MAP_RADAR_CONFIG, MULTI_LEVEL_MAPS } from './RadarMap.jsx';
import { evaluateTactic } from '../utils/tacticEvaluator.js';

const CANVAS_SIZE = 1024;
const SNAP_RADIUS_PX = 26;
const STRATS_STORAGE_KEY = 'cs2demopulse_saved_strats_v1';
const MAX_SAVED_STRATS = 150;
const TACTIC_JSON_FORMAT = 'cs2demopulse-tactics';
const TACTIC_JSON_VERSION = 1;
const MAX_IMPORT_FILE_BYTES = 2 * 1024 * 1024;
const VALID_NADE_TYPES = new Set(['smoke', 'flash', 'molotov', 'he']);

const MAPS = Object.entries(MAP_RADAR_CONFIG).map(([key, cfg]) => ({
  key,
  label: cfg.label,
  scale: cfg.scale,
}));

const ROLE_PRESETS = ['Entry', 'Support', 'Lurk', 'AWP', 'IGL', 'Anchor'];

const TOOLS = [
  {
    key: 'move',
    label: 'Переміщення',
    icon: '✥',
    hint: 'Схопіть і перетягніть будь-якого гравця, точку маршруту або точку кидка/приземлення гранати — оцінка оновиться миттєво',
  },
  { key: 'player', label: 'Гравець (1–5)', icon: '●', hint: 'Клік на карті — поставити гравця' },
  {
    key: 'arrow',
    label: 'Стрілка руху',
    icon: '➜',
    hint: 'Тягніть від гравця або кінчика існуючої стрілки, щоб створити чи продовжити ламаний маршрут',
  },
  { key: 'pen', label: 'Олівець', icon: '✎', hint: 'Вільне малювання маршрутів і зон' },
  { key: 'smoke', label: 'Smoke', icon: '☁', hint: 'Затисніть точку кидка і тягніть до приземлення' },
  { key: 'flash', label: 'Flash', icon: '✦', hint: 'Затисніть точку кидка і тягніть до спалаху' },
  { key: 'molotov', label: 'Molotov', icon: '🔥', hint: 'Затисніть точку кидка і тягніть до зони вогню' },
  { key: 'he', label: 'HE', icon: '✹', hint: 'Затисніть точку кидка і тягніть до вибуху' },
];

const NADE_STYLES = {
  smoke: { stroke: '#E2E8F0', label: 'SMOKE', worldRadius: 144 },
  flash: { stroke: '#FDE047', label: 'FLASH', worldRadius: 72 },
  molotov: { stroke: '#FB923C', label: 'MOLOTOV', worldRadius: 128 },
  he: { stroke: '#FF2A44', label: 'HE', worldRadius: 112 },
};

function getSideColor(side) {
  return side === 'CT' ? '#38BDF8' : '#F59E0B';
}

function cloneElementsSnapshot(list) {
  return list.map((el) =>
    Array.isArray(el.points)
      ? { ...el, points: el.points.map((p) => ({ ...p })) }
      : { ...el }
  );
}

function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-4) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function normalizeElement(el) {
  if (!el || typeof el !== 'object') return el;
  const floor = el.floor === 'lower' ? 'lower' : 'upper';
  if (el.kind === 'arrow' || el.type === 'arrow') {
    let points = Array.isArray(el.points) && el.points.length >= 2 ? el.points : null;
    if (!points) {
      const sx = el.startX ?? el.x1;
      const sy = el.startY ?? el.y1;
      const ex = el.endX ?? el.x2;
      const ey = el.endY ?? el.y2;
      if (sx != null && sy != null && ex != null && ey != null) {
        points = [
          { x: sx, y: sy },
          { x: ex, y: ey },
        ];
      }
    }
    if (!points) return { ...el, floor };
    const normalizedSide = el.side || 'T';
    return {
      id: el.id || `arr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'arrow',
      type: 'arrow',
      floor,
      side: normalizedSide,
      playerId: el.playerId ?? null,
      playerNumber: el.playerNumber ?? null,
      color: el.color || getSideColor(normalizedSide),
      points: points.map((p) => ({ x: p.x, y: p.y })),
    };
  }
  return { ...el, floor };
}

function drawPolylineArrow(ctx, points, color, options = {}) {
  const { isPreview = false, previewLastSegment = false, playerNumber = null, hasLinkedPlayer = false } = options;
  if (!Array.isArray(points) || points.length < 2) return;

  const lastIdx = points.length - 1;
  const prevPt = points[lastIdx - 1];
  const endPt = points[lastIdx];
  const lastDx = endPt.x - prevPt.x;
  const lastDy = endPt.y - prevPt.y;
  const lastLen = Math.hypot(lastDx, lastDy);
  if (points.length === 2 && lastLen < 6) return;

  const lastAngle = Math.atan2(lastDy, lastDx);
  const headLen = Math.min(24, Math.max(15, lastLen * 0.22));
  const shortenedEnd =
    lastLen > headLen * 0.6
      ? {
          x: endPt.x - Math.cos(lastAngle) * (headLen * 0.52),
          y: endPt.y - Math.sin(lastAngle) * (headLen * 0.52),
        }
      : prevPt;

  const committedLastIdx = previewLastSegment ? lastIdx - 1 : lastIdx;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Committed polyline body (dark casing + crisp colored line)
  if (!isPreview && committedLastIdx >= 1) {
    const drawPath = () => {
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i <= committedLastIdx; i++) {
        const pt = i === lastIdx && !previewLastSegment ? shortenedEnd : points[i];
        ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    };

    ctx.globalAlpha = 0.72;
    ctx.strokeStyle = '#08080A';
    ctx.lineWidth = 7;
    drawPath();

    ctx.globalAlpha = 0.96;
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    drawPath();
  }

  // 2. Preview dashed segment (either whole new draft arrow or newly dragged extension segment)
  if (isPreview || previewLastSegment) {
    const segStart = isPreview ? points[0] : prevPt;
    if (lastLen >= 6) {
      ctx.save();
      ctx.globalAlpha = 0.78;
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.setLineDash([9, 6]);
      ctx.beginPath();
      ctx.moveTo(segStart.x, segStart.y);
      ctx.lineTo(shortenedEnd.x, shortenedEnd.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  // 3. Directional chevrons on long intermediate segments
  const segCount = points.length - 1;
  for (let i = 0; i < segCount - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const segLen = Math.hypot(b.x - a.x, b.y - a.y);
    if (segLen < 85) continue;
    const midX = (a.x + b.x) / 2;
    const midY = (a.y + b.y) / 2;
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    const chev = 8.5;

    ctx.save();
    ctx.strokeStyle = '#08080A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(midX - chev * Math.cos(ang - 0.62), midY - chev * Math.sin(ang - 0.62));
    ctx.lineTo(midX + 2 * Math.cos(ang), midY + 2 * Math.sin(ang));
    ctx.lineTo(midX - chev * Math.cos(ang + 0.62), midY - chev * Math.sin(ang + 0.62));
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
  }

  // 4. Waypoint dots on intermediate corners (points[1] .. points[n-2])
  for (let i = 1; i < lastIdx; i++) {
    const wp = points[i];
    ctx.save();
    ctx.beginPath();
    ctx.arc(wp.x, wp.y, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = '#08080A';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.restore();
  }

  // 5. Small origin dot when bound to a player that is no longer present or free route start
  if (!hasLinkedPlayer && !isPreview) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(points[0].x, points[0].y, playerNumber != null ? 8.5 : 4.5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#08080A';
    ctx.stroke();
    if (playerNumber != null) {
      ctx.fillStyle = '#08080A';
      ctx.font = '800 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(playerNumber), points[0].x, points[0].y + 0.5);
    }
    ctx.restore();
  }

  // 6. Crisp arrowhead at final point
  if (lastLen >= 6) {
    ctx.save();
    ctx.globalAlpha = isPreview || previewLastSegment ? 0.82 : 0.98;
    ctx.fillStyle = color;
    ctx.strokeStyle = '#08080A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(endPt.x, endPt.y);
    ctx.lineTo(
      endPt.x - headLen * Math.cos(lastAngle - Math.PI / 6),
      endPt.y - headLen * Math.sin(lastAngle - Math.PI / 6)
    );
    ctx.lineTo(
      endPt.x - headLen * Math.cos(lastAngle + Math.PI / 6),
      endPt.y - headLen * Math.sin(lastAngle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawSnapIndicator(ctx, snapTarget) {
  if (!snapTarget) return;
  const { x, y, kind, color, playerNumber } = snapTarget;
  const ringR = kind === 'player' ? 24 : 15;
  const label =
    kind === 'arrow-end'
      ? 'Продовжити маршрут'
      : `Прив'язати до #${playerNumber}`;

  ctx.save();
  // Soft glowing halo
  ctx.beginPath();
  ctx.arc(x, y, ringR + 5, 0, Math.PI * 2);
  ctx.fillStyle = kind === 'arrow-end' ? 'rgba(255, 42, 68, 0.22)' : 'rgba(255, 255, 255, 0.16)';
  ctx.fill();

  // Crisp snap ring
  ctx.beginPath();
  ctx.arc(x, y, ringR, 0, Math.PI * 2);
  ctx.strokeStyle = kind === 'arrow-end' ? '#FFFFFF' : color;
  ctx.lineWidth = 3;
  if (kind === 'player') ctx.setLineDash([6, 4]);
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.shadowBlur = 0;

  // Inner dot for arrow endpoint snap
  if (kind === 'arrow-end') {
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#FF2A44';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
  }

  // Compact tooltip pill
  ctx.font = '700 13px "Inter", sans-serif';
  const padX = 10;
  const pillW = Math.ceil(ctx.measureText(label).width) + padX * 2;
  const pillH = 24;
  const pillX = Math.max(8, Math.min(CANVAS_SIZE - pillW - 8, x - pillW / 2));
  const pillY = y - ringR - 32 > 8 ? y - ringR - 32 : y + ringR + 10;

  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 6);
  ctx.fillStyle = 'rgba(8, 8, 12, 0.92)';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = kind === 'arrow-end' ? '#FF2A44' : color;
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
  ctx.restore();
}

function drawGrenadeElement(ctx, el, mapScale, isPreview = false) {
  const style = NADE_STYLES[el.nadeType] || NADE_STYLES.smoke;
  const { x1, y1, x2, y2, nadeType } = el;

  ctx.save();
  ctx.globalAlpha = isPreview ? 0.75 : 1;

  // Dashed throw trajectory
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = style.stroke;
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Throw origin dot
  ctx.beginPath();
  ctx.arc(x1, y1, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = style.stroke;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#08080A';
  ctx.stroke();

  // Final grenade effect
  const radius = Math.max(20, style.worldRadius / Math.max(mapScale, 2));

  if (nadeType === 'smoke') {
    const grad = ctx.createRadialGradient(x2, y2, radius * 0.15, x2, y2, radius);
    grad.addColorStop(0, 'rgba(226, 232, 240, 0.76)');
    grad.addColorStop(0.75, 'rgba(148, 163, 184, 0.58)');
    grad.addColorStop(1, 'rgba(148, 163, 184, 0)');
    ctx.beginPath();
    ctx.arc(x2, y2, radius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.8)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  } else if (nadeType === 'molotov') {
    const grad = ctx.createRadialGradient(x2, y2, radius * 0.1, x2, y2, radius);
    grad.addColorStop(0, 'rgba(253, 224, 71, 0.8)');
    grad.addColorStop(0.5, 'rgba(249, 115, 22, 0.65)');
    grad.addColorStop(0.9, 'rgba(220, 38, 38, 0.45)');
    grad.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.beginPath();
    ctx.arc(x2, y2, radius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#FB923C';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (nadeType === 'flash') {
    const flashR = 24;
    const grad = ctx.createRadialGradient(x2, y2, 2, x2, y2, flashR);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.55, 'rgba(253, 224, 71, 0.7)');
    grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.beginPath();
    ctx.arc(x2, y2, flashR, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(x2 + Math.cos(a) * 5, y2 + Math.sin(a) * 5);
      ctx.lineTo(x2 + Math.cos(a) * 20, y2 + Math.sin(a) * 20);
      ctx.stroke();
    }
  } else if (nadeType === 'he') {
    const grad = ctx.createRadialGradient(x2, y2, 4, x2, y2, radius);
    grad.addColorStop(0, 'rgba(255, 42, 68, 0.65)');
    grad.addColorStop(0.7, 'rgba(255, 42, 68, 0.25)');
    grad.addColorStop(1, 'rgba(255, 42, 68, 0)');
    ctx.beginPath();
    ctx.arc(x2, y2, radius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#FF2A44';
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }

  ctx.restore();
}

function drawPlayerMarker(ctx, el) {
  const isCT = el.side === 'CT';
  const fill = isCT ? '#38BDF8' : '#F59E0B';

  ctx.save();
  ctx.beginPath();
  ctx.arc(el.x, el.y, 17, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#08080A';
  ctx.stroke();

  ctx.fillStyle = '#08080A';
  ctx.font = '800 17px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(el.number), el.x, el.y + 1);

  if (el.role) {
    ctx.font = '700 13px "Inter", sans-serif';
    ctx.textBaseline = 'top';
    const textW = ctx.measureText(el.role).width + 12;
    ctx.fillStyle = 'rgba(8, 8, 10, 0.88)';
    ctx.fillRect(el.x - textW / 2, el.y + 21, textW, 20);
    ctx.strokeStyle = fill;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(el.x - textW / 2, el.y + 21, textW, 20);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(el.role, el.x, el.y + 24);
  }
  ctx.restore();
}

function drawNuanceHighlight(ctx, nuance, pulse) {
  if (!nuance) return;
  const palette =
    nuance.type === 'sniper'
      ? { solid: '#FF2A44', rgb: '255, 42, 68', bg: 'rgba(255, 42, 68, 0.22)' }
      : nuance.type === 'rat'
        ? { solid: '#FB923C', rgb: '251, 146, 60', bg: 'rgba(251, 146, 60, 0.22)' }
        : { solid: '#38BDF8', rgb: '56, 189, 248', bg: 'rgba(56, 189, 248, 0.22)' };

  const { x, y } = nuance;
  ctx.save();

  // For sniper lines, also highlight the exposed sightline corridor
  if (nuance.type === 'sniper' && nuance.zoneX != null && nuance.zoneY != null) {
    const zoneR = Math.min(115, (nuance.radius || 95) * 0.72);
    ctx.beginPath();
    ctx.arc(nuance.zoneX, nuance.zoneY, zoneR, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${palette.rgb}, ${(0.08 + pulse * 0.08).toFixed(2)})`;
    ctx.fill();
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = `rgba(${palette.rgb}, ${(0.5 + pulse * 0.35).toFixed(2)})`;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(nuance.zoneX, nuance.zoneY);
    ctx.strokeStyle = `rgba(${palette.rgb}, ${(0.65 + pulse * 0.3).toFixed(2)})`;
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (nuance.radius) {
    // Highlight danger/smoke radius softly
    ctx.beginPath();
    ctx.arc(x, y, Math.min(82, nuance.radius * 0.85), 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${palette.rgb}, ${(0.08 + pulse * 0.08).toFixed(2)})`;
    ctx.fill();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = `rgba(${palette.rgb}, ${(0.45 + pulse * 0.35).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Outer expanding pulse ring
  const outerR = 22 + pulse * 26;
  ctx.beginPath();
  ctx.arc(x, y, outerR, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(${palette.rgb}, ${(0.92 - pulse * 0.72).toFixed(2)})`;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Inner warm halo
  ctx.beginPath();
  ctx.arc(x, y, 22 + pulse * 6, 0, Math.PI * 2);
  ctx.fillStyle = palette.bg;
  ctx.fill();

  // Solid "!" marker circle
  ctx.beginPath();
  ctx.arc(x, y, 17, 0, Math.PI * 2);
  ctx.fillStyle = palette.solid;
  ctx.shadowColor = `rgba(${palette.rgb}, 0.9)`;
  ctx.shadowBlur = 16;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  // Bold "!" glyph
  ctx.fillStyle = '#08080A';
  ctx.font = '900 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', x, y + 1);

  // High-contrast Callout Pill above (or below if near top edge)
  const labelText = nuance.callout || 'Зона ризику';
  ctx.font = '800 15px "Inter", sans-serif';
  const padX = 12;
  const pillW = Math.ceil(ctx.measureText(labelText).width) + padX * 2;
  const pillH = 28;
  const pillX = Math.max(10, Math.min(CANVAS_SIZE - pillW - 10, x - pillW / 2));
  const pillY = y - 54 > 10 ? y - 54 : y + 26;

  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 8);
  ctx.fillStyle = 'rgba(8, 8, 12, 0.94)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.solid;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelText, pillX + pillW / 2, pillY + pillH / 2 + 0.5);

  ctx.restore();
}

function drawMoveHandles(ctx, elements, activeTarget) {
  ctx.save();
  const activePlayerIds = new Set(
    elements.filter((item) => item.kind === 'player').map((item) => item.id)
  );

  // Subtle grab rings on arrow points & grenade throw/landing points so draggable anchors are unmistakable
  for (const el of elements) {
    if (el.kind === 'arrow' || el.type === 'arrow') {
      const pts = el.points || [];
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const isHot =
          activeTarget?.kind === 'arrow-point' &&
          activeTarget.elementId === el.id &&
          activeTarget.pointIndex === i;
        // Skip the start handle when bound to a player so it never obscures player number 1–5
        if (i === 0 && el.playerId && (activePlayerIds.has(el.playerId) || !isHot)) {
          continue;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, isHot ? 10 : 6.5, 0, Math.PI * 2);
        ctx.fillStyle = isHot ? 'rgba(255, 42, 68, 0.9)' : 'rgba(248, 250, 252, 0.85)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#08090D';
        ctx.stroke();
      }
    } else if (el.kind === 'grenade') {
      const anchors = [
        { end: 'start', x: el.x1, y: el.y1 },
        { end: 'end', x: el.x2, y: el.y2 },
      ];
      for (const a of anchors) {
        const isHot =
          activeTarget?.kind === 'grenade-point' &&
          activeTarget.elementId === el.id &&
          activeTarget.end === a.end;
        ctx.beginPath();
        ctx.arc(a.x, a.y, isHot ? 10.5 : 7, 0, Math.PI * 2);
        ctx.fillStyle = isHot ? 'rgba(255, 42, 68, 0.92)' : 'rgba(56, 189, 248, 0.88)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#08090D';
        ctx.stroke();
      }
    }
  }

  // Highlight active hovered / dragged target with glowing halo & compact label
  if (activeTarget) {
    const { x, y, kind, label } = activeTarget;
    const ringR = kind === 'player' ? 23 : 14;
    ctx.beginPath();
    ctx.arc(x, y, ringR, 0, Math.PI * 2);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([5, 4]);
    ctx.shadowColor = 'rgba(255, 42, 68, 0.85)';
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;

    if (label) {
      ctx.font = '700 12.5px "Inter", sans-serif';
      const padX = 9;
      const pillW = Math.ceil(ctx.measureText(label).width) + padX * 2;
      const pillH = 22;
      const pillX = Math.max(8, Math.min(CANVAS_SIZE - pillW - 8, x - pillW / 2));
      const pillY = y - ringR - 28 > 8 ? y - ringR - 28 : y + ringR + 8;

      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 6);
      ctx.fillStyle = 'rgba(8, 9, 13, 0.92)';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#FF2A44';
      ctx.stroke();

      ctx.fillStyle = '#F8FAFC';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
    }
  }

  ctx.restore();
}

function renderBoardCanvas(
  ctx,
  {
    logicalScale,
    radarImg,
    visibleElements,
    draftElement = null,
    mapScale,
    activeTool,
    hoverMoveTarget = null,
    snapTarget = null,
    hoveredNuance = null,
    multiLevelCfg = null,
    currentFloor = 'upper',
    timestamp = 0,
    includeUiOverlays = true,
  }
) {
  ctx.setTransform(logicalScale, 0, 0, logicalScale, 0, 0);
  ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  if (radarImg) {
    ctx.drawImage(radarImg, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
    ctx.fillStyle = 'rgba(8, 9, 13, 0.2)';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  } else {
    ctx.fillStyle = '#09090C';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  }

  const activePlayerIds = new Set(
    visibleElements.filter((el) => el.kind === 'player').map((el) => el.id)
  );

  const effectiveDraft = includeUiOverlays ? draftElement : null;
  const renderList =
    effectiveDraft && effectiveDraft.kind !== 'arrow-extend'
      ? [...visibleElements, { ...effectiveDraft, _preview: true }]
      : visibleElements;

  // 1. Freehand strokes
  for (const el of renderList) {
    if (el.kind !== 'pen' || !el.points?.length) continue;
    ctx.save();
    ctx.strokeStyle = el.color || '#FF2A44';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(el.points[0].x, el.points[0].y);
    for (let i = 1; i < el.points.length; i++) {
      ctx.lineTo(el.points[i].x, el.points[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 2. Multi-segment movement arrows (polylines)
  for (const el of renderList) {
    if (el.kind !== 'arrow' && el.type !== 'arrow') continue;
    const color = el.color || getSideColor(el.side);
    const isBeingExtended =
      effectiveDraft?.kind === 'arrow-extend' && effectiveDraft.targetArrowId === el.id;
    const pts = isBeingExtended
      ? [...el.points, effectiveDraft.toPoint]
      : el.points;

    drawPolylineArrow(ctx, pts, color, {
      isPreview: Boolean(el._preview),
      previewLastSegment: isBeingExtended,
      playerNumber: el.playerNumber ?? null,
      hasLinkedPlayer: Boolean(el.playerId && activePlayerIds.has(el.playerId)),
    });
  }

  // 3. Grenades (trajectory + final zone)
  for (const el of renderList) {
    if (el.kind !== 'grenade') continue;
    drawGrenadeElement(ctx, el, mapScale, Boolean(el._preview));
  }

  // 4. Players on top
  for (const el of renderList) {
    if (el.kind !== 'player') continue;
    drawPlayerMarker(ctx, el);
  }

  if (!includeUiOverlays) {
    return false;
  }

  // 5. Drag-to-Move handles & active hover/drag highlight
  if (activeTool === 'move') {
    drawMoveHandles(ctx, visibleElements, hoverMoveTarget);
  }

  // 6. Magnetic snap ring when hovering arrow endpoint or player marker in Arrow mode
  if (activeTool === 'arrow' && !effectiveDraft && snapTarget) {
    drawSnapIndicator(ctx, snapTarget);
  }

  // 7. Pulsing tactical nuance highlight on top (only if matching active floor)
  if (hoveredNuance && (!multiLevelCfg || (hoveredNuance.floor || 'upper') === currentFloor)) {
    const pulse = (Math.sin(timestamp / 220) + 1) / 2;
    drawNuanceHighlight(ctx, hoveredNuance, pulse);
    return true;
  }

  return false;
}

function clampCanvasCoord(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.min(CANVAS_SIZE, Math.round(num)));
}

function sanitizeElementForImport(rawEl, fallbackIdx = 0) {
  if (!rawEl || typeof rawEl !== 'object') return null;
  const el = normalizeElement(rawEl);
  if (!el || typeof el !== 'object') return null;

  const floor = el.floor === 'lower' ? 'lower' : 'upper';
  const side = el.side === 'CT' ? 'CT' : 'T';
  const baseId = typeof el.id === 'string' && el.id.trim() ? el.id.trim().slice(0, 64) : null;

  if (el.kind === 'player') {
    const x = clampCanvasCoord(el.x);
    const y = clampCanvasCoord(el.y);
    if (x == null || y == null) return null;
    const rawNum = Math.round(Number(el.number));
    const number = Number.isFinite(rawNum) ? Math.max(1, Math.min(5, rawNum)) : 1;
    const role = typeof el.role === 'string' ? el.role.trim().slice(0, 14) : '';
    return {
      id: baseId || `p-imp-${Date.now()}-${fallbackIdx}`,
      kind: 'player',
      floor,
      side,
      number,
      role,
      x,
      y,
    };
  }

  if (el.kind === 'arrow' || el.type === 'arrow') {
    if (!Array.isArray(el.points) || el.points.length < 2) return null;
    const points = [];
    for (const pt of el.points.slice(0, 128)) {
      const x = clampCanvasCoord(pt?.x);
      const y = clampCanvasCoord(pt?.y);
      if (x == null || y == null) return null;
      points.push({ x, y });
    }
    if (points.length < 2) return null;
    const rawNum = el.playerNumber != null ? Math.round(Number(el.playerNumber)) : null;
    const playerNumber =
      rawNum != null && Number.isFinite(rawNum) && rawNum >= 1 && rawNum <= 5 ? rawNum : null;
    return {
      id: baseId || `arr-imp-${Date.now()}-${fallbackIdx}`,
      kind: 'arrow',
      type: 'arrow',
      floor,
      side,
      playerId: typeof el.playerId === 'string' && el.playerId.trim() ? el.playerId.trim().slice(0, 64) : null,
      playerNumber,
      color: typeof el.color === 'string' && el.color.trim() ? el.color.trim().slice(0, 24) : getSideColor(side),
      points,
    };
  }

  if (el.kind === 'pen') {
    if (!Array.isArray(el.points) || el.points.length < 2) return null;
    const points = [];
    for (const pt of el.points.slice(0, 2000)) {
      const x = clampCanvasCoord(pt?.x);
      const y = clampCanvasCoord(pt?.y);
      if (x == null || y == null) return null;
      points.push({ x, y });
    }
    if (points.length < 2) return null;
    const penSide =
      el.side === 'CT' || el.side === 'T'
        ? el.side
        : el.color === '#38BDF8'
          ? 'CT'
          : 'T';
    return {
      id: baseId || `pen-imp-${Date.now()}-${fallbackIdx}`,
      kind: 'pen',
      floor,
      side: penSide,
      color:
        typeof el.color === 'string' && el.color.trim()
          ? el.color.trim().slice(0, 24)
          : penSide === 'CT'
            ? '#38BDF8'
            : '#FF2A44',
      points,
    };
  }

  if (el.kind === 'grenade') {
    if (!VALID_NADE_TYPES.has(el.nadeType)) return null;
    const x1 = clampCanvasCoord(el.x1);
    const y1 = clampCanvasCoord(el.y1);
    const x2 = clampCanvasCoord(el.x2);
    const y2 = clampCanvasCoord(el.y2);
    if (x1 == null || y1 == null || x2 == null || y2 == null) return null;
    return {
      id: baseId || `nade-imp-${Date.now()}-${fallbackIdx}`,
      kind: 'grenade',
      floor,
      nadeType: el.nadeType,
      side,
      x1,
      y1,
      x2,
      y2,
    };
  }

  return null;
}

function buildElementsCanonicalSignature(elements) {
  const canonical = (elements || []).map((raw) => {
    const el = normalizeElement(raw);
    const floor = el?.floor === 'lower' ? 'lower' : 'upper';
    if (el?.kind === 'player') {
      return ['p', floor, el.side === 'CT' ? 'CT' : 'T', el.number || 1, (el.role || '').trim(), Math.round(el.x), Math.round(el.y)];
    }
    if (el?.kind === 'arrow' || el?.type === 'arrow') {
      return [
        'a',
        floor,
        el.side === 'CT' ? 'CT' : 'T',
        el.playerNumber ?? '',
        (el.points || []).map((pt) => [Math.round(pt.x), Math.round(pt.y)]),
      ];
    }
    if (el?.kind === 'pen') {
      return [
        'k',
        floor,
        el.side === 'CT' ? 'CT' : el.side === 'T' ? 'T' : '',
        (el.points || []).map((pt) => [Math.round(pt.x), Math.round(pt.y)]),
      ];
    }
    if (el?.kind === 'grenade') {
      return [
        'g',
        floor,
        el.side === 'CT' ? 'CT' : 'T',
        el.nadeType || '',
        Math.round(el.x1),
        Math.round(el.y1),
        Math.round(el.x2),
        Math.round(el.y2),
      ];
    }
    return ['?'];
  });
  return JSON.stringify(canonical);
}

function buildTacticFingerprint(strat) {
  const mapKey = strat?.mapKey || '';
  const side = strat?.side === 'CT' ? 'CT' : 'T';
  const name = String(strat?.name || '').trim().toLowerCase();
  return `${mapKey}|${side}|${name}|${buildElementsCanonicalSignature(strat?.elements || [])}`;
}

function makeUniqueImportName(baseName, existingNamesLowerSet) {
  const trimmed = String(baseName || '').trim().slice(0, 80);
  if (!existingNamesLowerSet.has(trimmed.toLowerCase())) {
    return trimmed;
  }
  const firstCandidate = `${trimmed} (імпорт)`.slice(0, 80);
  if (!existingNamesLowerSet.has(firstCandidate.toLowerCase())) {
    return firstCandidate;
  }
  for (let i = 2; i <= 99; i++) {
    const candidate = `${trimmed} (імпорт ${i})`.slice(0, 80);
    if (!existingNamesLowerSet.has(candidate.toLowerCase())) {
      return candidate;
    }
  }
  return `${trimmed.slice(0, 68)} (${Date.now().toString().slice(-4)})`;
}

function sanitizeImportedTacticEntry(raw, idx = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const mapKey = typeof raw.mapKey === 'string' && MAP_RADAR_CONFIG[raw.mapKey] ? raw.mapKey : null;
  if (!mapKey) return null;

  const side = raw.side === 'CT' ? 'CT' : 'T';
  if (!Array.isArray(raw.elements) || raw.elements.length === 0) return null;

  const seenElIds = new Set();
  const cleanElements = [];
  for (let i = 0; i < raw.elements.length; i++) {
    const sanitized = sanitizeElementForImport(raw.elements[i], i);
    if (!sanitized) continue;
    let uniqueId = sanitized.id;
    if (seenElIds.has(uniqueId)) {
      uniqueId = `${sanitized.kind}-imp-${Date.now()}-${idx}-${i}`;
    }
    seenElIds.add(uniqueId);
    cleanElements.push(uniqueId === sanitized.id ? sanitized : { ...sanitized, id: uniqueId });
  }
  if (cleanElements.length === 0) return null;

  const mapCfg = MAP_RADAR_CONFIG[mapKey];
  const freshEval = evaluateTactic({
    elements: cleanElements,
    side,
    mapScale: mapCfg.scale,
    mapKey,
  });

  const name =
    typeof raw.name === 'string' && raw.name.trim()
      ? raw.name.trim().slice(0, 80)
      : `${mapCfg.label} ${side} Strat`;
  const savedAt =
    typeof raw.savedAt === 'string' && raw.savedAt.trim()
      ? raw.savedAt.trim().slice(0, 16)
      : new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });

  return {
    id: `strat-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    mapKey,
    side,
    score: freshEval.overallScore,
    elements: cleanElements,
    savedAt,
    pinned: Boolean(raw.pinned),
    source: 'imported',
    importedAt: new Date().toISOString(),
  };
}

function parseTacticsJsonPayload(rawText) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Некоректний JSON файл — не вдалося прочитати структуру.' };
  }

  let rawList = null;
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    if (parsed.format === TACTIC_JSON_FORMAT) {
      if (!Array.isArray(parsed.tactics)) {
        return { ok: false, error: 'Пошкоджений файл тактик: відсутній список tactics.' };
      }
      rawList = parsed.tactics;
    } else if (Array.isArray(parsed.tactics)) {
      rawList = parsed.tactics;
    } else if (typeof parsed.mapKey === 'string' && Array.isArray(parsed.elements)) {
      rawList = [parsed];
    }
  } else if (Array.isArray(parsed)) {
    rawList = parsed;
  }

  if (!rawList) {
    return { ok: false, error: 'Непідтримуваний формат файлу. Очікується .json тактики CS2DemoPulse.' };
  }

  const valid = [];
  let invalidCount = 0;
  for (let i = 0; i < Math.min(rawList.length, MAX_SAVED_STRATS); i++) {
    const entry = sanitizeImportedTacticEntry(rawList[i], i);
    if (entry) valid.push(entry);
    else invalidCount++;
  }

  if (valid.length === 0) {
    return { ok: false, error: 'У файлі не знайдено жодної валідної тактики для підтримуваних карт.' };
  }

  return { ok: true, tactics: valid, invalidCount };
}

function buildTacticsExportEnvelope(tacticsList, scope = 'single') {
  return {
    format: TACTIC_JSON_FORMAT,
    version: TACTIC_JSON_VERSION,
    exportedAt: new Date().toISOString(),
    scope,
    tactics: tacticsList.map((strat) => ({
      id: strat.id,
      name: strat.name,
      mapKey: strat.mapKey,
      side: strat.side === 'CT' ? 'CT' : 'T',
      score: Number.isFinite(Number(strat.score)) ? Number(strat.score) : 0,
      pinned: Boolean(strat.pinned),
      savedAt: strat.savedAt || '',
      elements: cloneElementsSnapshot(strat.elements || []),
    })),
  };
}

function sanitizeFileSlug(text, fallback = 'tactic') {
  const cleaned = String(text || '')
    .trim()
    .replace(/[^a-zA-Z0-9а-яА-ЯіІїЇєЄ_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return cleaned || fallback;
}

function downloadJsonPayload(payload, filename) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function persistSavedStrats(nextList) {
  try {
    localStorage.setItem(STRATS_STORAGE_KEY, JSON.stringify(nextList));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Переповнено localStorage браузера — видаліть зайві тактики або експортуйте пак у JSON.',
    };
  }
}

function loadSavedStrats() {
  try {
    const raw = localStorage.getItem(STRATS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((strat) => strat && typeof strat === 'object' && MAP_RADAR_CONFIG[strat.mapKey])
      .map((strat) => ({
        ...strat,
        side: strat.side === 'CT' ? 'CT' : 'T',
        pinned: Boolean(strat.pinned),
        source: strat.source === 'imported' ? 'imported' : 'local',
        elements: Array.isArray(strat.elements) ? strat.elements.map(normalizeElement) : [],
      }));
  } catch {
    return [];
  }
}

export default function TacticBoard() {
  const canvasRef = useRef(null);
  const canvasWrapRef = useRef(null);
  const importInputRef = useRef(null);
  const libraryDragDepthRef = useRef(0);
  const handleUndoRef = useRef(() => {});
  const dragMoveRef = useRef(null);
  const dragHandlersRef = useRef({ move: () => {}, up: () => {} });
  const saveNoticeTimerRef = useRef(null);
  const draftsByMapRef = useRef({});

  const [mapKey, setMapKey] = useState('de_mirage');
  const [activeFloor, setActiveFloor] = useState('upper');
  const [side, setSide] = useState('T');
  const [activeTool, setActiveTool] = useState('player');
  const [selectedRole, setSelectedRole] = useState('Entry');
  const [stratName, setStratName] = useState('');
  const [loadedStratId, setLoadedStratId] = useState(null);
  const [elements, setElements] = useState([]);
  const [undoStack, setUndoStack] = useState([]);
  const [draftElement, setDraftElement] = useState(null);
  const [snapTarget, setSnapTarget] = useState(null);
  const [hoverMoveTarget, setHoverMoveTarget] = useState(null);
  const [isDraggingMove, setIsDraggingMove] = useState(false);
  const [radarImg, setRadarImg] = useState(null);
  const [savedStrats, setSavedStrats] = useState(() => loadSavedStrats());
  const [saveNotice, setSaveNotice] = useState(null);
  const [hoveredNuance, setHoveredNuance] = useState(null);
  const [nuanceSideView, setNuanceSideView] = useState(null);
  const [nuanceSiteFilter, setNuanceSiteFilter] = useState('ALL');
  const [rightTab, setRightTab] = useState('nuances');
  const [libraryMapScope, setLibraryMapScope] = useState('all');
  const [libraryFilter, setLibraryFilter] = useState('ALL');
  const [librarySearch, setLibrarySearch] = useState('');
  const [isLibraryDragOver, setIsLibraryDragOver] = useState(false);
  const [canvasMetrics, setCanvasMetrics] = useState(() => ({
    cssSize: 780,
    dpr: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 3) : 1,
  }));

  const mapConfig = MAP_RADAR_CONFIG[mapKey] || MAP_RADAR_CONFIG.de_mirage;
  const multiLevelCfg = MULTI_LEVEL_MAPS[mapKey] || null;
  const currentFloor = multiLevelCfg ? activeFloor : 'upper';

  const visibleElements = useMemo(() => {
    if (!multiLevelCfg) return elements;
    return elements.filter((el) => (el.floor === 'lower' ? 'lower' : 'upper') === currentFloor);
  }, [elements, multiLevelCfg, currentFloor]);

  const floorElementCounts = useMemo(() => {
    let upper = 0;
    let lower = 0;
    for (const el of elements) {
      if (el.floor === 'lower') lower++;
      else upper++;
    }
    return { upper, lower };
  }, [elements]);

  useEffect(() => {
    const el = canvasWrapRef.current;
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

  useEffect(() => {
    setActiveFloor('upper');
    setHoveredNuance(null);
    setNuanceSideView(null);
    setNuanceSiteFilter('ALL');
    setSnapTarget(null);
    setHoverMoveTarget(null);
    dragMoveRef.current = null;
    setIsDraggingMove(false);
  }, [mapKey]);

  useEffect(() => {
    setDraftElement(null);
    setSnapTarget(null);
    setHoverMoveTarget(null);
    dragMoveRef.current = null;
    setIsDraggingMove(false);
  }, [activeFloor]);

  useEffect(() => {
    if (activeTool !== 'arrow') {
      setSnapTarget(null);
    }
    if (activeTool !== 'move') {
      setHoverMoveTarget(null);
      dragMoveRef.current = null;
      setIsDraggingMove(false);
    }
  }, [activeTool]);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled) setRadarImg(img);
    };
    img.onerror = () => {
      if (!cancelled) setRadarImg(null);
    };
    img.src =
      multiLevelCfg && currentFloor === 'lower'
        ? multiLevelCfg.lowerImg
        : `/radars/${mapKey}.png`;
    return () => {
      cancelled = true;
    };
  }, [mapKey, currentFloor, multiLevelCfg]);

  const handleUndo = () => {
    setDraftElement(null);
    setSnapTarget(null);
    setHoverMoveTarget(null);
    dragMoveRef.current = null;
    setIsDraggingMove(false);

    if (undoStack.length > 0) {
      const lastOp = undoStack[undoStack.length - 1];
      setUndoStack((prev) => prev.slice(0, -1));

      if (lastOp.kind === 'move-snapshot') {
        setElements(lastOp.prevElements);
        return;
      }

      if (lastOp.kind === 'extend-arrow') {
        setElements((prev) =>
          prev.flatMap((el) => {
            if (el.id !== lastOp.arrowId) return [el];
            if (Array.isArray(el.points) && el.points.length > 2) {
              return [{ ...el, points: el.points.slice(0, -1) }];
            }
            return [];
          })
        );
        return;
      }

      if (lastOp.kind === 'add-element') {
        setElements((prev) => prev.filter((el) => el.id !== lastOp.elementId));
        return;
      }
    }

    // Fallback (e.g. after loading a saved strat from localStorage)
    setElements((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      if ((last.kind === 'arrow' || last.type === 'arrow') && Array.isArray(last.points) && last.points.length > 2) {
        return [...prev.slice(0, -1), { ...last, points: last.points.slice(0, -1) }];
      }
      return prev.slice(0, -1);
    });
  };

  handleUndoRef.current = handleUndo;

  // Keyboard shortcuts: Ctrl+Z undo, V (move), 1–7 (tools), T/C (side)
  useEffect(() => {
    const isEditableNode = (node) =>
      Boolean(
        node &&
          (node.tagName === 'INPUT' ||
            node.tagName === 'TEXTAREA' ||
            node.tagName === 'SELECT' ||
            node.isContentEditable)
      );

    const onKeyDown = (e) => {
      if (isEditableNode(e.target) || isEditableNode(document.activeElement)) return;

      const key = (e.key || '').toLowerCase();
      const isNonLatin = !/^[a-z]$/.test(key);

      if ((e.ctrlKey || e.metaKey) && !e.altKey && (key === 'z' || (isNonLatin && e.code === 'KeyZ'))) {
        e.preventDefault();
        handleUndoRef.current();
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (key === 'v' || (isNonLatin && e.code === 'KeyV')) {
        e.preventDefault();
        setActiveTool('move');
        return;
      }

      if (key >= '1' && key <= '7') {
        const tool = TOOLS[Number(key)];
        if (tool) {
          e.preventDefault();
          setActiveTool(tool.key);
        }
        return;
      }

      if (key === 't' || (isNonLatin && e.code === 'KeyT')) {
        e.preventDefault();
        setSide('T');
        return;
      }

      if (key === 'c' || (isNonLatin && e.code === 'KeyC')) {
        e.preventDefault();
        setSide('CT');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    return () => {
      if (saveNoticeTimerRef.current) {
        clearTimeout(saveNoticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isDraggingMove) return;
    const onWinMove = (ev) => dragHandlersRef.current.move(ev);
    const onWinUp = () => dragHandlersRef.current.up();
    window.addEventListener('mousemove', onWinMove);
    window.addEventListener('mouseup', onWinUp);
    return () => {
      window.removeEventListener('mousemove', onWinMove);
      window.removeEventListener('mouseup', onWinUp);
    };
  }, [isDraggingMove]);

  const evaluation = useMemo(
    () =>
      evaluateTactic({
        elements,
        side,
        mapScale: mapConfig.scale,
        mapKey,
        activeFloor: currentFloor,
      }),
    [elements, side, mapConfig.scale, mapKey, currentFloor]
  );

  const activeEvalSide = evaluation.detectedSide || side;
  const activeNuanceSide =
    evaluation.hasMixedSides && nuanceSideView ? nuanceSideView : activeEvalSide;

  const activeSideNuances = useMemo(() => {
    if (evaluation.hasMixedSides) {
      return evaluation.mapNuancesBySide?.[activeNuanceSide] || [];
    }
    return evaluation.mapNuances || [];
  }, [evaluation, activeNuanceSide]);

  const nuanceSiteCounts = useMemo(() => {
    const counts = { ALL: activeSideNuances.length, A: 0, Mid: 0, B: 0 };
    for (const n of activeSideNuances) {
      if (n.site === 'A' || n.site === 'Mid' || n.site === 'B') {
        counts[n.site] += 1;
      }
    }
    return counts;
  }, [activeSideNuances]);

  const effectiveSiteFilter =
    nuanceSiteFilter !== 'ALL' && (nuanceSiteCounts[nuanceSiteFilter] || 0) === 0
      ? 'ALL'
      : nuanceSiteFilter;

  const visibleNuances = useMemo(
    () =>
      effectiveSiteFilter === 'ALL'
        ? activeSideNuances
        : activeSideNuances.filter((n) => n.site === effectiveSiteFilter),
    [activeSideNuances, effectiveSiteFilter]
  );

  // Clear hovered nuance if it disappeared after user covered it with utility, changed filter, or cleared the board
  useEffect(() => {
    if (!hoveredNuance) return;
    const stillExists = visibleNuances.some((n) => n.id === hoveredNuance.id);
    if (!stillExists) {
      setHoveredNuance(null);
    }
  }, [visibleNuances, hoveredNuance]);

  const findDraggableTarget = (pt, currentElements = visibleElements) => {
    // 1. Players (highest visual layer)
    let bestPlayer = null;
    let bestPlayerDist = 25;
    for (let i = currentElements.length - 1; i >= 0; i--) {
      const el = currentElements[i];
      if (el.kind !== 'player') continue;
      const d = Math.hypot(pt.x - el.x, pt.y - el.y);
      if (d <= bestPlayerDist) {
        bestPlayerDist = d;
        bestPlayer = {
          kind: 'player',
          elementId: el.id,
          x: el.x,
          y: el.y,
          label: `Гравець #${el.number}${el.role ? ` (${el.role})` : ''}`,
        };
      }
    }
    if (bestPlayer) return bestPlayer;

    // 2. Polyline movement arrow points (endpoint, waypoints, start)
    let bestArrowPt = null;
    let bestArrowDist = 21;
    for (let i = currentElements.length - 1; i >= 0; i--) {
      const el = currentElements[i];
      if (el.kind !== 'arrow' && el.type !== 'arrow') continue;
      const pts = el.points || [];
      for (let pi = pts.length - 1; pi >= 0; pi--) {
        const d = Math.hypot(pt.x - pts[pi].x, pt.y - pts[pi].y);
        if (d <= bestArrowDist) {
          bestArrowDist = d;
          bestArrowPt = {
            kind: 'arrow-point',
            elementId: el.id,
            pointIndex: pi,
            x: pts[pi].x,
            y: pts[pi].y,
            label:
              pi === pts.length - 1
                ? 'Кінець маршруту'
                : pi === 0
                  ? 'Початок маршруту'
                  : `Вузол #${pi}`,
          };
        }
      }
    }
    if (bestArrowPt) return bestArrowPt;

    // 3. Grenade throw origin & landing zone
    let bestNade = null;
    let bestNadeDist = 28;
    for (let i = currentElements.length - 1; i >= 0; i--) {
      const el = currentElements[i];
      if (el.kind !== 'grenade') continue;
      const nadeLabel = NADE_STYLES[el.nadeType]?.label || 'GRENADE';

      const dStart = Math.hypot(pt.x - el.x1, pt.y - el.y1);
      if (dStart <= 20 && dStart < bestNadeDist) {
        bestNadeDist = dStart;
        bestNade = {
          kind: 'grenade-point',
          elementId: el.id,
          end: 'start',
          x: el.x1,
          y: el.y1,
          label: `${nadeLabel} · точка кидка`,
        };
      }

      const dEnd = Math.hypot(pt.x - el.x2, pt.y - el.y2);
      if (dEnd <= 28 && dEnd < bestNadeDist) {
        bestNadeDist = dEnd;
        bestNade = {
          kind: 'grenade-point',
          elementId: el.id,
          end: 'end',
          x: el.x2,
          y: el.y2,
          label: `${nadeLabel} · приземлення`,
        };
      }
    }
    return bestNade;
  };

  const findArrowSnapTarget = (pt, currentElements = visibleElements) => {
    // 1. Highest priority: endpoint of any existing movement arrow (within ~22px on screen / 26px canvas)
    let bestArrowSnap = null;
    let bestArrowDist = SNAP_RADIUS_PX;
    for (let i = currentElements.length - 1; i >= 0; i--) {
      const el = currentElements[i];
      if (el.kind !== 'arrow' && el.type !== 'arrow') continue;
      if (!Array.isArray(el.points) || el.points.length < 2) continue;
      const endPt = el.points[el.points.length - 1];
      const d = Math.hypot(pt.x - endPt.x, pt.y - endPt.y);
      if (d <= bestArrowDist) {
        bestArrowDist = d;
        bestArrowSnap = {
          kind: 'arrow-end',
          arrowId: el.id,
          x: endPt.x,
          y: endPt.y,
          side: el.side,
          color: el.color || getSideColor(el.side),
          playerId: el.playerId ?? null,
          playerNumber: el.playerNumber ?? null,
        };
      }
    }
    if (bestArrowSnap) return bestArrowSnap;

    // 2. Next priority: snap start of a new route to an existing player marker
    let bestPlayerSnap = null;
    let bestPlayerDist = SNAP_RADIUS_PX + 4;
    for (let i = currentElements.length - 1; i >= 0; i--) {
      const el = currentElements[i];
      if (el.kind !== 'player') continue;
      const d = Math.hypot(pt.x - el.x, pt.y - el.y);
      if (d <= bestPlayerDist) {
        bestPlayerDist = d;
        bestPlayerSnap = {
          kind: 'player',
          playerId: el.id,
          playerNumber: el.number,
          x: el.x,
          y: el.y,
          side: el.side,
          color: getSideColor(el.side),
        };
      }
    }
    return bestPlayerSnap;
  };

  // Render canvas (HiDPI sharp + animates smoothly only while hovering a map risk nuance)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const backingSize = Math.max(CANVAS_SIZE, Math.round(canvasMetrics.cssSize * canvasMetrics.dpr));
    if (canvas.width !== backingSize || canvas.height !== backingSize) {
      canvas.width = backingSize;
      canvas.height = backingSize;
    }
    const logicalScale = backingSize / CANVAS_SIZE;

    let animId = null;

    const drawFrame = (timestamp = 0) => {
      const shouldAnimate = renderBoardCanvas(ctx, {
        logicalScale,
        radarImg,
        visibleElements,
        draftElement,
        mapScale: mapConfig.scale,
        activeTool,
        hoverMoveTarget,
        snapTarget,
        hoveredNuance,
        multiLevelCfg,
        currentFloor,
        timestamp,
        includeUiOverlays: true,
      });
      if (shouldAnimate) {
        animId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(0);
    return () => {
      if (animId !== null) cancelAnimationFrame(animId);
    };
  }, [
    visibleElements,
    draftElement,
    radarImg,
    mapConfig.scale,
    hoveredNuance,
    snapTarget,
    hoverMoveTarget,
    activeTool,
    canvasMetrics,
    multiLevelCfg,
    currentFloor,
  ]);

  const getCanvasPoint = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: Math.max(0, Math.min(CANVAS_SIZE, Math.round(((clientX - rect.left) / rect.width) * CANVAS_SIZE))),
      y: Math.max(0, Math.min(CANVAS_SIZE, Math.round(((clientY - rect.top) / rect.height) * CANVAS_SIZE))),
    };
  };

  const handlePointerDown = (e) => {
    if (e.button != null && e.button !== 0) return;
    const pt = getCanvasPoint(e);
    if (!pt) return;

    if (activeTool === 'move') {
      const target = findDraggableTarget(pt);
      if (!target) return;
      // Save deep-enough snapshot before drag so Undo reverts cleanly in one step
      const prevSnapshot = cloneElementsSnapshot(elements);
      const draggedEl = elements.find((el) => el.id === target.elementId);
      const origSide = draggedEl?.side || side;
      const origColor = draggedEl?.color || getSideColor(origSide);
      dragMoveRef.current = {
        target,
        startPt: pt,
        moved: false,
        prevSnapshot,
        origSide,
        origColor,
      };
      setHoverMoveTarget(target);
      setIsDraggingMove(true);
      return;
    }

    if (activeTool === 'player') {
      const sameSidePlayers = elements.filter((el) => el.kind === 'player' && el.side === side);
      const oldestPlayer = sameSidePlayers.length >= 5 ? sameSidePlayers[0] : null;
      const usedNumbers = new Set(sameSidePlayers.map((p) => p.number));
      let nextNum = oldestPlayer ? oldestPlayer.number : 1;
      if (!oldestPlayer) {
        for (let slot = 1; slot <= 5; slot++) {
          if (!usedNumbers.has(slot)) {
            nextNum = slot;
            break;
          }
        }
      }

      const newPlayer = {
        id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: 'player',
        floor: currentFloor,
        side,
        number: nextNum,
        role: selectedRole.trim(),
        x: pt.x,
        y: pt.y,
      };
      const prevSnapshot = oldestPlayer ? cloneElementsSnapshot(elements) : null;
      // If already 5 players on this side, cycle by replacing the oldest placed player of this side
      setElements((prev) => {
        const filtered = oldestPlayer
          ? prev.filter((el) => el.id !== oldestPlayer.id)
          : prev;
        return [...filtered, newPlayer];
      });
      setUndoStack((prev) => [
        ...prev,
        oldestPlayer
          ? { kind: 'move-snapshot', prevElements: prevSnapshot }
          : { kind: 'add-element', elementId: newPlayer.id },
      ]);
      return;
    }

    if (activeTool === 'pen') {
      setDraftElement({
        id: `pen-${Date.now()}`,
        kind: 'pen',
        floor: currentFloor,
        side,
        color: side === 'CT' ? '#38BDF8' : '#FF2A44',
        points: [pt],
      });
      return;
    }

    if (activeTool === 'arrow') {
      const snap = findArrowSnapTarget(pt);
      setSnapTarget(null);

      if (snap?.kind === 'arrow-end') {
        setDraftElement({
          kind: 'arrow-extend',
          targetArrowId: snap.arrowId,
          floor: currentFloor,
          side: snap.side,
          color: snap.color,
          playerId: snap.playerId,
          playerNumber: snap.playerNumber,
          fromPoint: { x: snap.x, y: snap.y },
          toPoint: pt,
        });
        return;
      }

      if (snap?.kind === 'player') {
        setDraftElement({
          id: `arr-${Date.now()}`,
          kind: 'arrow',
          type: 'arrow',
          floor: currentFloor,
          side: snap.side,
          color: snap.color,
          playerId: snap.playerId,
          playerNumber: snap.playerNumber,
          points: [{ x: snap.x, y: snap.y }, pt],
        });
        return;
      }

      setDraftElement({
        id: `arr-${Date.now()}`,
        kind: 'arrow',
        type: 'arrow',
        floor: currentFloor,
        side,
        color: getSideColor(side),
        playerId: null,
        playerNumber: null,
        points: [pt, pt],
      });
      return;
    }

    // Grenades (smoke, flash, molotov, he): drag-to-throw
    setDraftElement({
      id: `nade-${Date.now()}`,
      kind: 'grenade',
      floor: currentFloor,
      nadeType: activeTool,
      side,
      x1: pt.x,
      y1: pt.y,
      x2: pt.x,
      y2: pt.y,
    });
  };

  const handlePointerMove = (e) => {
    const pt = getCanvasPoint(e);
    if (!pt) return;

    // Active Drag-to-Move update
    if (activeTool === 'move' && dragMoveRef.current) {
      const drag = dragMoveRef.current;
      const { target } = drag;
      if (Math.hypot(pt.x - drag.startPt.x, pt.y - drag.startPt.y) >= 2) {
        drag.moved = true;
      }

      setElements((prev) =>
        prev.map((el) => {
          // Moving a player ALSO drags the starting point (points[0]) of any route magnetically bound via playerId
          if (target.kind === 'player') {
            if (el.id === target.elementId) {
              return { ...el, x: pt.x, y: pt.y };
            }
            if ((el.kind === 'arrow' || el.type === 'arrow') && el.playerId === target.elementId && Array.isArray(el.points) && el.points.length >= 2) {
              const nextPts = el.points.map((p, idx) => (idx === 0 ? { x: pt.x, y: pt.y } : p));
              return { ...el, points: nextPts };
            }
            return el;
          }

          if (target.kind === 'arrow-point' && el.id === target.elementId && Array.isArray(el.points)) {
            const nextPts = el.points.map((p, idx) =>
              idx === target.pointIndex ? { x: pt.x, y: pt.y } : p
            );
            // If dragging the origin point (idx 0) away from its bound player, unlink; only snap/relink to same-side players
            if (target.pointIndex === 0) {
              const nearPlayer = prev.find(
                (cand) =>
                  cand.kind === 'player' &&
                  cand.side === drag.origSide &&
                  (cand.floor === 'lower' ? 'lower' : 'upper') === currentFloor &&
                  Math.hypot(cand.x - pt.x, cand.y - pt.y) <= SNAP_RADIUS_PX
              );
              if (nearPlayer) {
                nextPts[0] = { x: nearPlayer.x, y: nearPlayer.y };
                return {
                  ...el,
                  playerId: nearPlayer.id,
                  playerNumber: nearPlayer.number,
                  side: nearPlayer.side,
                  color: getSideColor(nearPlayer.side),
                  points: nextPts,
                };
              }
              return {
                ...el,
                playerId: null,
                playerNumber: null,
                side: drag.origSide,
                color: drag.origColor,
                points: nextPts,
              };
            }
            return { ...el, points: nextPts };
          }

          if (target.kind === 'grenade-point' && el.id === target.elementId) {
            return target.end === 'start'
              ? { ...el, x1: pt.x, y1: pt.y }
              : { ...el, x2: pt.x, y2: pt.y };
          }

          return el;
        })
      );

      setHoverMoveTarget((prev) => (prev ? { ...prev, x: pt.x, y: pt.y } : prev));
      return;
    }

    if (!draftElement) {
      if (activeTool === 'move') {
        const nextHover = findDraggableTarget(pt);
        setHoverMoveTarget((prev) => {
          if (!prev && !nextHover) return prev;
          if (
            prev &&
            nextHover &&
            prev.kind === nextHover.kind &&
            prev.elementId === nextHover.elementId &&
            prev.pointIndex === nextHover.pointIndex &&
            prev.end === nextHover.end
          ) {
            return prev;
          }
          return nextHover;
        });
        return;
      }

      if (activeTool === 'arrow') {
        const nextSnap = findArrowSnapTarget(pt);
        setSnapTarget((prev) => {
          if (!prev && !nextSnap) return prev;
          if (
            prev &&
            nextSnap &&
            prev.kind === nextSnap.kind &&
            prev.arrowId === nextSnap.arrowId &&
            prev.playerId === nextSnap.playerId &&
            prev.x === nextSnap.x &&
            prev.y === nextSnap.y
          ) {
            return prev;
          }
          return nextSnap;
        });
      }
      return;
    }

    if (draftElement.kind === 'pen') {
      const last = draftElement.points[draftElement.points.length - 1];
      if (Math.hypot(pt.x - last.x, pt.y - last.y) < 4) return;
      setDraftElement((prev) => ({
        ...prev,
        points: [...prev.points, pt],
      }));
    } else if (draftElement.kind === 'arrow-extend') {
      setDraftElement((prev) => ({
        ...prev,
        toPoint: pt,
      }));
    } else if (draftElement.kind === 'arrow') {
      setDraftElement((prev) => ({
        ...prev,
        points: [prev.points[0], pt],
      }));
    } else {
      setDraftElement((prev) => ({
        ...prev,
        x2: pt.x,
        y2: pt.y,
      }));
    }
  };

  const handlePointerUp = () => {
    if (dragMoveRef.current) {
      const drag = dragMoveRef.current;
      dragMoveRef.current = null;
      setIsDraggingMove(false);
      if (drag.moved) {
        setUndoStack((prev) => [
          ...prev,
          { kind: 'move-snapshot', prevElements: drag.prevSnapshot },
        ]);
      }
      return;
    }

    if (!draftElement) return;
    const finalized = draftElement;
    setDraftElement(null);

    if (finalized.kind === 'pen') {
      if (finalized.points.length < 2) return;
      setElements((prev) => [...prev, finalized]);
      setUndoStack((prev) => [...prev, { kind: 'add-element', elementId: finalized.id }]);
      return;
    }

    if (finalized.kind === 'arrow-extend') {
      const dist = Math.hypot(
        finalized.toPoint.x - finalized.fromPoint.x,
        finalized.toPoint.y - finalized.fromPoint.y
      );
      if (dist < 10) return;

      setElements((prev) =>
        prev.map((el) =>
          el.id === finalized.targetArrowId
            ? { ...el, points: [...el.points, finalized.toPoint] }
            : el
        )
      );
      setUndoStack((prev) => [...prev, { kind: 'extend-arrow', arrowId: finalized.targetArrowId }]);
      setSnapTarget({
        kind: 'arrow-end',
        arrowId: finalized.targetArrowId,
        x: finalized.toPoint.x,
        y: finalized.toPoint.y,
        side: finalized.side,
        color: finalized.color,
        playerId: finalized.playerId,
        playerNumber: finalized.playerNumber,
      });
      return;
    }

    if (finalized.kind === 'arrow') {
      const [p0, p1] = finalized.points;
      if (Math.hypot(p1.x - p0.x, p1.y - p0.y) < 10) return;
      setElements((prev) => [...prev, finalized]);
      setUndoStack((prev) => [...prev, { kind: 'add-element', elementId: finalized.id }]);
      setSnapTarget({
        kind: 'arrow-end',
        arrowId: finalized.id,
        x: p1.x,
        y: p1.y,
        side: finalized.side,
        color: finalized.color,
        playerId: finalized.playerId,
        playerNumber: finalized.playerNumber,
      });
      return;
    }

    // Grenade
    if (Math.hypot(finalized.x2 - finalized.x1, finalized.y2 - finalized.y1) < 10) {
      return;
    }
    setElements((prev) => [...prev, finalized]);
    setUndoStack((prev) => [...prev, { kind: 'add-element', elementId: finalized.id }]);
  };

  dragHandlersRef.current = {
    move: handlePointerMove,
    up: handlePointerUp,
  };

  const handlePointerLeave = () => {
    setSnapTarget(null);
    // Keep active Drag-to-Move alive across canvas border (finalized via window mouseup)
    if (dragMoveRef.current) {
      return;
    }
    setHoverMoveTarget(null);
    handlePointerUp();
  };

  const handleContextMenu = (e) => {
    e.preventDefault();
    const pt = getCanvasPoint(e);
    if (!pt) return;

    dragMoveRef.current = null;
    setIsDraggingMove(false);
    setDraftElement(null);

    let targetId = findDraggableTarget(pt, visibleElements)?.elementId || null;

    if (!targetId) {
      const hitRadius = 12;
      for (let i = visibleElements.length - 1; i >= 0; i--) {
        const el = visibleElements[i];
        if (el.kind === 'arrow' || el.type === 'arrow') {
          const pts = el.points || [];
          for (let j = 0; j < pts.length - 1; j++) {
            if (pointToSegmentDist(pt.x, pt.y, pts[j].x, pts[j].y, pts[j + 1].x, pts[j + 1].y) <= hitRadius) {
              targetId = el.id;
              break;
            }
          }
        } else if (el.kind === 'grenade') {
          if (pointToSegmentDist(pt.x, pt.y, el.x1, el.y1, el.x2, el.y2) <= hitRadius) {
            targetId = el.id;
          }
        } else if (el.kind === 'pen' && Array.isArray(el.points) && el.points.length > 0) {
          const pts = el.points;
          if (pts.length === 1) {
            if (Math.hypot(pt.x - pts[0].x, pt.y - pts[0].y) <= hitRadius) {
              targetId = el.id;
            }
          } else {
            for (let j = 0; j < pts.length - 1; j++) {
              if (pointToSegmentDist(pt.x, pt.y, pts[j].x, pts[j].y, pts[j + 1].x, pts[j + 1].y) <= hitRadius) {
                targetId = el.id;
                break;
              }
            }
          }
        }
        if (targetId) break;
      }
    }

    if (!targetId) return;

    const deletedEl = elements.find((el) => el.id === targetId);
    if (!deletedEl) return;

    const prevSnapshot = cloneElementsSnapshot(elements);
    setUndoStack((prev) => [...prev, { kind: 'move-snapshot', prevElements: prevSnapshot }]);
    setElements((prev) =>
      prev.reduce((acc, el) => {
        if (el.id === targetId) return acc;
        if (
          deletedEl.kind === 'player' &&
          (el.kind === 'arrow' || el.type === 'arrow') &&
          el.playerId === targetId
        ) {
          acc.push({ ...el, playerId: null, playerNumber: null });
          return acc;
        }
        acc.push(el);
        return acc;
      }, [])
    );
    setHoverMoveTarget((prev) => (prev?.elementId === targetId ? null : prev));
    setSnapTarget((prev) =>
      prev && (prev.arrowId === targetId || prev.playerId === targetId) ? null : prev
    );
  };

  const handleSelectMap = (nextMapKey) => {
    setConfirmClear(false);
    if (nextMapKey === mapKey) return;

    draftsByMapRef.current[mapKey] = {
      elements,
      undoStack,
      stratName,
    };

    const restored = draftsByMapRef.current[nextMapKey];
    setMapKey(nextMapKey);
    setActiveFloor('upper');
    setElements(restored ? restored.elements : []);
    setUndoStack(restored ? restored.undoStack : []);
    setStratName(restored ? restored.stratName : '');
    setLoadedStratId(null);
    setDraftElement(null);
    setHoveredNuance(null);
    setSnapTarget(null);
    setHoverMoveTarget(null);
    dragMoveRef.current = null;
    setIsDraggingMove(false);
  };

  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDeleteStratId, setConfirmDeleteStratId] = useState(null);

  useEffect(() => {
    if (!confirmClear) return;
    const t = setTimeout(() => setConfirmClear(false), 3500);
    return () => clearTimeout(t);
  }, [confirmClear]);

  useEffect(() => {
    if (!confirmDeleteStratId) return;
    const t = setTimeout(() => setConfirmDeleteStratId(null), 3500);
    return () => clearTimeout(t);
  }, [confirmDeleteStratId]);

  const handleClear = () => {
    if (elements.length === 0) return;
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setConfirmClear(false);
    setUndoStack((prev) => [...prev, { kind: 'move-snapshot', prevElements: cloneElementsSnapshot(elements) }]);
    setElements([]);
    setLoadedStratId(null);
    setDraftElement(null);
    setSnapTarget(null);
    setHoverMoveTarget(null);
    dragMoveRef.current = null;
    setIsDraggingMove(false);
  };

  const showSaveNotice = (message, tone = 'ok', duration = 3200) => {
    setSaveNotice({ message, tone });
    if (saveNoticeTimerRef.current) {
      clearTimeout(saveNoticeTimerRef.current);
    }
    saveNoticeTimerRef.current = setTimeout(() => {
      setSaveNotice(null);
      saveNoticeTimerRef.current = null;
    }, duration);
  };

  const handleSaveStrat = (asCopy = false) => {
    if (elements.length === 0) return;

    const existingIndex =
      !asCopy && loadedStratId
        ? savedStrats.findIndex((s) => s.id === loadedStratId)
        : -1;
    const loadedExisting = loadedStratId
      ? savedStrats.find((s) => s.id === loadedStratId)
      : null;

    let title = stratName.trim();
    if (!title) {
      title = `${mapConfig.label} ${side} Strat #${savedStrats.length + 1}`;
    } else if (asCopy && loadedExisting && title === loadedExisting.name) {
      title = `${title} (копія)`;
    }

    const savedAt = new Date().toLocaleTimeString('uk-UA', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const snapshotElements = cloneElementsSnapshot(elements);

    let next;
    if (existingIndex >= 0) {
      const updated = {
        ...savedStrats[existingIndex],
        name: title,
        mapKey,
        side,
        score: evaluation.overallScore,
        elements: snapshotElements,
        savedAt,
      };
      next = savedStrats.map((s, idx) => (idx === existingIndex ? updated : s));
      const persistRes = persistSavedStrats(next);
      if (!persistRes.ok) {
        showSaveNotice(persistRes.error, 'error', 4500);
        return;
      }
      setSavedStrats(next);
      setStratName(title);
      showSaveNotice(`Оновлено «${title}»`);
      return;
    }

    const entry = {
      id: `strat-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: title,
      mapKey,
      side,
      score: evaluation.overallScore,
      elements: snapshotElements,
      savedAt,
      pinned: false,
      source: 'local',
    };

    const combined = [entry, ...savedStrats];
    next =
      combined.length <= MAX_SAVED_STRATS
        ? combined
        : [
            ...combined.filter((s) => s.pinned),
            ...combined.filter((s) => !s.pinned),
          ].slice(0, MAX_SAVED_STRATS);
    const persistRes = persistSavedStrats(next);
    if (!persistRes.ok) {
      showSaveNotice(persistRes.error, 'error', 4500);
      return;
    }
    setSavedStrats(next);
    setLoadedStratId(entry.id);
    setStratName(title);
    showSaveNotice(`Збережено «${title}»`);
  };

  const handleLoadStrat = (strat) => {
    if (strat.mapKey !== mapKey) {
      draftsByMapRef.current[mapKey] = {
        elements,
        undoStack,
        stratName,
      };
    }
    const normalizedElements = (strat.elements || []).map(normalizeElement);
    draftsByMapRef.current[strat.mapKey] = {
      elements: normalizedElements,
      undoStack: [],
      stratName: strat.name,
    };

    setConfirmClear(false);
    setMapKey(strat.mapKey);
    setActiveFloor('upper');
    setSide(strat.side === 'CT' ? 'CT' : 'T');
    setElements(normalizedElements);
    setUndoStack([]);
    setDraftElement(null);
    setHoveredNuance(null);
    setSnapTarget(null);
    setHoverMoveTarget(null);
    dragMoveRef.current = null;
    setIsDraggingMove(false);
    setStratName(strat.name);
    setLoadedStratId(strat.id);
  };

  const handleTogglePinStrat = (id) => {
    const next = savedStrats.map((s) =>
      s.id === id ? { ...s, pinned: !s.pinned } : s
    );
    const persistRes = persistSavedStrats(next);
    if (!persistRes.ok) {
      showSaveNotice(persistRes.error, 'error', 4500);
      return;
    }
    setSavedStrats(next);
  };

  const handleDeleteStrat = (id) => {
    if (confirmDeleteStratId !== id) {
      setConfirmDeleteStratId(id);
      return;
    }
    setConfirmDeleteStratId(null);
    if (loadedStratId === id) {
      setLoadedStratId(null);
    }
    const next = savedStrats.filter((s) => s.id !== id);
    const persistRes = persistSavedStrats(next);
    if (!persistRes.ok) {
      showSaveNotice(persistRes.error, 'error', 4500);
      return;
    }
    setSavedStrats(next);
  };

  const handleExportCurrentJson = () => {
    if (elements.length === 0) return;
    const activeSaved = loadedStratId ? savedStrats.find((s) => s.id === loadedStratId) : null;
    const exportTitle = stratName.trim() || `${mapConfig.label} ${side} Strat`;
    const payload = buildTacticsExportEnvelope(
      [
        {
          id: loadedStratId || `strat-${Date.now()}`,
          name: exportTitle,
          mapKey,
          side,
          score: evaluation.overallScore,
          pinned: Boolean(activeSaved?.pinned),
          savedAt: new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' }),
          elements,
        },
      ],
      'single'
    );
    const filename = `${sanitizeFileSlug(exportTitle, `${mapKey}_${side}_strat`)}.json`;
    downloadJsonPayload(payload, filename);
    showSaveNotice(`Експортовано JSON «${exportTitle}»`);
  };

  const handleExportSingleStratJson = (strat) => {
    const payload = buildTacticsExportEnvelope([strat], 'single');
    const filename = `${sanitizeFileSlug(strat.name, `${strat.mapKey}_${strat.side}_strat`)}.json`;
    downloadJsonPayload(payload, filename);
    showSaveNotice(`Експортовано JSON «${strat.name}»`);
  };

  const handleExportPackJson = () => {
    if (savedStrats.length === 0) return;
    const payload = buildTacticsExportEnvelope(savedStrats, 'pack');
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadJsonPayload(payload, `cs2demopulse_tactics_pack_${dateStamp}.json`);
    showSaveNotice(`Експортовано пак (${savedStrats.length} тактик)`);
  };

  const handleImportJsonFile = async (file) => {
    if (!file) return;
    if (file.size > MAX_IMPORT_FILE_BYTES) {
      showSaveNotice('Файл занадто великий (ліміт — 2 МБ).', 'error', 4500);
      return;
    }

    let rawText = '';
    try {
      rawText = await file.text();
    } catch {
      showSaveNotice('Не вдалося прочитати вибраний файл.', 'error', 4500);
      return;
    }

    const parsed = parseTacticsJsonPayload(rawText);
    if (!parsed.ok) {
      showSaveNotice(parsed.error, 'error', 4500);
      return;
    }

    const existingByFingerprint = new Map();
    const existingNamesLower = new Set();
    for (const s of savedStrats) {
      existingByFingerprint.set(buildTacticFingerprint(s), s);
      existingNamesLower.add(String(s.name || '').trim().toLowerCase());
    }

    const newlyAdded = [];
    let duplicateCount = 0;
    let firstDuplicateMatch = null;

    for (const candidate of parsed.tactics) {
      const fp = buildTacticFingerprint(candidate);
      if (existingByFingerprint.has(fp)) {
        duplicateCount++;
        if (!firstDuplicateMatch) {
          firstDuplicateMatch = existingByFingerprint.get(fp);
        }
        continue;
      }

      const uniqueName = makeUniqueImportName(candidate.name, existingNamesLower);
      const finalized = {
        ...candidate,
        name: uniqueName,
      };
      const finalFp = buildTacticFingerprint(finalized);
      existingByFingerprint.set(finalFp, finalized);
      existingNamesLower.add(uniqueName.toLowerCase());
      newlyAdded.push(finalized);
    }

    if (newlyAdded.length === 0) {
      if (firstDuplicateMatch) {
        handleLoadStrat(firstDuplicateMatch);
        showSaveNotice(`Вже є у бібліотеці — відкрито «${firstDuplicateMatch.name}»`);
      } else {
        showSaveNotice('Нових тактик для імпорту не знайдено.', 'error', 4000);
      }
      return;
    }

    const combined = [...newlyAdded, ...savedStrats];
    const next =
      combined.length <= MAX_SAVED_STRATS
        ? combined
        : [
            ...combined.filter((s) => s.pinned),
            ...combined.filter((s) => !s.pinned),
          ].slice(0, MAX_SAVED_STRATS);
    const persistRes = persistSavedStrats(next);
    if (!persistRes.ok) {
      showSaveNotice(persistRes.error, 'error', 4500);
      return;
    }

    setSavedStrats(next);
    const toOpen = newlyAdded[0];
    handleLoadStrat(toOpen);

    const parts = [];
    if (newlyAdded.length === 1) {
      parts.push(`Імпортовано і відкрито «${toOpen.name}»`);
    } else {
      parts.push(`Імпортовано: ${newlyAdded.length} · відкрито «${toOpen.name}»`);
    }
    if (duplicateCount > 0) parts.push(`дублікатів пропущено: ${duplicateCount}`);
    if (parsed.invalidCount > 0) parts.push(`невалідних: ${parsed.invalidCount}`);
    showSaveNotice(parts.join(' · '), 'ok', 4200);
  };

  const handleImportInputChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      handleImportJsonFile(file);
    }
  };

  const triggerImportPicker = () => {
    importInputRef.current?.click();
  };

  const handleLibraryDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    libraryDragDepthRef.current += 1;
    setIsLibraryDragOver(true);
  };

  const handleLibraryDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleLibraryDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    libraryDragDepthRef.current = Math.max(0, libraryDragDepthRef.current - 1);
    if (libraryDragDepthRef.current === 0) {
      setIsLibraryDragOver(false);
    }
  };

  const handleLibraryDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    libraryDragDepthRef.current = 0;
    setIsLibraryDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      handleImportJsonFile(file);
    }
  };

  const currentMapStratCount = useMemo(
    () => savedStrats.filter((s) => s.mapKey === mapKey).length,
    [savedStrats, mapKey]
  );

  const importedStratCount = useMemo(
    () => savedStrats.filter((s) => s.source === 'imported').length,
    [savedStrats]
  );

  const effectiveLibraryFilter =
    libraryFilter === 'IMPORTED' && importedStratCount === 0 ? 'ALL' : libraryFilter;

  const filteredLibraryStrats = useMemo(() => {
    const query = librarySearch.trim().toLowerCase();
    const filtered = savedStrats.filter((s) => {
      if (libraryMapScope === 'map' && s.mapKey !== mapKey) return false;
      if (effectiveLibraryFilter === 'T' && s.side !== 'T') return false;
      if (effectiveLibraryFilter === 'CT' && s.side !== 'CT') return false;
      if (effectiveLibraryFilter === 'IMPORTED' && s.source !== 'imported') return false;
      if (query && !String(s.name || '').toLowerCase().includes(query)) return false;
      return true;
    });
    return filtered.sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [savedStrats, libraryMapScope, mapKey, effectiveLibraryFilter, librarySearch]);

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const exportCanvas = document.createElement('canvas');
    const exportSize = Math.max(CANVAS_SIZE, canvas.width || CANVAS_SIZE);
    exportCanvas.width = exportSize;
    exportCanvas.height = exportSize;
    const exportCtx = exportCanvas.getContext('2d');
    if (!exportCtx) return;

    renderBoardCanvas(exportCtx, {
      logicalScale: exportSize / CANVAS_SIZE,
      radarImg,
      visibleElements,
      draftElement: null,
      mapScale: mapConfig.scale,
      activeTool,
      hoverMoveTarget: null,
      snapTarget: null,
      hoveredNuance: null,
      multiLevelCfg,
      currentFloor,
      timestamp: 0,
      includeUiOverlays: false,
    });

    const link = document.createElement('a');
    const cleanName = (stratName.trim() || `${mapKey}_${side}_strat`)
      .replace(/[^a-zA-Z0-9а-яА-ЯіІїЇєЄ_-]/g, '_');
    link.download = `${cleanName}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  };

  const currentToolMeta = TOOLS.find((t) => t.key === activeTool) || TOOLS[0];
  const isCTEval = activeEvalSide === 'CT';
  const scoreBars = [
    { label: 'Баланс Utility', value: evaluation.scores.utilityBalance },
    { label: isCTEval ? 'Покриття і Кросфаєр' : 'Спейсінг і Розміни', value: evaluation.scores.spacingTrades },
    { label: 'Варіативність', value: evaluation.scores.variety },
    { label: isCTEval ? 'Підтримка захисту' : 'Підтримка виходу', value: evaluation.scores.executeSupport },
  ];

  return (
    <div className="tactic-board-stack">
      <section className="panel tactic-panel">
        <div className="panel-header tactic-header">
          <div>
            <h2 className="panel-title">Тактична дошка (Strat Maker)</h2>
            <p className="panel-subtitle">{currentToolMeta.hint}</p>
            <p className="tactic-hotkey-hint mono">
              ПКМ — видалити елемент · V (переміщення), 1–7 (інструменти), T/C (сторона)
            </p>
          </div>

          <div className="tactic-map-pills" role="group" aria-label="Вибір карти">
            {MAPS.map((m) => (
              <button
                key={m.key}
                type="button"
                className={`traj-pill ${mapKey === m.key ? 'active' : ''}`}
                onClick={() => handleSelectMap(m.key)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Single-row Tools Toolbar */}
        <div className="tactic-toolbar">
          <div className="side-switch" role="group" aria-label="Сторона">
            <button
              type="button"
              className={`side-switch-btn side-btn-t ${side === 'T' ? 'active' : ''}`}
              onClick={() => setSide('T')}
              title="Атака (T) — клавіша T"
            >
              Атака (T)
            </button>
            <button
              type="button"
              className={`side-switch-btn side-btn-ct ${side === 'CT' ? 'active' : ''}`}
              onClick={() => setSide('CT')}
              title="Захист (CT) — клавіша C"
            >
              Захист (CT)
            </button>
          </div>

          {multiLevelCfg && (
            <div className="tactic-floor-switch" role="group" aria-label="Поверх карти">
              <button
                type="button"
                className={`tactic-floor-btn ${currentFloor === 'upper' ? 'active' : ''}`}
                onClick={() => setActiveFloor('upper')}
              >
                <span>{multiLevelCfg.upperBadge}</span>
                {floorElementCounts.upper > 0 && (
                  <span className="tactic-floor-cnt mono">{floorElementCounts.upper}</span>
                )}
              </button>
              <button
                type="button"
                className={`tactic-floor-btn ${currentFloor === 'lower' ? 'active' : ''}`}
                onClick={() => setActiveFloor('lower')}
              >
                <span>{multiLevelCfg.lowerBadge}</span>
                {floorElementCounts.lower > 0 && (
                  <span className="tactic-floor-cnt mono">{floorElementCounts.lower}</span>
                )}
              </button>
            </div>
          )}

          <div className="tool-pills">
            {TOOLS.map((tool, index) => (
              <button
                key={tool.key}
                type="button"
                className={`tool-btn tool-${tool.key} ${activeTool === tool.key ? 'active' : ''}`}
                onClick={() => setActiveTool(tool.key)}
                title={`${tool.label} (${index === 0 ? 'V' : index})`}
              >
                <span aria-hidden="true">{tool.icon}</span>
                <span>{tool.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Main 2-column Board: Canvas Left + Real-Time Evaluator Right */}
        <div className="tactic-grid">
          <div className="tactic-canvas-col">
            <div className="tactic-canvas-wrap" ref={canvasWrapRef}>
              {multiLevelCfg && (
                <div
                  className={`radar-floor-badge ${
                    currentFloor === 'lower' ? 'floor-lower' : 'floor-upper'
                  } display-font`}
                >
                  {currentFloor === 'lower' ? multiLevelCfg.lowerBadge : multiLevelCfg.upperBadge}
                </div>
              )}
              <canvas
                ref={canvasRef}
                className="tactic-canvas"
                style={{
                  cursor:
                    activeTool === 'move'
                      ? isDraggingMove
                        ? 'grabbing'
                        : hoverMoveTarget
                          ? 'grab'
                          : 'default'
                      : snapTarget
                        ? 'pointer'
                        : 'crosshair',
                }}
                onMouseDown={handlePointerDown}
                onMouseMove={handlePointerMove}
                onMouseUp={handlePointerUp}
                onMouseLeave={handlePointerLeave}
                onContextMenu={handleContextMenu}
              />
            </div>

            <div className="save-strat-bar">
              <div className="tactic-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleUndo}
                  disabled={elements.length === 0 && undoStack.length === 0}
                  title="Скасувати останню дію (Ctrl+Z)"
                >
                  ↶ Скасувати
                </button>
                <span className="tactic-action-sep" aria-hidden="true" />
                <button
                  type="button"
                  className={`btn btn-ghost btn-sm ${confirmClear ? 'btn-danger-confirm' : 'btn-danger-subtle'}`}
                  onClick={handleClear}
                  disabled={elements.length === 0}
                  title={confirmClear ? 'Натисніть ще раз, щоб очистити дошку (можна повернути через Ctrl+Z)' : 'Очистити карту'}
                >
                  {confirmClear ? 'Підтвердити?' : '✕ Очистити'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleExportPng}
                  disabled={elements.length === 0}
                  title="Зберегти поточну схему як PNG"
                >
                  ⬇ PNG
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleExportCurrentJson}
                  disabled={elements.length === 0}
                  title="Експортувати поточну схему у переносний .json файл"
                >
                  ⬇ JSON
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={triggerImportPicker}
                  title="Імпортувати тактику або пак тактик із .json файлу"
                >
                  ⬆ JSON
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="sr-only"
                  onChange={handleImportInputChange}
                />
              </div>
              <input
                type="text"
                className="input strat-name-input"
                placeholder="Назва тактики (наприклад, Mirage A Split через Connector)"
                value={stratName}
                onChange={(e) => setStratName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSaveStrat(false);
                  }
                }}
              />
              <div className="strat-save-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleSaveStrat(false)}
                  disabled={elements.length === 0}
                  title={loadedStratId ? 'Оновити поточну збережену тактику' : 'Зберегти тактику'}
                >
                  Зберегти тактику
                </button>
                {loadedStratId && (
                  <button
                    type="button"
                    className="btn-save-copy"
                    onClick={() => handleSaveStrat(true)}
                    disabled={elements.length === 0}
                    title="Зберегти як нову окрему копію"
                  >
                    Як копію
                  </button>
                )}
              </div>
              {saveNotice && (
                <span
                  className={`save-notice mono ${saveNotice.tone === 'error' ? 'is-error' : ''}`}
                  role="status"
                  aria-live="polite"
                >
                  {saveNotice.message}
                </span>
              )}
            </div>
          </div>

          {/* Right Panel: TacticEvaluator (pinned top, zero jump!) + Optional Player Role Picker + Nuances + Saved Strats */}
          <aside className="tactic-evaluator-col">
            <div className="evaluator-card">
              <div className="evaluator-score-head">
                <div>
                  <div className="eval-head-meta">
                    <span className="yvt-stat-label">Рейтинг тактики</span>
                    {elements.length > 0 && (
                      <span
                        className={`side-tag side-${(evaluation.detectedSide || side).toLowerCase()} mono`}
                        title={
                          evaluation.isSideAutoDetected
                            ? 'Сторону визначено автоматично за більшістю гравців на карті'
                            : 'Активна сторона панелі'
                        }
                      >
                        {evaluation.isSideAutoDetected ? 'АВТО · ' : ''}
                        {evaluation.detectedSide || side}
                      </span>
                    )}
                  </div>
                  <div
                    className={`eval-status-badge tone-${
                      elements.length === 0 ? 'muted' : evaluation.statusTone
                    }`}
                  >
                    {elements.length === 0 ? 'Порожня схема' : evaluation.status}
                  </div>
                </div>
                <div
                  className={`eval-big-score mono ${
                    elements.length === 0 ? 'muted' : `tone-text-${evaluation.statusTone}`
                  }`}
                >
                  {elements.length === 0 ? '—' : evaluation.overallScore}
                  <small>/100</small>
                </div>
              </div>

              <div className="eval-bars">
                {scoreBars.map((b) => {
                  const isEmptyBoard = elements.length === 0;
                  const tone = isEmptyBoard
                    ? 'empty'
                    : b.value >= 75
                      ? 'good'
                      : b.value >= 50
                        ? 'neutral'
                        : 'danger';
                  return (
                    <div key={b.label} className="skill-bar-item">
                      <div className="skill-bar-top">
                        <span className="skill-bar-label">{b.label}</span>
                        <span
                          className={`skill-bar-score mono ${
                            isEmptyBoard ? 'muted' : `tone-text-${tone}`
                          }`}
                        >
                          {isEmptyBoard ? '—' : b.value}
                        </span>
                      </div>
                      <div className="progress-track">
                        <div
                          className={`progress-fill skill-fill-${tone}`}
                          style={{ width: isEmptyBoard ? '0%' : `${Math.max(4, b.value)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {evaluation.pros.length > 0 && (
                <div className="eval-feedback-group">
                  <span className="eval-feedback-title text-good">Плюси тактики</span>
                  <ul className="eval-list eval-pros">
                    {evaluation.pros.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
              )}

              {evaluation.cons.length > 0 && (
                <div className="eval-feedback-group">
                  <span
                    className={`eval-feedback-title ${
                      elements.length === 0 ? 'muted' : 'text-crimson'
                    }`}
                  >
                    {elements.length === 0 ? 'Як почати' : 'Слабкі місця та ризики'}
                  </span>
                  <ul className="eval-list eval-cons">
                    {evaluation.cons.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {activeTool === 'player' && (
              <div className="evaluator-card role-sidebar-card">
                <span className="role-bar-label">Роль гравця на карті</span>
                <div className="role-presets">
                  {ROLE_PRESETS.map((role) => (
                    <button
                      key={role}
                      type="button"
                      className={`traj-pill ${selectedRole === role ? 'active' : ''}`}
                      onClick={() => setSelectedRole(role)}
                    >
                      {role}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  className="input role-input"
                  placeholder="Своя роль..."
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value.slice(0, 14))}
                />
              </div>
            )}

            {/* Variant A: Monochrome tab switcher below pinned Rating */}
            <div className="tactic-sidebar-tabs" role="tablist" aria-label="Розділи правої панелі">
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === 'nuances'}
                className={`tactic-sidebar-tab ${rightTab === 'nuances' ? 'active' : ''}`}
                onClick={() => setRightTab('nuances')}
              >
                <span>Нюанси карти</span>
                <span className="tactic-floor-cnt mono">{activeSideNuances.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === 'library'}
                className={`tactic-sidebar-tab ${rightTab === 'library' ? 'active' : ''}`}
                onClick={() => {
                  setHoveredNuance(null);
                  setRightTab('library');
                }}
              >
                <span>Бібліотека</span>
                <span className="tactic-floor-cnt mono">{savedStrats.length}</span>
              </button>
            </div>

            {rightTab === 'nuances' ? (
              /* Map-specific tactical nuances & risk zones with interactive canvas pulse highlight */
              <div className="evaluator-card nuances-card">
                <div className="nuances-head">
                  <h3 className="radar-side-title nuances-title">
                    Нюанси карти та зони ризику
                  </h3>
                  <div className="nuances-head-meta">
                    <span
                      className={`side-tag side-${activeNuanceSide.toLowerCase()} mono`}
                      title={
                        activeNuanceSide === 'CT'
                          ? 'Ризики та нюанси для сторони захисту (CT)'
                          : 'Ризики та нюанси для сторони атаки (T)'
                      }
                    >
                      {activeNuanceSide}
                    </span>
                    <span className="pill pill-muted mono">{mapConfig.label}</span>
                  </div>
                </div>

                {evaluation.hasMixedSides && (
                  <div
                    className="nuances-side-switch"
                    role="group"
                    aria-label="Перегляд ризиків за стороною"
                  >
                    <button
                      type="button"
                      className={`nuances-side-btn ${activeNuanceSide === 'T' ? 'active' : ''}`}
                      onClick={() => {
                        setNuanceSideView('T');
                        setNuanceSiteFilter('ALL');
                      }}
                    >
                      <span>Атака (T)</span>
                      <span className="tactic-floor-cnt mono">
                        {evaluation.mapNuancesBySide?.T?.length || 0}
                      </span>
                    </button>
                    <button
                      type="button"
                      className={`nuances-side-btn ${activeNuanceSide === 'CT' ? 'active' : ''}`}
                      onClick={() => {
                        setNuanceSideView('CT');
                        setNuanceSiteFilter('ALL');
                      }}
                    >
                      <span>Захист (CT)</span>
                      <span className="tactic-floor-cnt mono">
                        {evaluation.mapNuancesBySide?.CT?.length || 0}
                      </span>
                    </button>
                  </div>
                )}

                {activeSideNuances.length > 0 && (
                  <div className="nuances-site-filters" role="group" aria-label="Фільтр зон карти">
                    {[
                      { key: 'ALL', label: 'Усі' },
                      { key: 'A', label: 'A' },
                      { key: 'Mid', label: 'Mid' },
                      { key: 'B', label: 'B' },
                    ].map((siteOpt) => {
                      const count = nuanceSiteCounts[siteOpt.key] || 0;
                      const isSelected = effectiveSiteFilter === siteOpt.key;
                      return (
                        <button
                          key={siteOpt.key}
                          type="button"
                          className={`nuance-site-pill mono ${isSelected ? 'active' : ''}`}
                          disabled={siteOpt.key !== 'ALL' && count === 0}
                          onClick={() => setNuanceSiteFilter(siteOpt.key)}
                        >
                          {siteOpt.label} ({count})
                        </button>
                      );
                    })}
                  </div>
                )}

                {visibleNuances.length === 0 ? (
                  <p className="nuances-empty">
                    {elements.length === 0
                      ? activeNuanceSide === 'CT'
                        ? `Розставте опорників, лінії ротації або стоп-смоки на ${mapConfig.label}, щоб виявити AWP-лінії атаки, зони швидких рашів і контр-гру T.`
                        : `Намалюйте маршрути або покладіть смоки на ${mapConfig.label}, щоб виявити AWP-лінії, небезпечні кармани та контр-піки.`
                      : activeNuanceSide === 'CT'
                        ? `Для поточного сетапу захисту (CT) на ${mapConfig.label} відкритих критичних ризиків не виявлено.`
                        : `Для поточного плану атаки (T) на ${mapConfig.label} відкритих критичних зон не виявлено.`}
                  </p>
                ) : (
                  <>
                    <p className="nuances-hint">
                      Наведіть на пункт, щоб підсвітити точну позицію на карті.
                    </p>
                    <div className="nuances-list">
                      {visibleNuances.map((nuance) => {
                        const isActive = hoveredNuance?.id === nuance.id;
                        return (
                          <button
                            key={nuance.id}
                            type="button"
                            className={`nuance-item nuance-${nuance.type} ${isActive ? 'is-active' : ''}`}
                            onMouseEnter={() => {
                              if (multiLevelCfg && nuance.floor && nuance.floor !== currentFloor) {
                                setActiveFloor(nuance.floor);
                              }
                              setHoveredNuance(nuance);
                            }}
                            onMouseLeave={() => setHoveredNuance(null)}
                            onFocus={() => {
                              if (multiLevelCfg && nuance.floor && nuance.floor !== currentFloor) {
                                setActiveFloor(nuance.floor);
                              }
                              setHoveredNuance(nuance);
                            }}
                            onBlur={() => setHoveredNuance(null)}
                          >
                            <div className="nuance-top">
                              <span className="nuance-icon" aria-hidden="true">
                                {nuance.icon}
                              </span>
                              <strong className="nuance-callout">{nuance.callout}</strong>
                              {nuance.site && (
                                <span className="nuance-site-tag mono">
                                  {nuance.site === 'Mid' ? 'MID' : nuance.site}
                                </span>
                              )}
                              {multiLevelCfg && nuance.floor && (
                                <span className="nuance-floor-tag mono">
                                  {nuance.floor === 'lower' ? 'НИЗ' : 'ВЕРХ'}
                                </span>
                              )}
                              <span className={`nuance-badge badge-${nuance.type}`}>
                                {nuance.badge}
                              </span>
                            </div>
                            <span className="nuance-msg">{nuance.message}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            ) : (
              /* Portable Tactics Library (localStorage + JSON Import/Export + Pinning + Drag-and-Drop) */
              <div
                className={`evaluator-card saved-strats-card library-card ${
                  isLibraryDragOver ? 'is-drag-over' : ''
                }`}
                onDragEnter={handleLibraryDragEnter}
                onDragOver={handleLibraryDragOver}
                onDragLeave={handleLibraryDragLeave}
                onDrop={handleLibraryDrop}
              >
                <div className="library-head">
                  <h3 className="radar-side-title nuances-title">Бібліотека тактик</h3>
                  <div className="library-head-actions">
                    <button
                      type="button"
                      className="library-action-btn"
                      onClick={triggerImportPicker}
                      title="Імпортувати одну тактику або пак із .json файлу"
                    >
                      ⬆ Імпорт
                    </button>
                    <button
                      type="button"
                      className="library-action-btn"
                      onClick={handleExportPackJson}
                      disabled={savedStrats.length === 0}
                      title={`Експортувати всю бібліотеку (${savedStrats.length}) одним .json файлом`}
                    >
                      ⬇ Пак
                    </button>
                  </div>
                </div>

                {saveNotice && (
                  <div
                    className={`library-notice mono ${saveNotice.tone === 'error' ? 'is-error' : ''}`}
                    role="status"
                    aria-live="polite"
                  >
                    {saveNotice.message}
                  </div>
                )}

                {savedStrats.length > 0 && (
                  <div className="library-controls">
                    <div className="library-filter-row">
                      <div className="library-scope-switch" role="group" aria-label="Область карт">
                        <button
                          type="button"
                          className={`library-scope-btn mono ${libraryMapScope === 'map' ? 'active' : ''}`}
                          onClick={() => setLibraryMapScope('map')}
                        >
                          {mapConfig.label} ({currentMapStratCount})
                        </button>
                        <button
                          type="button"
                          className={`library-scope-btn mono ${libraryMapScope === 'all' ? 'active' : ''}`}
                          onClick={() => setLibraryMapScope('all')}
                        >
                          Усі ({savedStrats.length})
                        </button>
                      </div>

                      <div className="library-filter-pills" role="group" aria-label="Фільтр сторони та джерела">
                        {[
                          { key: 'ALL', label: 'Усі' },
                          { key: 'T', label: 'T' },
                          { key: 'CT', label: 'CT' },
                          { key: 'IMPORTED', label: 'Імпорт', disabled: importedStratCount === 0 },
                        ].map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            className={`nuance-site-pill mono ${effectiveLibraryFilter === opt.key ? 'active' : ''}`}
                            disabled={Boolean(opt.disabled)}
                            onClick={() => setLibraryFilter(opt.key)}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {savedStrats.length > 5 && (
                      <div className="library-search-wrap">
                        <input
                          type="text"
                          className="input library-search-input"
                          placeholder="Пошук тактики за назвою..."
                          value={librarySearch}
                          onChange={(e) => setLibrarySearch(e.target.value)}
                        />
                        {librarySearch && (
                          <button
                            type="button"
                            className="library-search-clear"
                            onClick={() => setLibrarySearch('')}
                            aria-label="Очистити пошук"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {savedStrats.length === 0 ? (
                  <div className="library-empty-drop">
                    <p className="library-empty-title">Бібліотека порожня</p>
                    <p className="library-empty-hint">
                      Збережіть тактику під картою або перетягніть сюди переносний{' '}
                      <code className="mono">.json</code> файл з іншого ПК.
                    </p>
                    <button
                      type="button"
                      className="library-action-btn"
                      onClick={triggerImportPicker}
                    >
                      ⬆ Вибрати .json файл
                    </button>
                  </div>
                ) : filteredLibraryStrats.length === 0 ? (
                  <div className="library-empty-filter">
                    <p className="nuances-empty">За обраним фільтром тактик немає.</p>
                    <button
                      type="button"
                      className="library-action-btn"
                      onClick={() => {
                        setLibraryMapScope('all');
                        setLibraryFilter('ALL');
                        setLibrarySearch('');
                      }}
                    >
                      Скинути фільтри
                    </button>
                  </div>
                ) : (
                  <div className="saved-strats-list library-list">
                    {filteredLibraryStrats.map((s) => {
                      const isLoaded = loadedStratId === s.id;
                      const isPinned = Boolean(s.pinned);
                      return (
                        <div
                          key={s.id}
                          className={`saved-strat-row ${isLoaded ? 'is-loaded' : ''} ${
                            isPinned ? 'is-pinned' : ''
                          }`}
                        >
                          <button
                            type="button"
                            className={`btn-pin-strat ${isPinned ? 'is-pinned' : ''}`}
                            onClick={() => handleTogglePinStrat(s.id)}
                            title={isPinned ? 'Відкріпити тактику' : 'Закріпити вгорі списку'}
                            aria-label={
                              isPinned ? `Відкріпити ${s.name}` : `Закріпити ${s.name}`
                            }
                            aria-pressed={isPinned}
                          >
                            {isPinned ? '★' : '☆'}
                          </button>
                          <button
                            type="button"
                            className="saved-strat-load"
                            onClick={() => handleLoadStrat(s)}
                            title={`Відкрити «${s.name}» (${MAP_RADAR_CONFIG[s.mapKey]?.label || s.mapKey} · ${s.side})`}
                          >
                            <span className={`side-tag side-${s.side.toLowerCase()}`}>{s.side}</span>
                            <span className="saved-strat-name">{s.name}</span>
                            {s.source === 'imported' && (
                              <span className="strat-import-tag mono" title="Імпортована з JSON">
                                IMP
                              </span>
                            )}
                            <span className="saved-strat-meta mono">
                              {MAP_RADAR_CONFIG[s.mapKey]?.label || s.mapKey} · {s.score}
                            </span>
                          </button>
                          <button
                            type="button"
                            className="btn-icon-strat"
                            onClick={() => handleExportSingleStratJson(s)}
                            title={`Експортувати «${s.name}» у .json`}
                            aria-label={`Експортувати тактику ${s.name} у JSON`}
                          >
                            ⬇
                          </button>
                          <button
                            type="button"
                            className={`btn-del-strat ${confirmDeleteStratId === s.id ? 'is-confirming' : ''}`}
                            onClick={() => handleDeleteStrat(s.id)}
                            title={confirmDeleteStratId === s.id ? 'Підтвердити видалення тактики' : 'Видалити тактику'}
                            aria-label={confirmDeleteStratId === s.id ? `Підтвердити видалення ${s.name}` : `Видалити тактику ${s.name}`}
                          >
                            {confirmDeleteStratId === s.id ? 'Так?' : '✕'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {savedStrats.length > 0 && (
                  <p className="library-drop-hint mono">
                    {isLibraryDragOver
                      ? 'Відпустіть .json файл, щоб імпортувати та відкрити'
                      : 'Перетягніть .json файл сюди для миттєвого імпорту'}
                  </p>
                )}
              </div>
            )}
          </aside>
        </div>
      </section>
    </div>
  );
}
