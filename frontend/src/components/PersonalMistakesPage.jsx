import React, { useMemo, useState } from 'react';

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

export default function PersonalMistakesPage({
  personalAnalysis,
  onInspectMistake,
}) {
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

  const skillBars = [
    { label: 'Aim Score', value: skill.aimScore ?? 0 },
    { label: 'Positioning Score', value: skill.positioningScore ?? 0 },
    { label: 'Utility Score', value: skill.utilityScore ?? 0 },
    { label: 'Impact Score', value: skill.impactScore ?? 0 },
  ];

  const multiKillSummary = [
    mk.twoKills ? `${mk.twoKills}×2K` : null,
    mk.threeKills ? `${mk.threeKills}×3K` : null,
    mk.fourKills ? `${mk.fourKills}×4K` : null,
    mk.fiveKills ? `${mk.fiveKills}×5K` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const avgTtd = Math.round(deep.avgTimeToDamageMs ?? 0);

  return (
    <div className="mistakes-page-stack">
      {/* Top Block: Skill Ratings + Mechanics */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <div className="radar-title-row">
              <h2 className="panel-title">Особистий скіл та механіка</h2>
              <span className="pill pill-crimson mono">DEEP PERSONAL AUDIT</span>
            </div>
            <p className="panel-subtitle">
              Профіль скілу, дисципліна контр-стрейфу, швидкість першого влучання (TTD), клатчі та мультікіли.
            </p>
          </div>
        </div>

        <div className="skill-bars-row-4">
          {skillBars.map((bar) => {
            const tone = getScoreTone(bar.value);
            return (
              <div key={bar.label} className="skill-card-box">
                <div className="skill-bar-top">
                  <span className="skill-bar-label">{bar.label}</span>
                  <span className={`skill-bar-score mono tone-text-${tone}`}>
                    {bar.value}
                    <small>/100</small>
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill skill-fill-${tone}`}
                    style={{ width: `${Math.max(4, Math.min(100, bar.value))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mechanics-kpi-grid">
          <div className="yvt-stat-box">
            <span className="yvt-stat-label">Counter-Strafe %</span>
            <strong className="yvt-stat-val mono">
              {(personal.counterStrafeAccuracyPercent ?? 0).toFixed(1)}%
            </strong>
            <span className="yvt-stat-sub mono">
              {personal.counterStrafedShots ?? 0} чистих · {personal.runningShots ?? 0} на бігу
            </span>
          </div>

          <div className="yvt-stat-box">
            <span className="yvt-stat-label">Avg Time to Damage</span>
            <strong
              className={`yvt-stat-val mono ${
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
            <strong className="yvt-stat-val mono text-good">
              {personal.clutchesWon ?? 0} / {personal.clutchesAttempted ?? 0}
            </strong>
            <span className="yvt-stat-sub">Виграні ситуації 1 проти всіх</span>
          </div>

          <div className="yvt-stat-box">
            <span className="yvt-stat-label">Мультікіл-раунди</span>
            <strong className="yvt-stat-val mono">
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
                    className={`mistake-cat-count mono ${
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
              Натисніть «Дивитись на радарі», щоб миттєво перемкнутися на 2D-реплей за 3 секунди до моменту помилки.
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
                <div className="deep-inc-head">
                  <div className="deep-inc-badges">
                    <span className="pill pill-muted mono">
                      Раунд {inc.roundNumber} · {formatClock(inc.timeSeconds)}
                    </span>
                    <span className="pill pill-crimson">
                      {CATEGORY_LABELS[inc.category] || inc.category}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn-watch-radar mono"
                    onClick={(e) => {
                      e.stopPropagation();
                      onInspectMistake?.(inc.roundNumber, inc.timeSeconds);
                    }}
                  >
                    ▶ Дивитись на радарі
                  </button>
                </div>

                <h4 className="deep-inc-title">{inc.title}</h4>
                <p className="deep-inc-details">{inc.details}</p>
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
    </div>
  );
}
