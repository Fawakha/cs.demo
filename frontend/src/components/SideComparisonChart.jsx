import React from 'react';

export default function SideComparisonChart({ sideComparison, showSummary = true }) {
  const sc = sideComparison || {};
  const ct = sc.ct || {
    roundsPlayed: 0,
    kills: 0,
    deaths: 0,
    kd: 0,
    adr: 0,
    hsPercent: 0,
    openDuelWinRate: 0,
    survivalRatePercent: 0,
    mistakesCount: 0,
  };
  const t = sc.t || {
    roundsPlayed: 0,
    kills: 0,
    deaths: 0,
    kd: 0,
    adr: 0,
    hsPercent: 0,
    openDuelWinRate: 0,
    survivalRatePercent: 0,
    mistakesCount: 0,
  };

  const rows = [
    {
      key: 'kd',
      label: 'K/D',
      ctVal: ct.kd ?? 0,
      tVal: t.kd ?? 0,
      ctText: (ct.kd ?? 0).toFixed(2),
      tText: (t.kd ?? 0).toFixed(2),
      maxScale: Math.max(ct.kd ?? 0, t.kd ?? 0, 2.0),
    },
    {
      key: 'adr',
      label: 'ADR',
      ctVal: ct.adr ?? 0,
      tVal: t.adr ?? 0,
      ctText: (ct.adr ?? 0).toFixed(1),
      tText: (t.adr ?? 0).toFixed(1),
      maxScale: Math.max(ct.adr ?? 0, t.adr ?? 0, 115),
    },
    {
      key: 'open',
      label: 'Open Duels',
      ctVal: ct.openDuelWinRate ?? 0,
      tVal: t.openDuelWinRate ?? 0,
      ctText: `${(ct.openDuelWinRate ?? 0).toFixed(1)}%`,
      tText: `${(t.openDuelWinRate ?? 0).toFixed(1)}%`,
      maxScale: 100,
    },
    {
      key: 'survival',
      label: 'Survival',
      ctVal: ct.survivalRatePercent ?? 0,
      tVal: t.survivalRatePercent ?? 0,
      ctText: `${(ct.survivalRatePercent ?? 0).toFixed(1)}%`,
      tText: `${(t.survivalRatePercent ?? 0).toFixed(1)}%`,
      maxScale: 100,
    },
  ];

  const getPct = (val, maxScale) => {
    if (!val || val <= 0 || !maxScale) return 0;
    return Math.max(6, Math.min(100, (val / maxScale) * 100));
  };

  return (
    <div className="viz-card side-butterfly-card">
      <div className="viz-card-head">
        <div>
          <h3 className="viz-card-title display-font">Порівняння CT vs T</h3>
          <p className="viz-card-sub">Баланс ефективності у захисті та атаці</p>
        </div>
        <span className="pill pill-muted mono">
          CT {ct.roundsPlayed}р · T {t.roundsPlayed}р
        </span>
      </div>

      {/* Side Header Bar */}
      <div className="bf-header">
        <div className="bf-side-badge bf-ct">
          <span className="side-tag side-ct">CT</span>
          <span className="bf-side-label">Захист</span>
        </div>
        <span className="bf-axis-tag display-font">Метрика</span>
        <div className="bf-side-badge bf-t">
          <span className="bf-side-label">Атака</span>
          <span className="side-tag side-t">T</span>
        </div>
      </div>

      {/* Diverging Bars */}
      <div className="bf-rows">
        {rows.map((row) => {
          const ctPct = getPct(row.ctVal, row.maxScale);
          const tPct = getPct(row.tVal, row.maxScale);
          const ctLeads = row.ctVal > row.tVal + 0.001;
          const tLeads = row.tVal > row.ctVal + 0.001;

          return (
            <div key={row.key} className="bf-row">
              <div className="bf-half bf-half-ct">
                <span className={`bf-val bf-val-ct display-font tabular ${ctLeads ? 'is-leader' : ''}`}>
                  {row.ctText}
                </span>
                <div className="bf-track bf-track-ct" aria-hidden="true">
                  <div
                    className={`bf-bar bf-bar-ct ${ctLeads ? 'is-leader' : ''}`}
                    style={{ width: `${ctPct}%` }}
                  />
                </div>
              </div>

              <div className="bf-center-metric display-font">{row.label}</div>

              <div className="bf-half bf-half-t">
                <div className="bf-track bf-track-t" aria-hidden="true">
                  <div
                    className={`bf-bar bf-bar-t ${tLeads ? 'is-leader' : ''}`}
                    style={{ width: `${tPct}%` }}
                  />
                </div>
                <span className={`bf-val bf-val-t display-font tabular ${tLeads ? 'is-leader' : ''}`}>
                  {row.tText}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Compact Secondary Footer Strip (preserves K/D raw, HS%, Mistakes) */}
      <div className="bf-footer mono">
        <div className="bf-foot-side bf-foot-ct">
          <span>
            <strong className="ct-txt">{ct.kills}K</strong>/{ct.deaths}D
          </span>
          <span className="meta-dot">·</span>
          <span>HS {(ct.hsPercent ?? 0).toFixed(0)}%</span>
          <span className="meta-dot">·</span>
          <span>
            Помилки: <strong className={(ct.mistakesCount ?? 0) > 3 ? 'text-crimson' : ''}>{ct.mistakesCount ?? 0}</strong>
          </span>
        </div>
        <div className="bf-foot-side bf-foot-t">
          <span>
            <strong className="t-txt">{t.kills}K</strong>/{t.deaths}D
          </span>
          <span className="meta-dot">·</span>
          <span>HS {(t.hsPercent ?? 0).toFixed(0)}%</span>
          <span className="meta-dot">·</span>
          <span>
            Помилки: <strong className={(t.mistakesCount ?? 0) > 3 ? 'text-crimson' : ''}>{t.mistakesCount ?? 0}</strong>
          </span>
        </div>
      </div>

      {showSummary && sc.summary && (
        <p className="bf-summary">{sc.summary}</p>
      )}
    </div>
  );
}
