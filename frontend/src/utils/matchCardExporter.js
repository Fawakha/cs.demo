import { MAP_RADAR_CONFIG } from '../components/RadarMap.jsx';

const CARD_W = 1200;
const CARD_H = 630;

function normalizeMapKey(mapName) {
  if (!mapName) return '';
  return mapName.trim().toLowerCase().replace(/^maps[\\/]/, '').replace(/\.bsp$/, '');
}

function loadImageSafe(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function getToneHex(val, goodMin, warnMin) {
  if (val >= goodMin) return '#10B981';
  if (val >= warnMin) return '#F59E0B';
  return '#FF2A44';
}

function pickMatchHighlights(data) {
  const summary = data.summary || {};
  const personal = data.personalAnalysis || {};
  const adv = data.advancedAnalytics || {};
  const mk = personal.multiKillRounds || {};
  const preAim = adv.mechanicsBreakdown?.avgPreAimDegrees ?? 0;
  const preAimSamples = adv.mechanicsBreakdown?.preAimSamples ?? 0;
  const kastPct = adv.gameSenseAnalytics?.kastPercent ?? 0;

  const candidates = [];

  if ((personal.clutchesWon ?? 0) > 0) {
    candidates.push({
      priority: 100 + personal.clutchesWon * 10,
      badge: 'CLUTCH',
      text: `Виграв ${personal.clutchesWon} із ${personal.clutchesAttempted || personal.clutchesWon} клатчів (1vX)`,
      color: '#10B981',
    });
  }

  if ((mk.total ?? 0) >= 2) {
    const breakdown = [
      mk.fiveKills ? `${mk.fiveKills}×ACE` : null,
      mk.fourKills ? `${mk.fourKills}×4K` : null,
      mk.threeKills ? `${mk.threeKills}×3K` : null,
      mk.twoKills ? `${mk.twoKills}×2K` : null,
    ]
      .filter(Boolean)
      .slice(0, 2)
      .join(' · ');
    candidates.push({
      priority: 92 + mk.total * 4,
      badge: 'MULTIKILL',
      text: `${mk.total} мультікіл-раундів${breakdown ? ` (${breakdown})` : ''}`,
      color: '#F59E0B',
    });
  }

  if ((personal.counterStrafeAccuracyPercent ?? 0) >= 75) {
    candidates.push({
      priority: 86,
      badge: 'MECHANICS',
      text: `Чистий Counter-Strafe ${personal.counterStrafeAccuracyPercent.toFixed(1)}%`,
      color: '#38BDF8',
    });
  }

  if (preAimSamples > 0 && preAim > 0 && preAim <= 9.5) {
    candidates.push({
      priority: 84,
      badge: 'PRE-AIM',
      text: `Середній кут наведення ${preAim.toFixed(1)}°`,
      color: '#10B981',
    });
  }

  if ((summary.openKills ?? 0) >= 3 && (summary.openDuelsWinrate ?? 0) >= 55) {
    candidates.push({
      priority: 82,
      badge: 'ENTRY',
      text: `Open Duels +${summary.openKills} / -${summary.openDeaths ?? 0} (${summary.openDuelsWinrate.toFixed(0)}%)`,
      color: '#10B981',
    });
  }

  if ((summary.utilityDamage ?? 0) >= 160 || (summary.enemiesFlashed ?? 0) >= 8) {
    candidates.push({
      priority: 76,
      badge: 'UTILITY',
      text: `${summary.utilityDamage ?? 0} Utility DMG · ${summary.enemiesFlashed ?? 0} засліплених ворогів`,
      color: '#F59E0B',
    });
  }

  if ((summary.headshotPercentage ?? 0) >= 50) {
    candidates.push({
      priority: 72,
      badge: 'PRECISION',
      text: `${summary.headshotPercentage.toFixed(1)}% Headshots (${summary.headshots ?? 0} HS)`,
      color: '#FF2A44',
    });
  }

  if (kastPct >= 72) {
    candidates.push({
      priority: 70,
      badge: 'IMPACT',
      text: `Стабільний KAST ${kastPct.toFixed(1)}% по всьому матчу`,
      color: '#10B981',
    });
  }

  if (candidates.length < 3) {
    const topWep = (data.topWeapons || [])[0];
    if (topWep) {
      candidates.push({
        priority: 40,
        badge: 'TOP GUN',
        text: `${topWep.weapon}: ${topWep.kills} фрагів (${topWep.headshotPercentage?.toFixed(0) ?? 0}% HS)`,
        color: '#38BDF8',
      });
    }
    candidates.push({
      priority: 30,
      badge: 'DAMAGE',
      text: `Загальний урон: ${(summary.totalDamage ?? 0).toLocaleString('en-US')} HP за ${data.totalRounds ?? 0} раундів`,
      color: '#9AA4B6',
    });
    candidates.push({
      priority: 20,
      badge: 'TRADES',
      text: `${summary.tradeKills ?? 0} розмінних фрагів · ${summary.assists ?? 0} асистів`,
      color: '#9AA4B6',
    });
  }

  return candidates.sort((a, b) => b.priority - a.priority).slice(0, 3);
}

function drawMiniSkillPentagon(ctx, cx, cy, maxR, skill, kastPct) {
  const clamp = (v) => Math.max(0, Math.min(100, Number(v) || 0));
  const axes = [
    { label: 'AIM', val: clamp(skill.aimScore), angle: -90, dx: 0, dy: -16, align: 'center' },
    { label: 'POS', val: clamp(skill.positioningScore), angle: -18, dx: 12, dy: -2, align: 'left' },
    { label: 'UTIL', val: clamp(skill.utilityScore), angle: 54, dx: 10, dy: 14, align: 'left' },
    { label: 'IMP', val: clamp(skill.impactScore), angle: 126, dx: -10, dy: 14, align: 'right' },
    { label: 'KAST', val: clamp(kastPct), angle: 198, dx: -12, dy: -2, align: 'right' },
  ];

  const polar = (deg, r) => {
    const rad = (deg * Math.PI) / 180;
    return { x: cx + Math.cos(rad) * r, y: cy + Math.sin(rad) * r };
  };

  // Concentric rings
  [25, 50, 75, 100].forEach((lvl) => {
    const r = (lvl / 100) * maxR;
    ctx.beginPath();
    axes.forEach((a, i) => {
      const p = polar(a.angle, r);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    if (lvl === 100) {
      ctx.fillStyle = 'rgba(8, 9, 13, 0.55)';
      ctx.fill();
    }
    ctx.strokeStyle = lvl === 100 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.07)';
    ctx.lineWidth = lvl === 100 ? 1.5 : 1;
    ctx.stroke();
  });

  // Spokes
  axes.forEach((a) => {
    const out = polar(a.angle, maxR);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(out.x, out.y);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  // Data polygon
  const pts = axes.map((a) => polar(a.angle, (Math.max(8, a.val) / 100) * maxR));
  ctx.save();
  ctx.beginPath();
  pts.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 42, 68, 0.28)';
  ctx.fill();
  ctx.shadowColor = 'rgba(255, 42, 68, 0.75)';
  ctx.shadowBlur = 14;
  ctx.strokeStyle = '#FF2A44';
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.restore();

  // Vertices
  pts.forEach((p) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#FF2A44';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
  });

  // Labels & scores
  axes.forEach((a) => {
    const out = polar(a.angle, maxR);
    const lx = out.x + a.dx;
    const ly = out.y + a.dy;
    ctx.textAlign = a.align;
    ctx.textBaseline = 'middle';
    ctx.font = '700 12px "Chakra Petch", "Segoe UI", sans-serif';
    ctx.fillStyle = '#9AA4B6';
    ctx.fillText(a.label, lx, ly - 7);

    ctx.font = '700 16px "Chakra Petch", "Segoe UI", sans-serif';
    ctx.fillStyle = getToneHex(a.val, 75, 55);
    ctx.fillText(`${Math.round(a.val)}`, lx, ly + 10);
  });

  const ovr = Math.round(axes.reduce((s, a) => s + a.val, 0) / axes.length);
  return ovr;
}

export async function exportMatchCardPng(data) {
  if (!data) return;

  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if web fonts are unavailable
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const summary = data.summary || {};
  const personal = data.personalAnalysis || {};
  const skill = personal.skillProfile || {};
  const adv = data.advancedAnalytics || {};
  const kastPct = adv.gameSenseAnalytics?.kastPercent ?? 0;

  const teamScore = data.teamScore ?? 0;
  const oppScore = data.opponentScore ?? 0;
  const isWin = teamScore > oppScore;
  const isDraw = teamScore === oppScore;
  const statusLabel = isDraw ? 'DRAW' : isWin ? 'VICTORY' : 'DEFEAT';
  const statusAccent = isDraw ? '#F59E0B' : isWin ? '#10B981' : '#FF2A44';

  const mapKey = normalizeMapKey(data.mapName);
  const mapConfig = MAP_RADAR_CONFIG[mapKey] || null;
  const mapLabel = mapConfig ? mapConfig.label : data.mapName || 'Unknown';
  const radarImg = mapConfig ? await loadImageSafe(`/radars/${mapKey}.png`) : null;

  // 1. Base dark tactical graphite background
  const bgGrad = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  bgGrad.addColorStop(0, '#08090D');
  bgGrad.addColorStop(0.55, '#0F121A');
  bgGrad.addColorStop(1, '#140B10');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Subtle darkened radar backdrop watermark
  if (radarImg) {
    ctx.save();
    ctx.globalAlpha = 0.16;
    const size = 760;
    ctx.drawImage(radarImg, CARD_W - size + 90, -65, size, size);
    ctx.restore();
  }

  // Atmospheric radial glow (crimson left, status accent center-right)
  const crimsonGlow = ctx.createRadialGradient(140, 80, 20, 140, 80, 520);
  crimsonGlow.addColorStop(0, 'rgba(255, 42, 68, 0.22)');
  crimsonGlow.addColorStop(1, 'rgba(255, 42, 68, 0)');
  ctx.fillStyle = crimsonGlow;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const sideGlow = ctx.createRadialGradient(980, 320, 20, 980, 320, 420);
  sideGlow.addColorStop(0, isWin ? 'rgba(16, 185, 129, 0.14)' : 'rgba(255, 42, 68, 0.14)');
  sideGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sideGlow;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Outer frame border & top crimson accent strip
  roundRectPath(ctx, 18, 18, CARD_W - 36, CARD_H - 36, 18);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const topBarGrad = ctx.createLinearGradient(36, 18, 460, 18);
  topBarGrad.addColorStop(0, '#FF2A44');
  topBarGrad.addColorStop(1, 'rgba(255, 42, 68, 0)');
  ctx.fillStyle = topBarGrad;
  ctx.fillRect(36, 18, 420, 3);

  // 2. Top Header: CS2DemoPulse Brand + Map Tag
  const bx = 48;
  const by = 46;
  // Pulse mark
  roundRectPath(ctx, bx, by, 38, 38, 10);
  ctx.fillStyle = 'rgba(255, 42, 68, 0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 42, 68, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = '#FF2A44';
  ctx.fillRect(bx + 9, by + 20, 4, 10);
  ctx.fillRect(bx + 17, by + 10, 4, 20);
  ctx.fillRect(bx + 25, by + 15, 4, 15);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '700 24px "Chakra Petch", "Segoe UI", sans-serif';
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText('CS2', bx + 50, by + 19);
  const cs2W = ctx.measureText('CS2').width;
  ctx.fillStyle = '#FF2A44';
  ctx.fillText('DemoPulse', bx + 50 + cs2W, by + 19);

  // Right header tag
  ctx.textAlign = 'right';
  ctx.font = '600 13px "JetBrains Mono", Consolas, monospace';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(`MATCH REPORT · ${(data.totalRounds ?? 0)} ROUNDS`, CARD_W - 48, by + 19);

  // Divider line
  ctx.beginPath();
  ctx.moveTo(48, 102);
  ctx.lineTo(CARD_W - 48, 102);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // 3. Left Main Panel: Victory/Defeat, Score, Map, Player Identity
  // Status pill
  roundRectPath(ctx, 48, 126, 134, 32, 999);
  ctx.fillStyle = isWin ? 'rgba(16, 185, 129, 0.18)' : isDraw ? 'rgba(245, 158, 11, 0.18)' : 'rgba(255, 42, 68, 0.2)';
  ctx.fill();
  ctx.strokeStyle = statusAccent;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '700 14px "Chakra Petch", "Segoe UI", sans-serif';
  ctx.fillStyle = statusAccent;
  ctx.fillText(statusLabel, 48 + 67, 142);

  // Map pill next to status
  roundRectPath(ctx, 194, 126, 195, 32, 999);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '700 14px "Chakra Petch", "Segoe UI", sans-serif';
  ctx.fillStyle = '#E2E8F0';
  ctx.fillText(`${mapLabel.toUpperCase()} · ${mapKey || 'CS2'}`, 194 + 97.5, 142);

  // Score Display
  ctx.textAlign = 'left';
  ctx.font = '700 84px "Chakra Petch", "Segoe UI", sans-serif';
  ctx.fillStyle = statusAccent;
  const s1 = String(teamScore);
  ctx.fillText(s1, 48, 224);
  const w1 = ctx.measureText(s1).width;

  ctx.fillStyle = '#64748B';
  ctx.fillText(' : ', 48 + w1, 219);
  const wColon = ctx.measureText(' : ').width;

  ctx.fillStyle = '#E2E8F0';
  ctx.fillText(String(oppScore), 48 + w1 + wColon, 224);

  // Player Identity Card
  roundRectPath(ctx, 48, 276, 650, 74, 14);
  ctx.fillStyle = 'rgba(16, 18, 25, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Avatar monogram
  roundRectPath(ctx, 62, 290, 46, 46, 10);
  const avGrad = ctx.createLinearGradient(62, 290, 108, 336);
  avGrad.addColorStop(0, '#FF2A44');
  avGrad.addColorStop(1, '#9F1239');
  ctx.fillStyle = avGrad;
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.font = '700 20px "Chakra Petch", "Segoe UI", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText((data.playerName || 'CS').slice(0, 2).toUpperCase(), 85, 314);

  ctx.textAlign = 'left';
  ctx.font = '700 26px "Chakra Petch", "Segoe UI", sans-serif';
  ctx.fillStyle = '#F8FAFC';
  const truncName = (data.playerName || 'Player').length > 22
    ? `${data.playerName.slice(0, 21)}…`
    : (data.playerName || 'Player');
  ctx.fillText(truncName, 122, 306);

  ctx.font = '500 13px "JetBrains Mono", Consolas, monospace';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(`STEAMID ${data.steamId || '—'}  ·  K/D/A ${summary.kills ?? 0} / ${summary.deaths ?? 0} / ${summary.assists ?? 0}`, 122, 330);

  // 4. Four Key Metric Tiles (K/D, ADR, KAST%, HS%)
  const kd = summary.kdRatio ?? 0;
  const adr = summary.adr ?? 0;
  const hs = summary.headshotPercentage ?? 0;

  const tiles = [
    {
      label: 'K / D',
      val: kd.toFixed(2),
      sub: `${summary.kills ?? 0}K / ${summary.deaths ?? 0}D`,
      color: getToneHex(kd, 1.15, 0.95),
    },
    {
      label: 'ADR',
      val: adr.toFixed(1),
      sub: `${summary.totalDamage ?? 0} DMG`,
      color: getToneHex(adr, 85, 68),
    },
    {
      label: 'KAST%',
      val: `${kastPct.toFixed(1)}%`,
      sub: `${adv.gameSenseAnalytics?.kastRounds ?? 0}/${data.totalRounds ?? 0} r.`,
      color: getToneHex(kastPct, 72, 60),
    },
    {
      label: 'HS%',
      val: `${hs.toFixed(0)}%`,
      sub: `${summary.headshots ?? 0} Headshots`,
      color: getToneHex(hs, 50, 36),
    },
  ];

  const tileW = 152;
  const tileGap = 14;
  tiles.forEach((t, idx) => {
    const tx = 48 + idx * (tileW + tileGap);
    const ty = 370;
    roundRectPath(ctx, tx, ty, tileW, 102, 12);
    ctx.fillStyle = 'rgba(23, 27, 38, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Accent top bar
    ctx.fillStyle = t.color;
    ctx.fillRect(tx + 14, ty, 36, 3);

    ctx.textAlign = 'left';
    ctx.font = '700 12px "Chakra Petch", "Segoe UI", sans-serif';
    ctx.fillStyle = '#9AA4B6';
    ctx.fillText(t.label, tx + 14, ty + 24);

    ctx.font = '700 32px "Chakra Petch", "Segoe UI", sans-serif';
    ctx.fillStyle = t.color;
    ctx.fillText(t.val, tx + 14, ty + 58);

    ctx.font = '500 12px "JetBrains Mono", Consolas, monospace';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(t.sub, tx + 14, ty + 84);
  });

  // 5. Right Panel: Mini Skill Pentagon + OVR Score
  const rx = 736;
  const ry = 124;
  const rw = 416;
  const rh = 348;
  roundRectPath(ctx, rx, ry, rw, rh, 16);
  ctx.fillStyle = 'rgba(16, 18, 25, 0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = '700 16px "Chakra Petch", "Segoe UI", sans-serif';
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText('SKILL PROFILE', rx + 22, ry + 30);

  const ovr = drawMiniSkillPentagon(ctx, rx + rw / 2, ry + 194, 96, skill, kastPct);

  // OVR pill top-right of pentagon card
  roundRectPath(ctx, rx + rw - 102, ry + 16, 80, 28, 8);
  ctx.fillStyle = 'rgba(23, 27, 38, 0.95)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '700 13px "Chakra Petch", "Segoe UI", sans-serif';
  ctx.fillStyle = '#9AA4B6';
  ctx.fillText('OVR', rx + rw - 76, ry + 30);
  ctx.fillStyle = getToneHex(ovr, 75, 55);
  ctx.font = '700 16px "Chakra Petch", "Segoe UI", sans-serif';
  ctx.fillText(String(ovr), rx + rw - 42, ry + 30);

  // 6. Bottom Highlights Strip (3 Match Achievements)
  const highlights = pickMatchHighlights(data);
  const hlY = 496;
  const hlH = 88;
  const hlGap = 16;
  const hlW = (CARD_W - 96 - hlGap * 2) / 3;

  highlights.forEach((h, idx) => {
    const hx = 48 + idx * (hlW + hlGap);
    roundRectPath(ctx, hx, hlY, hlW, hlH, 12);
    ctx.fillStyle = 'rgba(16, 18, 25, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Left color bar
    ctx.fillStyle = h.color;
    ctx.fillRect(hx, hlY + 14, 3.5, hlH - 28);

    ctx.textAlign = 'left';
    ctx.font = '700 11px "JetBrains Mono", Consolas, monospace';
    ctx.fillStyle = h.color;
    ctx.fillText(h.badge, hx + 16, hlY + 26);

    ctx.font = '600 15px "Inter", "Segoe UI", sans-serif';
    ctx.fillStyle = '#F1F5F9';
    const maxChars = 34;
    const text = h.text.length > maxChars ? `${h.text.slice(0, maxChars - 1)}…` : h.text;
    ctx.fillText(text, hx + 16, hlY + 54);
  });

  // 7. Download PNG
  const safeMap = (mapKey || 'cs2').replace(/[^a-z0-9_-]/gi, '');
  const fileName = `CS2DemoPulse_${safeMap}_${teamScore}-${oppScore}.png`;
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = fileName;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
