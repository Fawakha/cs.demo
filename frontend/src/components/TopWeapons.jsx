import React from 'react';

export default function TopWeapons({ weapons = [] }) {
  const maxKills = weapons.length > 0 ? Math.max(...weapons.map((w) => w.kills), 1) : 1;

  return (
    <section className="panel weapons-panel">
      <div className="panel-header compact">
        <div>
          <h3 className="panel-title">Топ зброї</h3>
          <p className="panel-subtitle">Розподіл фрагів за зброєю та точністю в голову</p>
        </div>
        <span className="pill pill-muted mono">{weapons.length} од.</span>
      </div>

      {weapons.length === 0 ? (
        <div className="empty-state">У цьому матчі не зафіксовано кілів обраного гравця.</div>
      ) : (
        <div className="weapons-list">
          {weapons.map((item, idx) => {
            const barWidth = Math.max(6, Math.round((item.kills / maxKills) * 100));
            return (
              <div key={item.rawWeapon || item.weapon} className="weapon-row">
                <div className="weapon-row-top">
                  <div className="weapon-name-group">
                    <span className="weapon-rank mono">#{idx + 1}</span>
                    <span className="weapon-name">{item.weapon}</span>
                  </div>
                  <div className="weapon-stats mono">
                    <span className="weapon-kills">{item.kills ?? 0} кілів</span>
                    <span className="weapon-share">{(item.sharePercentage ?? 0).toFixed(1)}%</span>
                    <span className="weapon-hs" title="Відсоток хедшотів із цієї зброї">
                      HS {(item.headshotPercentage ?? 0).toFixed(0)}%
                    </span>
                  </div>
                </div>
                <div className="progress-track" aria-label={`${item.weapon}: ${item.kills} kills`}>
                  <div
                    className={`progress-fill ${idx === 0 ? 'primary' : ''}`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
