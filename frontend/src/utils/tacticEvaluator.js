import { MAP_TACTICS_DATA } from '../data/mapTacticsData.js';

function distPx(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-4) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return Math.hypot(px - projX, py - projY);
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

function evaluateMapNuances({ mapKey, players, arrows, strokes, smokes, flashes, molotovs, hes }) {
  const mapData = MAP_TACTICS_DATA[mapKey];
  if (!mapData) return [];

  // Build geometric activity segments from arrows, pen strokes, and player positions
  const activitySegments = [];
  for (const a of arrows) {
    activitySegments.push({ x1: a.x1, y1: a.y1, x2: a.x2, y2: a.y2 });
  }
  for (const s of strokes) {
    const pts = s.points || [];
    for (let i = 0; i < pts.length - 1; i++) {
      activitySegments.push({
        x1: pts[i].x,
        y1: pts[i].y,
        x2: pts[i + 1].x,
        y2: pts[i + 1].y,
      });
    }
  }
  for (const p of players) {
    activitySegments.push({ x1: p.x, y1: p.y, x2: p.x, y2: p.y });
  }

  const hasActivityNearPoint = (px, py, radiusPx) =>
    activitySegments.some((seg) => pointToSegmentDist(px, py, seg.x1, seg.y1, seg.x2, seg.y2) <= radiusPx);

  const hasActivityCrossingLine = (x1, y1, x2, y2, corridorPx) =>
    activitySegments.some(
      (seg) => segmentToSegmentDist(seg.x1, seg.y1, seg.x2, seg.y2, x1, y1, x2, y2) <= corridorPx
    );

  const nuances = [];
  const clearNades = [...molotovs, ...hes];

  // 1. Open Sniper / AWP Sightlines
  if (activitySegments.length > 0) {
    for (const line of mapData.sniperLines || []) {
      const exposed =
        hasActivityNearPoint(line.zoneX, line.zoneY, line.radius) ||
        hasActivityCrossingLine(line.x, line.y, line.zoneX, line.zoneY, line.radius * 0.55);

      if (!exposed) continue;

      const blockedBySmoke = smokes.some((g) => {
        const distToVantage = Math.hypot(g.x2 - line.x, g.y2 - line.y);
        const distToSightline = pointToSegmentDist(g.x2, g.y2, line.x, line.y, line.zoneX, line.zoneY);
        return distToVantage <= 82 || distToSightline <= 64;
      });

      const suppressedByFlash = flashes.some((g) => {
        const distToVantage = Math.hypot(g.x2 - line.x, g.y2 - line.y);
        const distToZone = Math.hypot(g.x2 - line.zoneX, g.y2 - line.zoneY);
        return distToVantage <= 115 || distToZone <= 105;
      });

      if (!blockedBySmoke && !suppressedByFlash) {
        nuances.push({
          id: line.id,
          type: 'sniper',
          icon: '👁',
          badge: 'Ризик піку',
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

    // 2. Unchecked Rat Spots / Close Pockets
    for (const spot of mapData.ratSpots || []) {
      const routePassesNear = hasActivityNearPoint(spot.x, spot.y, spot.radius + 45);
      if (!routePassesNear) continue;

      const clearedByDamageNade = clearNades.some(
        (g) => Math.hypot(g.x2 - spot.x, g.y2 - spot.y) <= spot.radius + 26
      );
      const clearedByFlash = flashes.some(
        (g) => Math.hypot(g.x2 - spot.x, g.y2 - spot.y) <= spot.radius + 55
      );

      if (!clearedByDamageNade && !clearedByFlash) {
        nuances.push({
          id: spot.id,
          type: 'rat',
          icon: '🔥',
          badge: 'Потрібен молік',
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

  // 3. Smoke Counter-Play Nuances (triggered when a smoke lands in a key choke)
  for (const sn of mapData.smokeNuances || []) {
    const smokeMatched = smokes.some(
      (g) => Math.hypot(g.x2 - sn.x, g.y2 - sn.y) <= Math.max(sn.triggerRadius || 64, 64)
    );
    if (smokeMatched) {
      nuances.push({
        id: sn.id,
        type: 'smoke',
        icon: '🛡',
        badge: 'Нюанс смоку',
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
  return nuances.slice(0, 8);
}

export function evaluateTactic({ elements = [], side = 'T', mapScale = 5.0, mapKey = 'de_mirage' }) {
  const players = elements.filter((el) => el.kind === 'player');
  const arrows = elements.filter((el) => el.kind === 'arrow');
  const strokes = elements.filter((el) => el.kind === 'pen');
  const grenades = elements.filter((el) => el.kind === 'grenade');

  const smokes = grenades.filter((g) => g.nadeType === 'smoke');
  const flashes = grenades.filter((g) => g.nadeType === 'flash');
  const molotovs = grenades.filter((g) => g.nadeType === 'molotov');
  const hes = grenades.filter((g) => g.nadeType === 'he');

  const isEmpty = elements.length === 0;
  if (isEmpty) {
    return {
      overallScore: 0,
      status: 'Порожня дошка',
      statusTone: 'muted',
      scores: {
        utilityBalance: 0,
        spacingTrades: 0,
        variety: 0,
        executeSupport: 0,
      },
      pros: [],
      cons: ['Додайте гравців, стрілки руху та гранати на карту, щоб отримати автоматичну оцінку тактики.'],
      mapNuances: [],
    };
  }

  const pros = [];
  const cons = [];

  // 1. Utility Balance (0-100)
  let utilityScore = 20;
  const totalNades = grenades.length;
  if (totalNades === 0) {
    utilityScore = 15;
    cons.push(
      side === 'T'
        ? '«Сухий вихід» без жодної гранати — захист легко прийме вихід без димів та флешок.'
        : 'Відсутній захисний utility (дими/моліки для зупинки рашу або флешки під ретейк).'
    );
  } else {
    if (smokes.length >= 1 && smokes.length <= 3) {
      utilityScore += 32;
      pros.push(`Оптимальна кількість димів (${smokes.length}) для відрізання ключових позицій.`);
    } else if (smokes.length >= 4) {
      utilityScore += 14;
      cons.push(`Перевитрата димів (${smokes.length} смоків одразу) — залишиться мало utility на пост-плент / ретейк.`);
    } else {
      cons.push('Немає жодного смоку для ізоляції снайпера або перекриття ротацій.');
    }

    if (flashes.length >= 1 && flashes.length <= 4) {
      utilityScore += 28;
      pros.push(`Є світлові гранати (${flashes.length} Flash) для безпечного відкриття дуелей.`);
    } else if (flashes.length === 0) {
      cons.push('Додайте хоча б 1–2 флешки під вихід або контр-флеш для тіммейтів.');
    } else {
      utilityScore += 18;
    }

    if (molotovs.length >= 1 || hes.length >= 1) {
      utilityScore += 20;
      const parts = [];
      if (molotovs.length > 0) parts.push(`${molotovs.length} Molotov`);
      if (hes.length > 0) parts.push(`${hes.length} HE`);
      pros.push(`Є вибиваючий utility (${parts.join(' + ')}) для зачистки близьких кутів.`);
    } else {
      cons.push('Немає Molotov чи HE — опорники зможуть комфортно сидіти у ключових кутах.');
    }
  }
  utilityScore = Math.max(0, Math.min(100, Math.round(utilityScore)));

  // 2. Spacing & Trades (0-100)
  let spacingScore = 40;
  if (players.length === 0) {
    spacingScore = 20;
    cons.push('Розставте гравців (1–5), щоб оцінити спейсінг і можливість швидких розмінів.');
  } else if (players.length === 1) {
    spacingScore = 45;
    cons.push('Лише 1 гравець на дошці — додайте тіммейтів для оцінки розмінів і спліту.');
  } else {
    let bunchedPairs = 0;
    let isolatedPlayers = 0;
    let goodTradePairs = 0;

    const bunchedWorldLimit = 230;
    const tradeWorldMax = 950;

    for (let i = 0; i < players.length; i++) {
      let minDistUnits = Infinity;
      for (let j = 0; j < players.length; j++) {
        if (i === j) continue;
        const dUnits = distPx(players[i], players[j]) * mapScale;
        if (dUnits < minDistUnits) minDistUnits = dUnits;
        if (j > i) {
          if (dUnits < bunchedWorldLimit) bunchedPairs++;
          else if (dUnits <= tradeWorldMax) goodTradePairs++;
        }
      }
      if (minDistUnits > 1250) {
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
  spacingScore = Math.max(0, Math.min(100, Math.round(spacingScore)));

  // 3. Variety / Split / Map Control (0-100)
  let varietyScore = 30;
  const movementVectors = arrows.map((a) => ({
    x1: a.x1,
    y1: a.y1,
    x2: a.x2,
    y2: a.y2,
    angle: (Math.atan2(a.y2 - a.y1, a.x2 - a.x1) * 180) / Math.PI,
    origin: { x: a.x1, y: a.y1 },
  }));

  if (movementVectors.length === 0 && strokes.length === 0) {
    varietyScore = players.length >= 4 ? 50 : 25;
    cons.push('Намалюйте стрілки руху, щоб задати напрямок виходу, спліту або перетяжок.');
  } else {
    let maxAngleDiff = 0;
    let maxOriginSpreadUnits = 0;
    for (let i = 0; i < movementVectors.length; i++) {
      for (let j = i + 1; j < movementVectors.length; j++) {
        maxAngleDiff = Math.max(maxAngleDiff, angleDiffDeg(movementVectors[i].angle, movementVectors[j].angle));
        maxOriginSpreadUnits = Math.max(
          maxOriginSpreadUnits,
          distPx(movementVectors[i].origin, movementVectors[j].origin) * mapScale
        );
      }
    }

    let playerSpreadUnits = 0;
    for (let i = 0; i < players.length; i++) {
      for (let j = i + 1; j < players.length; j++) {
        playerSpreadUnits = Math.max(playerSpreadUnits, distPx(players[i], players[j]) * mapScale);
      }
    }

    const hasSplit =
      (movementVectors.length >= 2 && (maxAngleDiff >= 38 || maxOriginSpreadUnits >= 700)) ||
      playerSpreadUnits >= 1300;

    if (hasSplit) {
      varietyScore = 86 + (movementVectors.length >= 3 ? 10 : 0);
      pros.push(
        side === 'T'
          ? 'Варіативна атака (спліт / контроль карти з 2+ напрямків) — розтягує захист.'
          : 'Гнучкий сетап захисту з контролем різних напрямків і ліній перетяжки.'
      );
    } else if (movementVectors.length >= 2) {
      varietyScore = 54;
      cons.push(
        side === 'T'
          ? 'Усі стрілки ведуть в один вузький прохід — додайте спліт через мід або люрк для тиску.'
          : 'Занадто лінійна розстановка — додайте альтернативний кут або кросфаєр.'
      );
    } else {
      varietyScore = 48;
      if (strokes.length > 0) varietyScore += 12;
      cons.push('Лише один вектор руху — додайте 2-й напрямок або маршрут підтримки.');
    }
  }
  varietyScore = Math.max(0, Math.min(100, Math.round(varietyScore)));

  // 4. Map-specific Tactical Nuances & Risk Zones
  const mapNuances = evaluateMapNuances({
    mapKey,
    players,
    arrows,
    strokes,
    smokes,
    flashes,
    molotovs,
    hes,
  });

  // 5. Execute Support (flash/molotov/smoke near movement arrows or player zones + map risk adjustment)
  let supportScore = 25;
  const supportNades = [...flashes, ...molotovs, ...smokes];
  if (supportNades.length === 0) {
    supportScore = 15;
  } else if (arrows.length === 0 && players.length === 0) {
    supportScore = 50;
  } else {
    let supportedRoutes = 0;
    const routesToCheck =
      arrows.length > 0
        ? arrows
        : players.map((p) => ({ x1: p.x, y1: p.y, x2: p.x, y2: p.y }));

    const supportRadiusPx = 1150 / Math.max(mapScale, 2);

    for (const route of routesToCheck) {
      const hasNearbySupport = supportNades.some((g) => {
        const d = pointToSegmentDist(g.x2, g.y2, route.x1, route.y1, route.x2, route.y2);
        return d <= supportRadiusPx;
      });
      if (hasNearbySupport) supportedRoutes++;
    }

    const ratio = supportedRoutes / Math.max(routesToCheck.length, 1);
    supportScore = Math.round(28 + ratio * 52 + (flashes.length > 0 ? 12 : 0) + (molotovs.length > 0 ? 8 : 0));

    if (ratio >= 0.7 && flashes.length > 0) {
      pros.push('Маршрути виходу підтримані флешками та гранатами у зоні контакту.');
    } else if (ratio < 0.5) {
      cons.push('Гранати приземляються далеко від маршрутів гравців — синхронізуйте флешки/моліки з лінією виходу.');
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
    scores: {
      utilityBalance: utilityScore,
      spacingTrades: spacingScore,
      variety: varietyScore,
      executeSupport: supportScore,
    },
    pros: pros.slice(0, 4),
    cons: cons.slice(0, 4),
    mapNuances,
  };
}
