import React, { useMemo, useState } from 'react';

function formatClock(seconds) {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

const GRENADE_META = {
  Smoke: { label: 'Smoke', icon: '☁', cls: 'nade-smoke' },
  Molotov: { label: 'Molotov', icon: '🔥', cls: 'nade-molotov' },
  Flash: { label: 'Flash', icon: '✦', cls: 'nade-flash' },
  HE: { label: 'HE', icon: '✹', cls: 'nade-he' },
  Decoy: { label: 'Decoy', icon: '◎', cls: 'nade-smoke' },
};

export default function UtilityPanel({
  summary,
  selectedRoundReplay,
  selectedRoundNumber,
  highlightedGrenadeId,
  onHoverGrenade,
  onSelectGrenade,
}) {
  const [scope, setScope] = useState('all');

  const grenades = selectedRoundReplay?.grenades || [];

  const filteredGrenades = useMemo(() => {
    const list =
      scope === 'player' ? grenades.filter((g) => g.isTargetPlayer) : grenades;
    return [...list].sort(
      (a, b) =>
        (a.detonateTimeSeconds ?? a.startSeconds ?? 0) -
        (b.detonateTimeSeconds ?? b.startSeconds ?? 0)
    );
  }, [grenades, scope]);

  const playerNadesCount = useMemo(
    () => grenades.filter((g) => g.isTargetPlayer).length,
    [grenades]
  );

  return (
    <section className="panel utility-panel">
      <div className="panel-header utility-header">
        <div>
          <h3 className="panel-title">Аналітика гранат (Utility) та розмінів</h3>
          <p className="panel-subtitle">
            Наведіть на гранату, щоб підсвітити її траєкторію на 2D-радарі вище, або клікніть, щоб перемотати на момент кидка.
          </p>
        </div>
        {selectedRoundNumber && (
          <span className="pill pill-muted mono">Раунд {selectedRoundNumber}</span>
        )}
      </div>

      <div className="utility-kpi-grid">
        <div className="utility-kpi-card">
          <span className="utility-kpi-label">Utility Damage</span>
          <span className="utility-kpi-value mono text-crimson">
            {summary?.utilityDamage ?? 0} <small>HP</small>
          </span>
          <span className="utility-kpi-sub">HE + Molotov / Incendiary</span>
        </div>

        <div className="utility-kpi-card">
          <span className="utility-kpi-label">Засліплено ворогів</span>
          <span className="utility-kpi-value mono text-amber">
            {summary?.enemiesFlashed ?? 0}
          </span>
          <span className="utility-kpi-sub">Ефективна сліпота ≥ 1.5с від ваших флешок</span>
        </div>

        <div className="utility-kpi-card">
          <span className="utility-kpi-label">Флеш-асисти</span>
          <span className="utility-kpi-value mono text-good">
            {summary?.flashAssists ?? 0}
          </span>
          <span className="utility-kpi-sub">Кіли команди по засліпленим</span>
        </div>

        <div className="utility-kpi-card">
          <span className="utility-kpi-label">Trade Kills (≤4с)</span>
          <span className="utility-kpi-value mono">
            {summary?.tradeKills ?? 0}
          </span>
          <span className="utility-kpi-sub">Розміни тіммейтів протягом 4с</span>
        </div>
      </div>

      <div className="utility-list-header">
        <span className="utility-list-title">
          Кинуті гранати у раунді {selectedRoundNumber ?? '—'}
        </span>
        <div className="filter-tabs" role="tablist" aria-label="Фільтр гранат за гравцями">
          <button
            type="button"
            role="tab"
            aria-selected={scope === 'all'}
            className={`filter-tab ${scope === 'all' ? 'active' : ''}`}
            onClick={() => setScope('all')}
          >
            Усі гравці <span className="mono">{grenades.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={scope === 'player'}
            className={`filter-tab ${scope === 'player' ? 'active' : ''}`}
            onClick={() => setScope('player')}
          >
            Тільки цільовий гравець <span className="mono">{playerNadesCount}</span>
          </button>
        </div>
      </div>

      {filteredGrenades.length === 0 ? (
        <div className="empty-state compact-empty">
          {scope === 'player'
            ? 'У цьому раунді цільовий гравець не кидав гранат.'
            : 'У цьому раунді не зафіксовано вибухів гранат.'}
        </div>
      ) : (
        <div className="grenade-feed">
          {filteredGrenades.map((g, idx) => {
            const meta = GRENADE_META[g.type] || {
              label: g.type,
              icon: '•',
              cls: 'nade-smoke',
            };
            const detSec = g.detonateTimeSeconds ?? g.startSeconds ?? 0;
            const endSec = g.endTimeSeconds ?? g.endSeconds ?? detSec;
            const throwSec = g.throwTimeSeconds ?? Math.max(0, detSec - 1.2);
            const bounceCount = g.bounces?.length || 0;
            const flashedCount = g.flashedEnemies?.length || 0;
            const totalBlindSec = (g.flashedEnemies || []).reduce(
              (acc, f) => acc + (f.duration || 0),
              0
            );
            const isHighlighted = highlightedGrenadeId && g.id === highlightedGrenadeId;

            return (
              <button
                key={g.id || `${g.type}-${detSec}-${idx}`}
                type="button"
                className={[
                  'grenade-card',
                  meta.cls,
                  g.isTargetPlayer ? 'is-target' : '',
                  isHighlighted ? 'is-highlighted' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onMouseEnter={() => onHoverGrenade?.(g.id || null)}
                onMouseLeave={() => onHoverGrenade?.(null)}
                onFocus={() => onHoverGrenade?.(g.id || null)}
                onBlur={() => onHoverGrenade?.(null)}
                onClick={() => onSelectGrenade?.(g)}
                title="Клікніть, щоб підсвітити траєкторію та перемотати 2D-реплей на момент кидка"
              >
                <div className="grenade-card-top">
                  <span className={`grenade-badge ${meta.cls}`}>
                    <span aria-hidden="true">{meta.icon}</span> {meta.label}
                  </span>
                  <span className="grenade-time mono">
                    {formatClock(throwSec)} → {formatClock(detSec)}
                  </span>
                </div>

                <div className="grenade-thrower">
                  <span
                    className={`side-tag side-${(g.throwerTeam || '').toLowerCase()}`}
                  >
                    {g.throwerTeam || '?'}
                  </span>
                  <span className="grenade-thrower-name">{g.throwerName}</span>
                  {g.isTargetPlayer && <span className="target-mini-tag">ВИ</span>}
                </div>

                <div className="grenade-effect mono">
                  {g.type === 'Flash' &&
                    (flashedCount > 0 ? (
                      <span className="text-amber">
                        Засліплено {flashedCount} ({totalBlindSec.toFixed(1)}с)
                      </span>
                    ) : (
                      <span className="muted">Без засліплених ворогів</span>
                    ))}

                  {(g.type === 'HE' || g.type === 'Molotov') &&
                    (g.damage > 0 ? (
                      <span className="text-crimson">Урон ворогам: -{g.damage} HP</span>
                    ) : (
                      <span className="muted">
                        {g.type === 'Molotov'
                          ? `Горів ${Math.max(1, endSec - detSec).toFixed(1)}с · 0 урону`
                          : '0 урону'}
                      </span>
                    ))}

                  {g.type === 'Smoke' && (
                    <span className="muted">
                      Дим {Math.max(1, endSec - detSec).toFixed(0)}с ({formatClock(detSec)} →{' '}
                      {formatClock(endSec)})
                    </span>
                  )}
                </div>

                <div className="grenade-meta-pills">
                  {bounceCount > 0 && (
                    <span className="bounce-pill mono">
                      ○ {bounceCount} {bounceCount === 1 ? 'відскік' : 'відскоки'}
                    </span>
                  )}
                  {flashedCount > 0 &&
                    g.flashedEnemies.map((fe, i) => (
                      <span key={i} className="victim-pill mono">
                        {fe.name} · {(fe.duration ?? 0).toFixed(1)}с
                      </span>
                    ))}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
