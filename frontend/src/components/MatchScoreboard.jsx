import React from 'react';

function getRatingTone(rating) {
  if (rating >= 1.15) return 'good';
  if (rating >= 0.95) return 'neutral';
  return 'danger';
}

export default function MatchScoreboard({
  scoreboard = [],
  activeSteamId,
  teamScore = 0,
  opponentScore = 0,
  switchingSteamId = null,
  switchError = '',
  onSwitchPlayer,
  canSwitch = true,
}) {
  if (!Array.isArray(scoreboard) || scoreboard.length === 0) {
    return null;
  }

  const teamA = scoreboard.filter((p) => p.teamGroup === 0);
  const teamB = scoreboard.filter((p) => p.teamGroup !== 0);

  const teamASide = teamA[0]?.team || 'CT';
  const teamBSide = teamB[0]?.team || (teamASide === 'CT' ? 'T' : 'CT');

  const renderTeamTable = (players, title, score, sideLabel, isTargetTeam) => (
    <div className={`sb-team-card side-accent-${sideLabel.toLowerCase()}`}>
      <div className="sb-team-head">
        <div className="sb-team-title-group">
          <span className={`sb-side-pill side-${sideLabel.toLowerCase()} mono`}>
            {sideLabel}
          </span>
          <h4 className="sb-team-title display-font">{title}</h4>
          {isTargetTeam && <span className="sb-focus-tag mono">ФОКУС</span>}
        </div>
        <span className="sb-team-score display-font tabular">{score}</span>
      </div>

      <div className="sb-table-wrap">
        <table className="sb-table">
          <thead>
            <tr>
              <th className="sb-col-player">Гравець</th>
              <th title="Kills">K</th>
              <th title="Deaths">D</th>
              <th title="Assists">A</th>
              <th title="Average Damage per Round">ADR</th>
              <th title="Headshot %">HS%</th>
              <th title="KAST %">KAST</th>
              <th title="Спрощений HLTV-рейтинг">Rating</th>
            </tr>
          </thead>
          <tbody>
            {players.map((p) => {
              const isActive = p.steamId === activeSteamId;
              const isSwitchingThis = switchingSteamId === p.steamId;
              const ratingTone = getRatingTone(p.rating ?? 1.0);
              const clickable = canSwitch && switchingSteamId !== p.steamId && !isActive;

              return (
                <tr
                  key={p.steamId}
                  className={[
                    'sb-row',
                    isActive ? 'is-active' : '',
                    clickable ? 'is-clickable' : '',
                    isSwitchingThis ? 'is-switching' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => {
                    if (clickable && typeof onSwitchPlayer === 'function') {
                      onSwitchPlayer(p.steamId);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (clickable && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      onSwitchPlayer?.(p.steamId);
                    }
                  }}
                  tabIndex={clickable ? 0 : undefined}
                  title={
                    isActive
                      ? `${p.name} — поточний активний гравець`
                      : canSwitch
                        ? `Клікніть, щоб перемкнути весь розбір матчу на ${p.name}`
                        : p.name
                  }
                >
                  <td className="sb-col-player">
                    <div className="sb-player-cell">
                      <span className="sb-player-name">{p.name}</span>
                      {isActive && <span className="sb-active-pill mono">ВИ</span>}
                      {clickable && !isSwitchingThis && (
                        <span className="sb-switch-hint mono" aria-hidden="true">POV →</span>
                      )}
                      {isSwitchingThis && (
                        <span className="spinner spinner-xs" aria-label="Перемикання..." />
                      )}
                    </div>
                  </td>
                  <td className="mono tabular sb-val-strong">{p.kills}</td>
                  <td className="mono tabular muted">{p.deaths}</td>
                  <td className="mono tabular muted">{p.assists}</td>
                  <td className="mono tabular">{(p.adr ?? 0).toFixed(1)}</td>
                  <td className="mono tabular muted">{(p.hsPercent ?? 0).toFixed(0)}%</td>
                  <td className="mono tabular">{(p.kastPercent ?? 0).toFixed(0)}%</td>
                  <td>
                    <span className={`sb-rating-pill display-font tabular tone-${ratingTone}`}>
                      {(p.rating ?? 1.0).toFixed(2)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <section className="panel scoreboard-panel" aria-label="Повний Scoreboard матчу">
      <div className="panel-header compact">
        <div>
          <div className="radar-title-row">
            <h3 className="panel-title">Scoreboard матчу (5 vs 5)</h3>
            <span className="pill pill-muted mono">{scoreboard.length} ГРАВЦІВ · КЛІК ДЛЯ ПЕРЕМИКАННЯ</span>
          </div>
          <p className="panel-subtitle">
            Клікніть по будь-якому гравцю, щоб миттєво перемкнути Hero Banner, 2D-радар, павутинку скілу та список помилок без повторного завантаження демки.
          </p>
        </div>
        {switchingSteamId && (
          <div className="sb-switching-badge mono" role="status" aria-live="polite">
            <span className="spinner spinner-xs" aria-hidden="true" />
            <span>Перемикання фокусу...</span>
          </div>
        )}
      </div>

      {switchError && (
        <div className="alert alert-error sb-switch-error" role="alert">
          <strong>Помилка перемикання POV:</strong> {switchError}
        </div>
      )}

      <div className="scoreboard-grid">
        {renderTeamTable(teamA, 'Команда гравця', teamScore, teamASide, true)}
        {renderTeamTable(teamB, 'Суперники', opponentScore, teamBSide, false)}
      </div>
    </section>
  );
}
