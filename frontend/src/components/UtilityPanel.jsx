import React from 'react';

export default function UtilityPanel({
  summary,
  selectedRoundReplay: _selectedRoundReplay,
  selectedRoundNumber: _selectedRoundNumber,
  highlightedGrenadeId: _highlightedGrenadeId,
  onHoverGrenade: _onHoverGrenade,
  onSelectGrenade: _onSelectGrenade,
}) {
  return (
    <section className="panel utility-panel utility-panel-compact">
      <div className="panel-header compact utility-header">
        <div>
          <h3 className="panel-title">Аналітика гранат (Utility) та розмінів</h3>
          <p className="panel-subtitle">
            Підсумок ефективності гранат і розмінів за весь матч. Пораундовий список гранат із підсвічуванням траєкторій — у вкладці «Гранати» поруч із 2D-радаром.
          </p>
        </div>
        <span className="pill pill-muted mono">За весь матч</span>
      </div>

      <div className="utility-kpi-grid utility-kpi-grid-tight">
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
    </section>
  );
}
