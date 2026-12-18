import React, { useMemo, useState } from 'react';
import SkillRadarChart from './SkillRadarChart.jsx';
import SideComparisonChart from './SideComparisonChart.jsx';

function formatClock(seconds) {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function getScoreTone(score) {
  if (score >= 75) return 'good';
  if (score >= 55) return 'neutral';
  return 'danger';
}

function getPreAimRating(medianDeg, samples, medianYaw = 0, medianPitch = 0) {
  if (!samples || samples === 0) {
    return {
      label: 'Недостатньо даних',
      tone: 'neutral',
      tip: 'Потрібно більше перших влучань у прямих дуелях для розрахунку кута наведення.',
    };
  }
  const axisHint =
    medianPitch >= 3.2 && medianPitch >= medianYaw * 0.55
      ? ` Вертикальне відхилення (${medianPitch.toFixed(1)}°) помітно впливає — тримай приціл чітко на рівні голови.`
      : medianYaw >= 6.5
        ? ` Основна похибка по горизонталі (${medianYaw.toFixed(1)}°) — веди приціл щільніше по куту до виходу.`
        : '';

  if (medianDeg < 6) {
    return {
      label: 'Про-рівень (< 6°)',
      tone: 'good',
      tip: 'Ідеальний Crosshair Placement: приціл вже на куті й на рівні голови до моменту контакту.',
    };
  }
  if (medianDeg <= 11) {
    return {
      label: 'Добре (6–11°)',
      tone: 'warning',
      tip: `Хороший рівень прицілювання, але на частині піків доводиться доводити мишу.${axisHint}`,
    };
  }
  return {
    label: 'Потрібно підкрутити Pre-Aim (> 11°)',
    tone: 'danger',
    tip: `Завелика доводка перед першим пострілом — попрактикуй Prefire-карти.${axisHint}`,
  };
}

const SUB_TABS = [
  { key: 'mistakes', label: 'Помилки та скіл', icon: '⚡' },
  { key: 'mechanics', label: 'Механіка (Зброя / Pre-Aim)', icon: '◎' },
  { key: 'gamesense', label: 'Ігрове мислення та Економіка', icon: '◈' },
];

const UTILITY_TIMING_CATEGORIES = new Set([
  'GrenadeInHand',
  'Reloading',
  'UnusedUtility',
  'DryEarlyDeath',
  'SelfFlash',
]);

const CATEGORY_LABELS = {
  BackstabDeath: 'Спина / Фланг',
  GreedyOverpeek: 'Жадібний перепік',
  LostFirstShotDuel: 'Програна дуель',
  AntiEcoDeath: 'Анти-еко',
  PredictablePosition: 'Передбачувана позиція',
  GrenadeInHand: 'Граната в руках',
  Reloading: 'Перезарядка',
  UnusedUtility: 'Невикористаний Utility',
  DryEarlyDeath: 'Суха рання смерть',
  SelfFlash: 'Самофлеш',
};

const ECON_MISTAKE_LABELS = {
  SoloForceBuy: 'Одиночний форс',
  NoKitWithExcessMoney: 'Без Defuse Kit',
  FailedDoomedRetake: 'Злитий ретейк 1v4/1v5',
};

export default function PersonalMistakesPage({
  personalAnalysis,
  advancedAnalytics,
  onInspectMistake,
}) {
  const [subTab, setSubTab] = useState('mistakes');
  const [activeFilter, setActiveFilter] = useState('all');

  const personal = personalAnalysis || {};
  const deep = personal.deepMistakeAnalysis || {};
  const skill = personal.skillProfile || {
    aimScore: 0,
    positioningScore: 0,
    utilityScore: 0,
    impactScore: 0,
  };
  const mk = personal.multiKillRounds || {};
  const incidents = deep.incidents || [];
  const trainingPlan = deep.trainingPlan || [];

  const adv = advancedAnalytics || {};
  const mechanics = adv.mechanicsBreakdown || {};
  const gameSense = adv.gameSenseAnalytics || {};
  const econHabits = adv.economyHabits || {};
  const econMistakes = econHabits.economyMistakes || [];

  const utilityTimingCount = useMemo(
    () => incidents.filter((i) => UTILITY_TIMING_CATEGORIES.has(i.category)).length,
    [incidents]
  );

  const categoryCards = [
    {
      key: 'BackstabDeath',
      title: 'Смерті у спину / збоку',
      sub: 'Кут до вбивці > 100°',
      count: deep.backstabDeathsCount ?? 0,
      accent: 'danger',
    },
    {
      key: 'GreedyOverpeek',
      title: 'Жадібний перепік',
      sub: 'Смерть < 3с після твого фрагу',
      count: deep.greedyOverpeeksCount ?? 0,
      accent: 'danger',
    },
    {
      key: 'LostFirstShotDuel',
      title: 'Програні перестрілки',
      sub: 'Стріляв першим / не дотиснув спрей',
      count: deep.lostFirstShotDuelsCount ?? 0,
      accent: 'amber',
    },
    {
      key: 'AntiEcoDeath',
      title: 'Смерті на анти-еко',
      sub: 'Віддав основний девайс пістолету / SMG',
      count: deep.antiEcoDeathsCount ?? 0,
      accent: 'danger',
    },
    {
      key: 'UtilityTiming',
      title: 'Граната / Перезарядка / Utility',
      sub: `Втрачено $${(personal.unusedUtilityTotalValue ?? 0).toLocaleString('en-US')} (${personal.diedWithUnusedUtilityCount ?? 0} шт.)`,
      count: utilityTimingCount,
      accent: 'amber',
    },
    {
      key: 'PredictablePosition',
      title: 'Передбачувані позиції',
      sub:
        deep.predictableZones?.length > 0
          ? deep.predictableZones
              .map((z) => `${z.side}: ${z.deathCount}× (${z.roundNumbers.map((r) => `R${r}`).join(', ')})`)
              .join(' · ')
          : '3+ смерті в одній зоні за половину',
      count: deep.predictablePositionsCount ?? 0,
      accent: 'danger',
    },
  ];

  const filteredIncidents = useMemo(() => {
    if (activeFilter === 'all') return incidents;
    if (activeFilter === 'UtilityTiming') {
      return incidents.filter((i) => UTILITY_TIMING_CATEGORIES.has(i.category));
    }
    return incidents.filter((i) => i.category === activeFilter);
  }, [incidents, activeFilter]);

  const multiKillSummary = [
    mk.twoKills ? `${mk.twoKills}×2K` : null,
    mk.threeKills ? `${mk.threeKills}×3K` : null,
    mk.fourKills ? `${mk.fourKills}×4K` : null,
    mk.fiveKills ? `${mk.fiveKills}×5K` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const avgTtd = Math.round(deep.avgTimeToDamageMs ?? 0);

  // Mechanics Tab helpers (headline = Median Pre-Aim so a single 80° flick never skews the score)
  const avgPreAimDeg = mechanics.avgPreAimDegrees ?? 0;
  const medianPreAimDeg =
    mechanics.medianPreAimDegrees != null && mechanics.medianPreAimDegrees > 0
      ? mechanics.medianPreAimDegrees
      : avgPreAimDeg;
  const medianYawDeg = mechanics.medianPreAimYawDegrees ?? 0;
  const medianPitchDeg = mechanics.medianPreAimPitchDegrees ?? 0;
  const preAimSamples = mechanics.preAimSamples ?? 0;
  const preAimRating = getPreAimRating(medianPreAimDeg, preAimSamples, medianYawDeg, medianPitchDeg);
  const preAimGaugePct = preAimSamples > 0 ? Math.max(4, Math.min(100, (medianPreAimDeg / 18) * 100)) : 0;
  const weaponStats = mechanics.weaponStats || [];
  const duelDistances = mechanics.duelDistances || {};
  const distanceBuckets = [
    {
      key: 'close',
      label: duelDistances.close?.label || 'Ближня (< 500u)',
      hint: 'Ближній бій, кармани, входи на плент',
      ...(duelDistances.close || { kills: 0, deaths: 0, winRatePercent: 0, hsPercent: 0 }),
    },
    {
      key: 'mid',
      label: duelDistances.mid?.label || 'Середня (500–1200u)',
      hint: 'Основна рифлова дистанція та ретейки',
      ...(duelDistances.mid || { kills: 0, deaths: 0, winRatePercent: 0, hsPercent: 0 }),
    },
    {
      key: 'long',
      label: duelDistances.long?.label || 'Дальня (> 1200u)',
      hint: 'Довгі лінії, мід, AWP-дуелі та тапи',
      ...(duelDistances.long || { kills: 0, deaths: 0, winRatePercent: 0, hsPercent: 0 }),
    },
  ];

  // Game Sense & Economy Tab helpers
  const sideComp = gameSense.sideComparison || {};
  const ppRetake = gameSense.postPlantRetake || {};
  const kastPct = gameSense.kastPercent ?? 0;
  const tradeEff = gameSense.teammateTradeEfficiency ?? 0;

  return (
    <div className="mistakes-page-stack">
      {/* Sub-tab Switcher inside Page 2 */}
      <nav className="subtab-bar" role="tablist" aria-label="Підрозділи глибокого аналізу">
        {SUB_TABS.map((tab) => {
          const badge =
            tab.key === 'mistakes'
              ? incidents.length
              : tab.key === 'gamesense' && econMistakes.length > 0
                ? econMistakes.length
                : null;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={subTab === tab.key}
              className={`subtab-btn ${subTab === tab.key ? 'active' : ''}`}
              onClick={() => setSubTab(tab.key)}
            >
              <span className="subtab-icon" aria-hidden="true">{tab.icon}</span>
              <span>{tab.label}</span>
              {badge !== null && <span className="subtab-badge mono">{badge}</span>}
            </button>
          );
        })}
      </nav>

      {/* SUB-TAB 1: Existing Mistakes & Skill content (upgraded with SVG Skill Radar + CT vs T Chart) */}
      {subTab === 'mistakes' && (
        <>
          {/* Top Block: 2-Column Visual Grid (Skill Radar Chart + CT vs T Diverging Chart) + Mechanics KPIs */}
          <section className="panel">
            <div className="panel-header compact">
              <div>
                <div className="radar-title-row">
                  <h2 className="panel-title">Особистий скіл та баланс сторін</h2>
                  <span className="pill pill-crimson mono">DEEP PERSONAL AUDIT</span>
                </div>
                <p className="panel-subtitle">
                  5-осьовий профіль скілу, двостороннє порівняння CT vs T, контр-стрейф, швидкість першого влучання (TTD), клатчі та мультікіли.
                </p>
              </div>
            </div>

            <div className="skill-viz-grid">
              <SkillRadarChart skillProfile={skill} kastPercent={kastPct} />
              <SideComparisonChart sideComparison={sideComp} showSummary={false} />
            </div>

            <div className="mechanics-kpi-grid">
              <div className="yvt-stat-box">
                <span className="yvt-stat-label">Counter-Strafe %</span>
                <strong className="yvt-stat-val display-font tabular">
                  {(personal.counterStrafeAccuracyPercent ?? 0).toFixed(1)}%
                </strong>
                <span className="yvt-stat-sub mono">
                  {personal.counterStrafedShots ?? 0} чистих · {personal.runningShots ?? 0} на бігу
                </span>
              </div>

              <div className="yvt-stat-box">
                <span className="yvt-stat-label">Avg Time to Damage</span>
                <strong
                  className={`yvt-stat-val display-font tabular ${
                    avgTtd === 0 ? '' : avgTtd <= 340 ? 'text-good' : avgTtd <= 440 ? 'text-amber' : 'text-crimson'
                  }`}
                >
                  {avgTtd > 0 ? `${avgTtd} мс` : '—'}
                </strong>
                <span className="yvt-stat-sub mono">
                  За {deep.engagementCount ?? 0} дуелей (WeaponFire → First Hit)
                </span>
              </div>

              <div className="yvt-stat-box">
                <span className="yvt-stat-label">Клатчі (1vX)</span>
                {(personal.clutchesAttempted ?? 0) > 0 ? (
                  <>
                    <strong className="yvt-stat-val display-font tabular text-good">
                      {personal.clutchesWon ?? 0} / {personal.clutchesAttempted ?? 0}
                    </strong>
                    <span className="yvt-stat-sub">Виграні ситуації 1 проти всіх</span>
                  </>
                ) : (
                  <>
                    <strong className="yvt-stat-val-calm">Без клатчів</strong>
                    <span className="yvt-stat-sub">Ситуацій 1vX у матчі не було</span>
                  </>
                )}
              </div>

              <div className="yvt-stat-box">
                <span className="yvt-stat-label">Мультікіл-раунди</span>
                <strong className="yvt-stat-val display-font tabular">
                  {mk.total ?? 0}
                </strong>
                <span className="yvt-stat-sub mono">
                  {multiKillSummary || 'Без раундів 2K+'}
                </span>
              </div>
            </div>
          </section>

          {/* 6 Mistake Category Cards */}
          <section className="panel">
            <div className="panel-header compact">
              <div>
                <h3 className="panel-title">6 категорій особистих помилок</h3>
                <p className="panel-subtitle">
                  Клікніть по будь-якій картці, щоб відфільтрувати відповідні моменти у стрічці нижче.
                </p>
              </div>
              {activeFilter !== 'all' && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setActiveFilter('all')}
                >
                  Скинути фільтр ({incidents.length})
                </button>
              )}
            </div>

            <div className="mistake-cat-grid">
              {categoryCards.map((card) => {
                const isActive = activeFilter === card.key;
                const hasIssues = card.count > 0;
                return (
                  <button
                    key={card.key}
                    type="button"
                    className={[
                      'mistake-cat-card',
                      hasIssues ? `has-${card.accent}` : 'is-clean',
                      isActive ? 'active' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => setActiveFilter(isActive ? 'all' : card.key)}
                  >
                    <div className="mistake-cat-top">
                      <span className="mistake-cat-title">{card.title}</span>
                      <span
                        className={`mistake-cat-count display-font tabular ${
                          !hasIssues ? 'text-good' : card.accent === 'danger' ? 'text-crimson' : 'text-amber'
                        }`}
                      >
                        {card.count}
                      </span>
                    </div>
                    <span className="mistake-cat-sub">{card.sub}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Filterable Incidents Feed */}
          <section className="panel">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Стрічка особистих інцидентів</h3>
                <p className="panel-subtitle">
                  Натисніть на кнопку-телепорт справа, щоб миттєво перемкнутися на потрібний раунд і секунду 2D-радару.
                </p>
              </div>

              <div className="filter-tabs" role="tablist" aria-label="Фільтр категорій помилок">
                <button
                  type="button"
                  className={`filter-tab ${activeFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setActiveFilter('all')}
                >
                  Усі <span className="mono">{incidents.length}</span>
                </button>
                {categoryCards.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    className={`filter-tab ${activeFilter === c.key ? 'active' : ''}`}
                    onClick={() => setActiveFilter(c.key)}
                  >
                    {c.title.split(' ')[0]} <span className="mono">{c.count}</span>
                  </button>
                ))}
              </div>
            </div>

            {filteredIncidents.length === 0 ? (
              <div className="empty-state">
                У цій категорії помилок не зафіксовано — так тримати!
              </div>
            ) : (
              <div className="deep-incidents-grid">
                {filteredIncidents.map((inc, idx) => (
                  <article
                    key={inc.id || `deep-${idx}`}
                    className={`deep-incident-card severity-${inc.severity || 'medium'}`}
                    onClick={() => onInspectMistake?.(inc.roundNumber, inc.timeSeconds)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onInspectMistake?.(inc.roundNumber, inc.timeSeconds);
                      }
                    }}
                  >
                    <div className="deep-inc-main">
                      <div className="deep-inc-body">
                        <div className="deep-inc-badges">
                          <span
                            className={`pill ${
                              inc.severity === 'high' ? 'pill-crimson' : 'pill-amber'
                            }`}
                          >
                            {CATEGORY_LABELS[inc.category] || inc.category}
                          </span>
                        </div>
                        <h4 className="deep-inc-title">{inc.title}</h4>
                        <p className="deep-inc-details">{inc.details}</p>
                      </div>

                      <button
                        type="button"
                        className="btn-teleport display-font tabular"
                        title="Перейти прямо на цей момент у 2D-реплеї (-3с)"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInspectMistake?.(inc.roundNumber, inc.timeSeconds);
                        }}
                      >
                        ▶ R{inc.roundNumber} · {formatClock(inc.timeSeconds)}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Post-Match Training Plan */}
          {trainingPlan.length > 0 && (
            <section className="panel training-panel">
              <div className="panel-header compact">
                <div>
                  <div className="radar-title-row">
                    <h3 className="panel-title">План тренування після цього матчу</h3>
                    <span className="pill pill-crimson mono">AUTO COACH</span>
                  </div>
                  <p className="panel-subtitle">
                    Персональні рекомендації на основі категорій помилок, які спрацювали найчастіше.
                  </p>
                </div>
              </div>

              <div className="training-list">
                {trainingPlan.map((tip, idx) => (
                  <div key={idx} className="training-item">
                    <span className="training-num mono">0{idx + 1}</span>
                    <p className="training-text">{tip}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* SUB-TAB 2: Mechanics Breakdown (Pre-Aim, Weapon Table, Duel Distances) */}
      {subTab === 'mechanics' && (
        <>
          {/* Pre-Aim / Crosshair Placement Card */}
          <section className="panel">
            <div className="panel-header compact">
              <div>
                <div className="radar-title-row">
                  <h2 className="panel-title">Pre-Aim (Crosshair Placement)</h2>
                  <span className="pill pill-crimson mono">200MS PRE-CONTACT MEDIAN</span>
                </div>
                <p className="panel-subtitle">
                  Медіанний 3D-кут між твоїм прицілом за ~200 мс до першого влучання та головою ворога (стійкий до випадкових фліків) із розбивкою по горизонталі (X) і вертикалі (Y).
                </p>
              </div>
            </div>

            <div className="preaim-card">
              <div className="preaim-main">
                <div className="preaim-value-block">
                  <span className="yvt-stat-label">Медіанний кут Pre-Aim</span>
                  {preAimSamples > 0 ? (
                    <div className={`preaim-big-num display-font tabular tone-text-${preAimRating.tone}`}>
                      {medianPreAimDeg.toFixed(1)}°
                    </div>
                  ) : (
                    <div className="calm-empty-val">Недостатньо даних</div>
                  )}
                  <span className="yvt-stat-sub mono">
                    {preAimSamples > 0
                      ? `Середнє: ${avgPreAimDeg.toFixed(1)}° · ${preAimSamples} дуелей`
                      : 'Потрібно більше прямих дуелей'}
                  </span>

                  {preAimSamples > 0 && (
                    <div className="preaim-xy-strip">
                      <div className="preaim-xy-item">
                        <span className="preaim-xy-label">Горизонталь (X)</span>
                        <strong className={`display-font tabular ${medianYawDeg < 5.5 ? 'text-good' : medianYawDeg <= 9.5 ? 'text-amber' : 'text-crimson'}`}>
                          {medianYawDeg.toFixed(1)}°
                        </strong>
                      </div>
                      <div className="preaim-xy-item">
                        <span className="preaim-xy-label">Вертикаль (Y)</span>
                        <strong className={`display-font tabular ${medianPitchDeg < 2.5 ? 'text-good' : medianPitchDeg <= 4.5 ? 'text-amber' : 'text-crimson'}`}>
                          {medianPitchDeg.toFixed(1)}°
                        </strong>
                      </div>
                    </div>
                  )}
                </div>

                <div className="preaim-rating-block">
                  <span className={`eval-status-badge tone-${preAimRating.tone}`}>
                    {preAimRating.label}
                  </span>
                  <p className="preaim-tip">{preAimRating.tip}</p>

                  <div className="preaim-gauge-wrap">
                    <div className="preaim-gauge-track">
                      <div className="preaim-zone zone-pro" title="Про-рівень (< 6°)" />
                      <div className="preaim-zone zone-good" title="Добре (6–11°)" />
                      <div className="preaim-zone zone-warn" title="Потребує роботи (> 11°)" />
                      {preAimSamples > 0 && (
                        <span
                          className="preaim-needle"
                          style={{ left: `${preAimGaugePct}%` }}
                          title={`Медіана: ${medianPreAimDeg.toFixed(1)}°`}
                        />
                      )}
                    </div>
                    <div className="preaim-gauge-labels mono">
                      <span>0° (Ідеал)</span>
                      <span>6° Про</span>
                      <span>11° Добре</span>
                      <span>18°+</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Detailed Weapon Breakdown Table */}
          <section className="panel">
            <div className="panel-header compact">
              <div>
                <h3 className="panel-title">Аналіз ефективності по зброї</h3>
                <p className="panel-subtitle">
                  Порівняння K/D, урону, HS%, дисципліни контр-стрейфу та стилю стрільби: Tap/Burst (1–3 кулі) проти Spray (4+ кулі).
                </p>
              </div>
            </div>

            {weaponStats.length === 0 ? (
              <div className="empty-state">Немає даних про стрільбу по категоріях зброї.</div>
            ) : (
              <div className="table-scroll">
                <table className="rounds-table adv-weapon-table">
                  <thead>
                    <tr>
                      <th>Зброя</th>
                      <th>K / D</th>
                      <th>Урон</th>
                      <th>HS%</th>
                      <th>Counter-Strafe %</th>
                      <th>Tap / Burst (1–3) vs Spray (4+)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {weaponStats.map((w) => {
                      const kd = w.deaths > 0 ? (w.kills / w.deaths).toFixed(2) : `${w.kills}.00`;
                      const styleTotal = (w.tapBurstKills || 0) + (w.sprayKills || 0);
                      const tapPct = styleTotal > 0 ? Math.round(((w.tapBurstKills || 0) / styleTotal) * 100) : 0;
                      const sprayPct = styleTotal > 0 ? 100 - tapPct : 0;

                      return (
                        <tr key={w.weaponGroup}>
                          <td>
                            <strong className="adv-wep-name">{w.weaponGroup}</strong>
                          </td>
                          <td className="mono">
                            <span className="text-good">{w.kills}</span> /{' '}
                            <span className="text-danger">{w.deaths}</span>{' '}
                            <span className="muted">({kd})</span>
                          </td>
                          <td className="mono">{(w.damage || 0).toLocaleString('uk-UA')}</td>
                          <td className="mono">
                            <span className={w.hsPercent >= 50 ? 'text-good' : ''}>
                              {(w.hsPercent || 0).toFixed(1)}%
                            </span>
                          </td>
                          <td className="mono">
                            <span
                              className={
                                w.counterStrafePercent >= 80
                                  ? 'text-good'
                                  : w.counterStrafePercent >= 65
                                    ? 'text-amber'
                                    : w.counterStrafePercent > 0
                                      ? 'text-crimson'
                                      : 'muted'
                              }
                            >
                              {w.counterStrafePercent > 0 ? `${w.counterStrafePercent.toFixed(1)}%` : '—'}
                            </span>
                          </td>
                          <td>
                            {styleTotal > 0 ? (
                              <div className="style-split-cell">
                                <div className="style-split-bar" aria-hidden="true">
                                  <div className="style-seg-tap" style={{ width: `${tapPct}%` }} />
                                  <div className="style-seg-spray" style={{ width: `${sprayPct}%` }} />
                                </div>
                                <div className="style-split-meta mono">
                                  <span className="ct-txt">Tap/Burst: {w.tapBurstKills} ({tapPct}%)</span>
                                  <span className="text-amber">Spray: {w.sprayKills} ({sprayPct}%)</span>
                                </div>
                              </div>
                            ) : (
                              <span className="muted mono">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 3 Duel Distance Cards */}
          <section className="panel">
            <div className="panel-header compact">
              <div>
                <h3 className="panel-title">Ефективність дуелей за дистанцією</h3>
                <p className="panel-subtitle">
                  Усі стрілецькі дуелі (без гранат) розбито на ближню, середню та дальню дистанції.
                </p>
              </div>
            </div>

            <div className="distance-cards-grid">
              {distanceBuckets.map((b) => {
                const total = (b.kills || 0) + (b.deaths || 0);
                const wr = b.winRatePercent ?? 0;
                const tone = total === 0 ? 'neutral' : wr >= 55 ? 'good' : wr >= 45 ? 'neutral' : 'danger';
                return (
                  <article key={b.key} className={`distance-card tone-${tone}`}>
                    <div className="distance-card-top">
                      <div>
                        <h4 className="distance-title">{b.label}</h4>
                        <span className="distance-hint">{b.hint}</span>
                      </div>
                      <span className={`distance-wr mono tone-text-${tone}`}>
                        {total > 0 ? `${wr.toFixed(1)}%` : '—'}
                      </span>
                    </div>

                    <div className="progress-track">
                      <div
                        className={`progress-fill skill-fill-${tone}`}
                        style={{ width: `${total > 0 ? Math.max(4, Math.min(100, wr)) : 0}%` }}
                      />
                    </div>

                    <div className="distance-stats-row mono">
                      {total > 0 ? (
                        <>
                          <span>
                            <strong className="text-good">{b.kills || 0}K</strong> /{' '}
                            <strong className="text-danger">{b.deaths || 0}D</strong>
                          </span>
                          <span className="pill pill-muted">
                            HS: {(b.hsPercent ?? 0).toFixed(1)}%
                          </span>
                        </>
                      ) : (
                        <span className="calm-inline-note">Недостатньо дуелей на цій дистанції</span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* SUB-TAB 3: Game Sense & Economy Habits */}
      {subTab === 'gamesense' && (
        <>
          {/* CT vs T Diverging Side Comparison */}
          <section className="panel">
            <div className="panel-header compact">
              <div>
                <div className="radar-title-row">
                  <h2 className="panel-title">Порівняння сторін: CT vs T</h2>
                  <span className="pill pill-crimson mono">SIDE BREAKDOWN</span>
                </div>
                <p className="panel-subtitle">
                  Двосторонній графік ефективності в захисті (CT) та атаці (T): K/D, ADR, Open Duels і виживаність.
                </p>
              </div>
            </div>

            <SideComparisonChart sideComparison={sideComp} showSummary={true} />
          </section>

          {/* Stability: KAST%, Teammate Trade Efficiency, Post-Plant & Retakes */}
          <section className="panel">
            <div className="panel-header compact">
              <div>
                <h3 className="panel-title">Стабільність, розміни та пост-пленти</h3>
                <p className="panel-subtitle">
                  KAST% (Kill / Assist / Survived / Traded), твоя ефективність розміну тіммейтів та гра після встановлення C4.
                </p>
              </div>
            </div>

            <div className="stability-top-grid">
              <div className="kast-hero-card">
                <div className="kast-head">
                  <div>
                    <span className="yvt-stat-label">KAST% (Індекс стабільності)</span>
                    <div className={`kast-big-val display-font tabular tone-text-${getScoreTone(kastPct)}`}>
                      {kastPct.toFixed(1)}%
                    </div>
                  </div>
                  <span className="pill pill-muted mono">
                    {gameSense.kastRounds ?? 0} / {gameSense.totalRounds ?? 0} р.
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill skill-fill-${getScoreTone(kastPct)}`}
                    style={{ width: `${Math.max(4, Math.min(100, kastPct))}%` }}
                  />
                </div>
                <span className="yvt-stat-sub">
                  % раундів із кілом, асистом, виживанням або розміном твоєї смерті за 5с (ціль: ≥ 72%).
                </span>
              </div>

              <div className="kast-hero-card">
                <div className="kast-head">
                  <div>
                    <span className="yvt-stat-label">Твій % розміну тіммейтів</span>
                    {(gameSense.teammateTradeAttempts ?? 0) > 0 ? (
                      <div className={`kast-big-val display-font tabular tone-text-${getScoreTone(tradeEff + 20)}`}>
                        {tradeEff.toFixed(1)}%
                      </div>
                    ) : (
                      <div className="calm-empty-val">Недостатньо даних</div>
                    )}
                  </div>
                  {(gameSense.teammateTradeAttempts ?? 0) > 0 && (
                    <span className="pill pill-muted mono">
                      {gameSense.teammateTradesSuccess ?? 0} / {gameSense.teammateTradeAttempts ?? 0} спроб
                    </span>
                  )}
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill skill-fill-${(gameSense.teammateTradeAttempts ?? 0) > 0 ? getScoreTone(tradeEff + 20) : 'neutral'}`}
                    style={{ width: `${(gameSense.teammateTradeAttempts ?? 0) > 0 ? Math.max(4, Math.min(100, tradeEff)) : 0}%` }}
                  />
                </div>
                <span className="yvt-stat-sub">
                  Як часто ти встигав розміняти вбивцю протягом 4.5с, коли тіммейт падав поруч (&lt; 800u, на одному поверсі).
                </span>
              </div>
            </div>

            <div className="postplant-grid">
              <div className="postplant-card">
                <div className="postplant-head">
                  <span className="side-tag side-t">T</span>
                  <h4>Пост-пленти (Атака)</h4>
                </div>
                <div className="postplant-rows">
                  <div className="radar-stat-row">
                    <span>Живих пост-плентів (Winrate)</span>
                    {(ppRetake.postPlantRoundsAlive ?? 0) > 0 ? (
                      <strong className="mono">
                        {ppRetake.postPlantWins ?? 0} / {ppRetake.postPlantRoundsAlive ?? 0}{' '}
                        <span className={(ppRetake.postPlantWinRatePercent ?? 0) >= 65 ? 'text-good' : 'text-amber'}>
                          ({(ppRetake.postPlantWinRatePercent ?? 0).toFixed(0)}%)
                        </span>
                      </strong>
                    ) : (
                      <span className="calm-inline-note">Недостатньо даних</span>
                    )}
                  </div>
                  <div className="radar-stat-row">
                    <span>Непотрібні агресивні смерті в пост-пленті</span>
                    {(ppRetake.unnecessaryPostPlantDeaths ?? 0) > 0 ? (
                      <strong className="mono text-crimson">
                        {ppRetake.unnecessaryPostPlantDeaths}
                      </strong>
                    ) : (
                      <span className="calm-clean-note">У цьому матчі чисто</span>
                    )}
                  </div>
                </div>
                <p className="postplant-note">
                  Рахує смерті в русі при чисельній перевазі або коли до вибуху C4 лишалося &lt; 15с (без вимушеного виходу з вогню чи зриву дефʼюзу).
                </p>
              </div>

              <div className="postplant-card">
                <div className="postplant-head">
                  <span className="side-tag side-ct">CT</span>
                  <h4>Ретейки та Defuse Kit (Захист)</h4>
                </div>
                <div className="postplant-rows">
                  <div className="radar-stat-row">
                    <span>Успішні ретейки (живий при пленті)</span>
                    {(ppRetake.retakeAttempts ?? 0) > 0 ? (
                      <strong className="mono">
                        {ppRetake.retakeWins ?? 0} / {ppRetake.retakeAttempts ?? 0}{' '}
                        <span className={(ppRetake.retakeWinRatePercent ?? 0) >= 35 ? 'text-good' : 'text-amber'}>
                          ({(ppRetake.retakeWinRatePercent ?? 0).toFixed(0)}%)
                        </span>
                      </strong>
                    ) : (
                      <span className="calm-inline-note">Недостатньо даних</span>
                    )}
                  </div>
                  <div className="radar-stat-row">
                    <span>Купівля Defuse Kit на CT Full Buy</span>
                    {(ppRetake.ctFullBuyRounds ?? 0) > 0 ? (
                      <strong className={`mono ${(ppRetake.kitPurchaseRatePercent ?? 0) >= 60 ? 'text-good' : 'text-amber'}`}>
                        {(ppRetake.kitPurchaseRatePercent ?? 0).toFixed(0)}%{' '}
                        <span className="muted">
                          ({ppRetake.ctFullBuyWithKit ?? 0}/{ppRetake.ctFullBuyRounds ?? 0})
                        </span>
                      </strong>
                    ) : (
                      <span className="calm-inline-note">Недостатньо даних</span>
                    )}
                  </div>
                </div>
                <p className="postplant-note">
                  Регулярна купівля деф'юз-кіта на збройових раундах різко підвищує шанси в ретейку.
                </p>
              </div>
            </div>
          </section>

          {/* Economy Habits & Clickable Mistake Rounds */}
          <section className="panel">
            <div className="panel-header compact">
              <div>
                <h3 className="panel-title">Економічні звички та дисципліна закупу</h3>
                <p className="panel-subtitle">
                  Одиночні форси на еко команди, відсутність кіта при зайвих грошах та злиті девайси у безнадійних ретейках 1v4/1v5.
                </p>
              </div>
            </div>

            <div className="econ-kpi-grid">
              <div className="yvt-stat-box">
                <span className="yvt-stat-label">Одиночні форси (Solo Force)</span>
                {(econHabits.soloForceBuyCount ?? 0) > 0 ? (
                  <strong className="yvt-stat-val display-font tabular text-crimson">
                    {econHabits.soloForceBuyCount}
                  </strong>
                ) : (
                  <strong className="yvt-stat-val-clean">У цьому матчі чисто</strong>
                )}
                <span className="yvt-stat-sub">Форс ≥$2500, коли 3+ тіммейти на еко</span>
              </div>

              <div className="yvt-stat-box">
                <span className="yvt-stat-label">Без кіта при $1000+</span>
                {(econHabits.noKitWithExcessMoneyCount ?? 0) > 0 ? (
                  <strong className="yvt-stat-val display-font tabular text-amber">
                    {econHabits.noKitWithExcessMoneyCount}
                  </strong>
                ) : (
                  <strong className="yvt-stat-val-clean">У цьому матчі чисто</strong>
                )}
                <span className="yvt-stat-sub">CT Full Buy без кіта (крім кінцівок половин і матч-поінтів)</span>
              </div>

              <div className="yvt-stat-box">
                <span className="yvt-stat-label">Злиті девайси (1v4 / 1v5)</span>
                {(econHabits.failedDoomedRetakeCount ?? 0) > 0 ? (
                  <strong className="yvt-stat-val display-font tabular text-crimson">
                    {econHabits.failedDoomedRetakeCount}
                  </strong>
                ) : (
                  <strong className="yvt-stat-val-clean">У цьому матчі чисто</strong>
                )}
                <span className="yvt-stat-sub">Смерть з AK/M4/AWP замість сейву (крім R12/R24/MP)</span>
              </div>
            </div>

            {econMistakes.length === 0 ? (
              <div className="empty-state">
                Економічних провалів не виявлено — чудова командна дисципліна закупу!
              </div>
            ) : (
              <div className="deep-incidents-grid">
                {econMistakes.map((m, idx) => (
                  <article
                    key={m.id || `econ-${idx}`}
                    className={`deep-incident-card severity-${m.severity || 'medium'}`}
                    onClick={() => onInspectMistake?.(m.roundNumber, m.timeSeconds)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onInspectMistake?.(m.roundNumber, m.timeSeconds);
                      }
                    }}
                  >
                    <div className="deep-inc-main">
                      <div className="deep-inc-body">
                        <div className="deep-inc-badges">
                          <span
                            className={`pill ${
                              m.severity === 'high' ? 'pill-crimson' : 'pill-amber'
                            }`}
                          >
                            {ECON_MISTAKE_LABELS[m.type] || m.type}
                          </span>
                        </div>
                        <h4 className="deep-inc-title">{m.title}</h4>
                        <p className="deep-inc-details">{m.description}</p>
                      </div>

                      <button
                        type="button"
                        className="btn-teleport display-font tabular"
                        title="Перейти прямо на цей момент у 2D-реплеї (-3с)"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInspectMistake?.(m.roundNumber, m.timeSeconds);
                        }}
                      >
                        ▶ R{m.roundNumber} · {formatClock(m.timeSeconds)}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
