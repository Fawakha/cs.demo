import { getMapTacticsForSide } from '../data/mapTacticsData.js';

function distPx(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function closestPointOnSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-4) return { x: x1, y: y1 };
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return { x: x1 + t * dx, y: y1 + t * dy };
}

function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const proj = closestPointOnSegment(px, py, x1, y1, x2, y2);
  return Math.hypot(px - proj.x, py - proj.y);
}

// True geometric segment-circle intersection: does smoke at (cx, cy, radius) block line of sight (ax, ay) -> (bx, by)?
function segmentIntersectsCircle(ax, ay, bx, by, cx, cy, radius) {
  return pointToSegmentDist(cx, cy, ax, ay, bx, by) <= radius;
}

function getElementFloor(el) {
  return el?.floor === 'lower' ? 'lower' : 'upper';
}

function inferElementSide(el) {
  if (!el) return null;
  if (el.side === 'CT' || el.side === 'T') return el.side;
  if (el.kind === 'pen') return el.color === '#38BDF8' ? 'CT' : 'T';
  return null;
}

function ccw(ax, ay, bx, by, cx, cy) {
  return (cy - ay) * (bx - ax) > (by - ay) * (cx - ax);
}

function segmentsIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
  return (
    ccw(x1, y1, x3, y3, x4, y4) !== ccw(x2, y2, x3, y3, x4, y4) &&
    ccw(x1, y1, x2, y2, x3, y3) !== ccw(x1, y1, x2, y2, x4, y4)
  );
}

function segmentToSegmentDist(x1, y1, x2, y2, x3, y3, x4, y4) {
  if (segmentsIntersect(x1, y1, x2, y2, x3, y3, x4, y4)) return 0;
  return Math.min(
    pointToSegmentDist(x1, y1, x3, y3, x4, y4),
    pointToSegmentDist(x2, y2, x3, y3, x4, y4),
    pointToSegmentDist(x3, y3, x1, y1, x2, y2),
    pointToSegmentDist(x4, y4, x1, y1, x2, y2)
  );
}

function angleDiffDeg(a, b) {
  const diff = Math.abs((((b - a) % 360) + 540) % 360 - 180);
  return diff;
}

function segmentAngleDeg(a, b) {
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
}

// Backwards-compatible polyline point extractor (supports new `points` and legacy `x1/y1/x2/y2` or `startX/endX`)
export function getArrowPoints(arrow) {
  if (!arrow) return [];
  if (Array.isArray(arrow.points) && arrow.points.length >= 2) {
    return arrow.points;
  }
  const sx = arrow.startX ?? arrow.x1;
  const sy = arrow.startY ?? arrow.y1;
  const ex = arrow.endX ?? arrow.x2;
  const ey = arrow.endY ?? arrow.y2;
  if (sx != null && sy != null && ex != null && ey != null) {
    return [
      { x: sx, y: sy },
      { x: ex, y: ey },
    ];
  }
  return [];
}

function getArrowSegments(arrow) {
  const pts = getArrowPoints(arrow);
  const segs = [];
  for (let i = 0; i < pts.length - 1; i++) {
    segs.push({
      x1: pts[i].x,
      y1: pts[i].y,
      x2: pts[i + 1].x,
      y2: pts[i + 1].y,
      stageIndex: i,
      isLastStage: i === pts.length - 2,
    });
  }
  return segs;
}

function evaluateMapNuances({
  mapKey,
  mapScale = 5.0,
  effectiveSide = 'T',
  players,
  arrows,
  strokes,
  smokes,
  flashes,
  molotovs,
  hes,
}) {
  const sideData = getMapTacticsForSide(mapKey, effectiveSide);
  if (!sideData) return [];

  const isCT = effectiveSide === 'CT';
  const smokeRadiusPx = Math.max(24, 144 / Math.max(mapScale, 2));

  // Build floor-tagged geometric activity segments from EVERY segment of every polyline arrow, pen strokes, and players
  const activitySegments = [];
  for (const a of arrows) {
    const fl = getElementFloor(a);
    for (const seg of getArrowSegments(a)) {
      activitySegments.push({ ...seg, floor: fl });
    }
  }
  for (const s of strokes) {
    const fl = getElementFloor(s);
    const pts = s.points || [];
    for (let i = 0; i < pts.length - 1; i++) {
      activitySegments.push({
        x1: pts[i].x,
        y1: pts[i].y,
        x2: pts[i + 1].x,
        y2: pts[i + 1].y,
        floor: fl,
      });
    }
  }
  for (const p of players) {
    activitySegments.push({ x1: p.x, y1: p.y, x2: p.x, y2: p.y, floor: getElementFloor(p) });
  }

  const hasActivityNearPoint = (px, py, radiusPx, floor) =>
    activitySegments.some(
      (seg) => seg.floor === floor && pointToSegmentDist(px, py, seg.x1, seg.y1, seg.x2, seg.y2) <= radiusPx
    );

  const nuances = [];
  const clearNades = [...molotovs, ...hes];

  // 1. Open Sniper / AWP Sightlines — symmetric for BOTH T (CT AWP lines) and CT (T AWP / early-peek lines)!
  // A smoke counts as blocking ONLY when its radius intersects the actual line of sight (vantage -> exposed point).
  if (activitySegments.length > 0) {
    for (const line of sideData.sniperLines || []) {
      const lineFloor = line.floor === 'lower' ? 'lower' : 'upper';
      const floorSmokes = smokes.filter((g) => getElementFloor(g) === lineFloor);
      const floorFlashes = flashes.filter((g) => getElementFloor(g) === lineFloor);

      // Collect exposed route/position points that fall inside this sniper's firing zone or cross the sightline corridor
      const exposedPoints = [];
      for (const seg of activitySegments) {
        if (seg.floor !== lineFloor) continue;
        const nearZone = pointToSegmentDist(line.zoneX, line.zoneY, seg.x1, seg.y1, seg.x2, seg.y2) <= line.radius;
        const crossesSightline =
          segmentToSegmentDist(seg.x1, seg.y1, seg.x2, seg.y2, line.x, line.y, line.zoneX, line.zoneY) <=
          line.radius * 0.55;
        if (!nearZone && !crossesSightline) continue;

        const closestToZone = closestPointOnSegment(line.zoneX, line.zoneY, seg.x1, seg.y1, seg.x2, seg.y2);
        exposedPoints.push(closestToZone);
      }

      if (exposedPoints.length === 0) continue;

      // Smoke blocks the sniper ONLY if every exposed contact point has its sightline (vantage -> point) cut by a smoke circle
      const blockedBySmoke =
        floorSmokes.length > 0 &&
        exposedPoints.every((expPt) =>
          floorSmokes.some((g) =>
            segmentIntersectsCircle(line.x, line.y, expPt.x, expPt.y, g.x2, g.y2, smokeRadiusPx * 1.08)
          )
        );

      const suppressedByFlash = floorFlashes.some((g) => {
        const distToVantage = Math.hypot(g.x2 - line.x, g.y2 - line.y);
        const distToZone = Math.hypot(g.x2 - line.zoneX, g.y2 - line.zoneY);
        return distToVantage <= 115 || distToZone <= 105;
      });

      if (!blockedBySmoke && !suppressedByFlash) {
        nuances.push({
          id: line.id,
          type: 'sniper',
          side: effectiveSide,
          site: line.site || 'Mid',
          floor: lineFloor,
          icon: '👁',
          badge: isCT ? 'Лінія T AWP' : 'Ризик піку',
          callout: line.name,
          x: line.x,
          y: line.y,
          zoneX: line.zoneX,
          zoneY: line.zoneY,
          radius: line.radius,
          message: line.warning,
          severity: 'high',
        });
      }
    }

    // 2. Unchecked Rat Spots (T) / Fast Rush & Flank Vulnerabilities (CT) — same floor only!
    for (const spot of sideData.ratSpots || []) {
      const spotFloor = spot.floor === 'lower' ? 'lower' : 'upper';
      const nearSpot = hasActivityNearPoint(spot.x, spot.y, spot.radius + (isCT ? 50 : 45), spotFloor);
      const insideWatchedZone =
        spot.watchX != null &&
        spot.watchY != null &&
        hasActivityNearPoint(spot.watchX, spot.watchY, spot.watchRadius || spot.radius + 60, spotFloor);

      if (!nearSpot && !insideWatchedZone) continue;

      const clearedByDamageNade = clearNades.some(
        (g) => getElementFloor(g) === spotFloor && Math.hypot(g.x2 - spot.x, g.y2 - spot.y) <= spot.radius + (isCT ? 32 : 26)
      );
      const clearedByFlash = flashes.some(
        (g) => getElementFloor(g) === spotFloor && Math.hypot(g.x2 - spot.x, g.y2 - spot.y) <= spot.radius + 55
      );
      const clearedByStopSmoke =
        Boolean(spot.allowSmoke) &&
        smokes.some(
          (g) => getElementFloor(g) === spotFloor && Math.hypot(g.x2 - spot.x, g.y2 - spot.y) <= spot.radius + 32
        );

      if (!clearedByDamageNade && !clearedByFlash && !clearedByStopSmoke) {
        nuances.push({
          id: spot.id,
          type: 'rat',
          side: effectiveSide,
          site: spot.site || 'Mid',
          floor: spotFloor,
          icon: '🔥',
          badge: isCT ? (spot.allowSmoke ? 'Стоп-утиліті' : 'Ризик флангу') : 'Потрібен молік',
          callout: spot.name,
          x: spot.x,
          y: spot.y,
          radius: spot.radius,
          message: spot.warning,
          severity: 'medium',
        });
      }
    }
  }

  // 3. Side-specific Smoke Counter-Play Nuances (T execute smokes vs CT defensive/retake smokes)
  for (const sn of sideData.smokeNuances || []) {
    const snFloor = sn.floor === 'lower' ? 'lower' : 'upper';
    const smokeMatched = smokes.some(
      (g) =>
        getElementFloor(g) === snFloor &&
        Math.hypot(g.x2 - sn.x, g.y2 - sn.y) <= Math.max(sn.triggerRadius || 64, 64)
    );
    if (smokeMatched) {
      nuances.push({
        id: sn.id,
        type: 'smoke',
        side: effectiveSide,
        site: sn.site || 'Mid',
        floor: snFloor,
        icon: '🛡',
        badge: isCT ? 'Контр-гра T' : 'Нюанс смоку',
        callout: sn.name,
        x: sn.x,
        y: sn.y,
        radius: sn.triggerRadius || 64,
        message: sn.warning,
        severity: 'info',
      });
    }
  }

  const order = { sniper: 0, rat: 1, smoke: 2 };
  nuances.sort((a, b) => (order[a.type] ?? 9) - (order[b.type] ?? 9));
  return nuances.slice(0, 10);
}

export function evaluateTactic({ elements = [], side = 'T', mapScale = 5.0, mapKey = 'de_mirage' }) {
  const players = elements.filter((el) => el.kind === 'player');
  const arrows = elements.filter((el) => el.kind === 'arrow' || el.type === 'arrow');
  const strokes = elements.filter((el) => el.kind === 'pen');
  const grenades = elements.filter((el) => el.kind === 'grenade');

  // Auto-detect tactic side by majority of placed players (CT vs T), falling back to toolbar side
  const ctPlayerCount = players.filter((p) => p.side === 'CT').length;
  const tPlayerCount = players.filter((p) => p.side === 'T').length;
  const isSideAutoDetected = ctPlayerCount !== tPlayerCount;
  const effectiveSide =
    ctPlayerCount > tPlayerCount ? 'CT' : tPlayerCount > ctPlayerCount ? 'T' : side;
  const isCT = effectiveSide === 'CT';

  const smokes = grenades.filter((g) => g.nadeType === 'smoke');
  const flashes = grenades.filter((g) => g.nadeType === 'flash');
  const molotovs = grenades.filter((g) => g.nadeType === 'molotov');
  const hes = grenades.filter((g) => g.nadeType === 'he');

  const hasTElements = elements.some((el) => inferElementSide(el) === 'T');
  const hasCTElements = elements.some((el) => inferElementSide(el) === 'CT');
  const hasMixedSides = hasTElements && hasCTElements;

  const isEmpty = elements.length === 0;
  if (isEmpty) {
    return {
      overallScore: 0,
      status: 'Порожня дошка',
      statusTone: 'muted',
      detectedSide: effectiveSide,
      isSideAutoDetected: false,
      hasMixedSides: false,
      scores: {
        utilityBalance: 0,
        spacingTrades: 0,
        variety: 0,
        executeSupport: 0,
      },
      pros: [],
      cons: ['Додайте гравців, стрілки руху та гранати на карту, щоб отримати автоматичну оцінку тактики.'],
      mapNuances: [],
      mapNuancesBySide: { T: [], CT: [] },
    };
  }

  const pros = [];
  const cons = [];

  // 1. Utility Balance (0-100) — tailored to CT (stop-push + retake) vs T (execute + isolation)
  let utilityScore = 20;
  const totalNades = grenades.length;
  if (totalNades === 0) {
    utilityScore = 15;
    cons.push(
      isCT
        ? 'Відсутній захисний utility — без стоп-смоків, моліків чи флешок важко зупинити швидкий вихід і провести ретейк.'
        : '«Сухий вихід» без жодної гранати — захист легко прийме атаку без димів та флешок.'
    );
  } else {
    if (smokes.length >= 1 && smokes.length <= 3) {
      utilityScore += 32;
      pros.push(
        isCT
          ? `Є захисні дими (${smokes.length} Smoke) для гальмування таймінгів атаки або ретейку.`
          : `Оптимальна кількість димів (${smokes.length}) для відрізання ключових позицій.`
      );
    } else if (smokes.length >= 4) {
      utilityScore += 14;
      cons.push(
        isCT
          ? `Забагато ранніх димів одразу (${smokes.length}) — залишитесь без смоків на пізній вихід чи дефʼюз.`
          : `Перевитрата димів (${smokes.length} смоків одразу) — залишиться мало utility на пост-плент.`
      );
    } else {
      cons.push(
        isCT
          ? 'Додайте хоча б 1–2 смоки для перекриття ключових проходів або ретейку.'
          : 'Немає жодного смоку для ізоляції снайпера або перекриття ротацій.'
      );
    }

    if (flashes.length >= 1 && flashes.length <= 4) {
      utilityScore += 28;
      pros.push(
        isCT
          ? `Є контр-флешки / ретейк-флешки (${flashes.length} Flash) для збиття темпу атаки.`
          : `Є світлові гранати (${flashes.length} Flash) для безпечного відкриття дуелей.`
      );
    } else if (flashes.length === 0) {
      cons.push(
        isCT
          ? 'Немає контр-флешок — додайте флеш для опорника або під спільний ретейк.'
          : 'Додайте хоча б 1–2 флешки під вихід для тіммейтів.'
      );
    } else {
      utilityScore += 18;
    }

    if (molotovs.length >= 1 || hes.length >= 1) {
      utilityScore += 20;
      const parts = [];
      if (molotovs.length > 0) parts.push(`${molotovs.length} Molotov`);
      if (hes.length > 0) parts.push(`${hes.length} HE`);
      pros.push(
        isCT
          ? `Є стоп-утиліті (${parts.join(' + ')}) для зриву швидких виходів та затримки пленту.`
          : `Є вибиваючий utility (${parts.join(' + ')}) для зачистки близьких кутів.`
      );
    } else {
      cons.push(
        isCT
          ? 'Немає Molotov чи HE — важче зупиняти ранній раш або збивати установку C4.'
          : 'Немає Molotov чи HE — опорники зможуть комфортно сидіти у ключових кутах.'
      );
    }
  }
  utilityScore = Math.max(0, Math.min(100, Math.round(utilityScore)));

  // 2. Spacing & Trades (0-100) — floor-aware + CT site coverage vs T entry trade spacing
  let spacingScore = 40;
  if (players.length === 0) {
    spacingScore = 20;
    cons.push(
      isCT
        ? 'Розставте гравців захисту (1–5) по плентах, щоб оцінити покриття зон і кросфаєри.'
        : 'Розставте гравців атаки (1–5), щоб оцінити спейсінг і можливість швидких розмінів.'
    );
  } else if (players.length === 1) {
    spacingScore = 45;
    cons.push(
      isCT
        ? 'Лише 1 захисник на дошці — додайте напарників для оцінки покриття плентів і кросфаєрів.'
        : 'Лише 1 гравець на дошці — додайте тіммейтів для оцінки розмінів і спліту.'
    );
  } else {
    let bunchedPairs = 0;
    let isolatedPlayers = 0;
    let goodTradePairs = 0;
    let maxPlayerSpreadUnits = 0;

    const bunchedWorldLimit = 230;
    const tradeWorldMax = 950;

    for (let i = 0; i < players.length; i++) {
      let minSameFloorDist = Infinity;
      const floorI = getElementFloor(players[i]);
      for (let j = 0; j < players.length; j++) {
        if (i === j) continue;
        const floorJ = getElementFloor(players[j]);
        const dUnits = distPx(players[i], players[j]) * mapScale;
        if (j > i) {
          maxPlayerSpreadUnits = Math.max(maxPlayerSpreadUnits, dUnits);
        }
        if (floorI !== floorJ) continue;
        if (dUnits < minSameFloorDist) minSameFloorDist = dUnits;
        if (j > i) {
          if (dUnits < bunchedWorldLimit) bunchedPairs++;
          else if (dUnits <= tradeWorldMax) goodTradePairs++;
        }
      }
      if (minSameFloorDist > (isCT ? 1550 : 1250)) {
        isolatedPlayers++;
      }
    }

    spacingScore = 78;
    if (goodTradePairs > 0) spacingScore += Math.min(18, goodTradePairs * 6);
    if (bunchedPairs > 0) {
      spacingScore -= bunchedPairs * 18;
      cons.push(
        `Гравці стоять занадто купчасто (${bunchedPairs} пар < 230u) — високий ризик зловити подвійний спрей або HE.`
      );
    }

    if (isCT) {
      // For CT defense, covering wide zones (both sites / mid) is GOOD, while stacking everyone tightly in 1 spot is risky
      const distinctFloors = new Set(players.map(getElementFloor)).size;
      const hasBroadSiteCoverage = maxPlayerSpreadUnits >= 1350 || distinctFloors > 1;
      if (players.length >= 4 && !hasBroadSiteCoverage) {
        spacingScore -= 14;
        cons.push('Увесь захист стягнутий в одну зону — інший плент залишається без контролю та інфи.');
      } else if (players.length >= 3 && hasBroadSiteCoverage && bunchedPairs === 0) {
        spacingScore += 8;
        pros.push('Збалансоване покриття плентів CT із комфортною дистанцією для швидкої ротації та кросфаєру.');
      }
      if (goodTradePairs === 0 && players.length >= 3) {
        spacingScore -= 8;
        cons.push('Опорники занадто розкидані — додайте хоча б одну пару в кросфаєрі (≤ 950u) на ключовому пленті.');
      }
    } else {
      if (isolatedPlayers > 0) {
        spacingScore -= isolatedPlayers * 12;
        if (isolatedPlayers === 1 && players.length >= 4) {
          pros.push('Є 1 відокремлений люркер/фланговий гравець — контролює перетяжки.');
          spacingScore += 8;
        } else {
          cons.push(
            `${isolatedPlayers} гравці(в) занадто далеко від команди (>1250u) — у разі контакту їх нікому буде розміняти.`
          );
        }
      }
      if (bunchedPairs === 0 && isolatedPlayers <= 1 && players.length >= 3) {
        pros.push('Хороший спейсінг гравців: комфортна дистанція для швидких розмінів без купчастості.');
      }
    }
  }
  spacingScore = Math.max(0, Math.min(100, Math.round(spacingScore)));

  // 3. Variety / Split / Crossfire / Rotation (full multi-segment polyline analysis!)
  let varietyScore = 30;
  const routeProfiles = arrows
    .map((a) => {
      const pts = getArrowPoints(a);
      if (pts.length < 2) return null;
      const segs = getArrowSegments(a);
      const segAngles = segs.map((s) =>
        segmentAngleDeg({ x: s.x1, y: s.y1 }, { x: s.x2, y: s.y2 })
      );
      const totalLengthUnits = segs.reduce(
        (sum, s) => sum + Math.hypot(s.x2 - s.x1, s.y2 - s.y1) * mapScale,
        0
      );

      let maxInternalTurnDeg = 0;
      for (let i = 0; i < segAngles.length - 1; i++) {
        maxInternalTurnDeg = Math.max(maxInternalTurnDeg, angleDiffDeg(segAngles[i], segAngles[i + 1]));
      }
      if (segAngles.length >= 2) {
        maxInternalTurnDeg = Math.max(
          maxInternalTurnDeg,
          angleDiffDeg(segAngles[0], segAngles[segAngles.length - 1])
        );
      }

      return {
        floor: getElementFloor(a),
        points: pts,
        segments: segs,
        origin: pts[0],
        destination: pts[pts.length - 1],
        initialAngle: segAngles[0],
        finalAngle: segAngles[segAngles.length - 1],
        maxInternalTurnDeg,
        totalLengthUnits,
        isMultiStage: pts.length >= 3,
      };
    })
    .filter(Boolean);

  if (routeProfiles.length === 0 && strokes.length === 0) {
    varietyScore = players.length >= 4 ? (isCT ? 62 : 50) : 25;
    cons.push(
      isCT
        ? 'Намалюйте лінії прицілу/кросфаєрів або маршрути ротації й ретейку CT.'
        : 'Намалюйте стрілки руху, щоб задати напрямок виходу, спліту або перетяжок.'
    );
  } else {
    let maxFinalAngleDiff = 0;
    let maxInitialAngleDiff = 0;
    let maxOriginSpreadUnits = 0;
    let maxDestSpreadUnits = 0;
    let hasConvergingSplit = false;

    for (let i = 0; i < routeProfiles.length; i++) {
      for (let j = i + 1; j < routeProfiles.length; j++) {
        const rA = routeProfiles[i];
        const rB = routeProfiles[j];
        const finalDiff = angleDiffDeg(rA.finalAngle, rB.finalAngle);
        const initDiff = angleDiffDeg(rA.initialAngle, rB.initialAngle);
        const originSpread = distPx(rA.origin, rB.origin) * mapScale;
        const destDist = distPx(rA.destination, rB.destination) * mapScale;

        maxFinalAngleDiff = Math.max(maxFinalAngleDiff, finalDiff);
        maxInitialAngleDiff = Math.max(maxInitialAngleDiff, initDiff);
        maxOriginSpreadUnits = Math.max(maxOriginSpreadUnits, originSpread);
        maxDestSpreadUnits = Math.max(maxDestSpreadUnits, destDist);

        if (destDist <= 1050 && (finalDiff >= 35 || originSpread >= 680)) {
          hasConvergingSplit = true;
        }
      }
    }

    const turningRoutesCount = routeProfiles.filter(
      (r) => r.isMultiStage && r.maxInternalTurnDeg >= 36 && r.totalLengthUnits >= 500
    ).length;

    let playerSpreadUnits = 0;
    for (let i = 0; i < players.length; i++) {
      for (let j = i + 1; j < players.length; j++) {
        playerSpreadUnits = Math.max(playerSpreadUnits, distPx(players[i], players[j]) * mapScale);
      }
    }

    const hasWideSplit =
      (routeProfiles.length >= 2 &&
        (maxFinalAngleDiff >= 38 ||
          maxInitialAngleDiff >= 38 ||
          maxOriginSpreadUnits >= 700 ||
          maxDestSpreadUnits >= 1050)) ||
      playerSpreadUnits >= 1300;

    if (hasConvergingSplit) {
      varietyScore = 92 + (turningRoutesCount > 0 ? 8 : routeProfiles.length >= 3 ? 6 : 0);
      pros.push(
        isCT
          ? 'Сильний кросфаєр / синхронний ретейк із різних кутів — атака змушена перевіряти два вектори одночасно.'
          : 'Чіткий спліт-вихід: маршрути сходяться у спільну зону з різних напрямків, розриваючи приціл захисту.'
      );
    } else if (hasWideSplit) {
      varietyScore = 84 + (turningRoutesCount > 0 ? 10 : routeProfiles.length >= 3 ? 8 : 0);
      pros.push(
        isCT
          ? 'Гнучкий сетап захисту з контролем ключових напрямків і швидкими лініями ротації.'
          : 'Варіативна атака (спліт / контроль карти з 2+ напрямків) — розтягує захист.'
      );
    } else if (turningRoutesCount > 0) {
      varietyScore = routeProfiles.length >= 2 ? 78 : 70;
      pros.push(
        isCT
          ? 'Продумані маршрути відкату/ротації CT — гравці можуть безпечно змінювати позицію після контакту.'
          : 'Є багатоетапний маршрут із поворотом/ротацією (фейк або зміна вектора) — ускладнює читання тактики.'
      );
    } else if (routeProfiles.length >= 2) {
      varietyScore = 54;
      cons.push(
        isCT
          ? 'Занадто лінійна оборона — додайте перехресний кут (кросфаєр) або маршрут підстраховки.'
          : 'Усі стрілки ведуть в один вузький прохід — додайте спліт через мід, поворот маршруту або люрк.'
      );
    } else {
      varietyScore = 48;
      if (strokes.length > 0) varietyScore += 12;
      cons.push(
        isCT
          ? 'Лише один вектор контролю — додайте 2-й кут кросфаєру або лінію ретейку.'
          : 'Лише один прямий вектор руху — додайте 2-й напрямок або продовжіть маршрут поворотом.'
      );
    }

    if (turningRoutesCount > 0 && (hasConvergingSplit || hasWideSplit)) {
      pros.push(
        isCT
          ? 'Багатоетапні лінії ротації дають захисникам готові шляхи відходу та ретейку.'
          : 'Багатоетапні маршрути з поворотами додають гнучкості (ротації / фейк-тиск).'
      );
    }
  }
  varietyScore = Math.max(0, Math.min(100, Math.round(varietyScore)));

  // 4. Map-specific Tactical Nuances & Risk Zones (symmetric for CT & T, floor-aware + true LOS smoke intersection)
  const computeSideNuances = (targetSide) => {
    const scoped = hasMixedSides
      ? elements.filter((el) => inferElementSide(el) === targetSide)
      : elements;
    const sidePlayers = scoped.filter((el) => el.kind === 'player');
    const sideArrows = scoped.filter((el) => el.kind === 'arrow' || el.type === 'arrow');
    const sideStrokes = scoped.filter((el) => el.kind === 'pen');
    const sideGrenades = scoped.filter((el) => el.kind === 'grenade');
    return evaluateMapNuances({
      mapKey,
      mapScale,
      effectiveSide: targetSide,
      players: sidePlayers,
      arrows: sideArrows,
      strokes: sideStrokes,
      smokes: sideGrenades.filter((g) => g.nadeType === 'smoke'),
      flashes: sideGrenades.filter((g) => g.nadeType === 'flash'),
      molotovs: sideGrenades.filter((g) => g.nadeType === 'molotov'),
      hes: sideGrenades.filter((g) => g.nadeType === 'he'),
    });
  };

  const mapNuances = computeSideNuances(effectiveSide);
  const otherSide = effectiveSide === 'CT' ? 'T' : 'CT';
  const mapNuancesBySide = {
    [effectiveSide]: mapNuances,
    [otherSide]: hasMixedSides ? computeSideNuances(otherSide) : [],
  };

  // 5. Execute / Retake Support (floor-aware utility coverage across ALL segments of every route!)
  let supportScore = 25;
  const supportNades = [...flashes, ...molotovs, ...smokes, ...hes];
  const allRouteSegments = routeProfiles.flatMap((r) =>
    r.segments.map((s) => ({ ...s, floor: r.floor }))
  );

  if (supportNades.length === 0) {
    supportScore = 15;
  } else if (allRouteSegments.length === 0 && players.length === 0) {
    supportScore = 50;
  } else {
    const segmentsToCheck =
      allRouteSegments.length > 0
        ? allRouteSegments
        : players.map((p) => ({
            x1: p.x,
            y1: p.y,
            x2: p.x,
            y2: p.y,
            floor: getElementFloor(p),
            stageIndex: 0,
            isLastStage: true,
          }));

    const supportRadiusPx = 1150 / Math.max(mapScale, 2);
    let supportedSegments = 0;
    let unsupportedFinalLegs = 0;

    for (const seg of segmentsToCheck) {
      const hasNearbySupport = supportNades.some((g) => {
        if (getElementFloor(g) !== seg.floor) return false;
        const d = pointToSegmentDist(g.x2, g.y2, seg.x1, seg.y1, seg.x2, seg.y2);
        return d <= supportRadiusPx;
      });
      if (hasNearbySupport) {
        supportedSegments++;
      } else if (seg.stageIndex > 0 && seg.isLastStage) {
        unsupportedFinalLegs++;
      }
    }

    const ratio = supportedSegments / Math.max(segmentsToCheck.length, 1);
    supportScore = Math.round(28 + ratio * 52 + (flashes.length > 0 ? 12 : 0) + (molotovs.length > 0 ? 8 : 0));

    if (ratio >= 0.7 && flashes.length > 0 && unsupportedFinalLegs === 0) {
      pros.push(
        isCT
          ? 'Ключові зони захисту та лінії ретейку прикриті контр-флешками й стоп-утиліті.'
          : 'Усі етапи маршрутів підтримані флешками та гранатами у зоні контакту.'
      );
    } else if (unsupportedFinalLegs > 0) {
      cons.push(
        isCT
          ? 'Фінальна фаза ретейку/ротації йде без гранат — додайте ретейк-флеш або смок на дефʼюз.'
          : 'Фінальний етап продовженого маршруту йде без підтримки гранат — додайте флеш чи молік у кінцеву зону виходу.'
      );
    } else if (ratio < 0.5) {
      cons.push(
        isCT
          ? 'Захисні гранати приземляються далеко від позицій опорників — привʼяжіть утиліті до точок контакту.'
          : 'Гранати приземляються далеко від маршрутів гравців — синхронізуйте флешки/моліки з лінією виходу.'
      );
    }
  }

  // Gently penalize open sniper sightlines & unchecked rat pockets so covering them visibly raises the score
  const openSnipers = mapNuances.filter((n) => n.type === 'sniper').length;
  const openRats = mapNuances.filter((n) => n.type === 'rat').length;
  const mapRiskPenalty = Math.min(18, openSnipers * 6 + openRats * 3);
  supportScore = Math.max(0, Math.min(100, Math.round(supportScore - mapRiskPenalty)));

  const overallScore = Math.round(
    utilityScore * 0.3 + spacingScore * 0.25 + varietyScore * 0.25 + supportScore * 0.2
  );

  let status = 'Ризикований план';
  let statusTone = 'danger';
  if (overallScore >= 75) {
    status = 'Сильна тактика';
    statusTone = 'good';
  } else if (overallScore >= 52) {
    status = 'Непогана база';
    statusTone = 'warning';
  }

  return {
    overallScore,
    status,
    statusTone,
    detectedSide: effectiveSide,
    isSideAutoDetected,
    hasMixedSides,
    scores: {
      utilityBalance: utilityScore,
      spacingTrades: spacingScore,
      variety: varietyScore,
      executeSupport: supportScore,
    },
    pros: pros.slice(0, 4),
    cons: cons.slice(0, 4),
    mapNuances,
    mapNuancesBySide,
  };
}
