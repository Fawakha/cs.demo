import React from 'react';

function formatClock(seconds) {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function YouVsTeamPanel({
  personalAnalysis,
  teamAnalysis,
  matchVerdict,
  onInspectIncident,
  onOpenPersonalPage,
}) {
  if (!teamAnalysis && !matchVerdict) return null;

  const team = teamAnalysis || {};
  const verdict = matchVerdict || {};
  const deepCount = personalAnalysis?.deepMistakeAnalysis?.incidents?.length ?? 0;

  return (
    <section className="panel yvt-panel">
      <div className="panel-header">
        <div>
          <div className="radar-title-row">
            <h3 className="panel-title">Командний контекст і вердикт матчу</h3>
            <span className="pill pill-crimson mono">TEAM AUDIT</span>
          </div>
          <p className="panel-subtitle">
            Огляд командних провалів та стислий вердикт. Детальний розбір твоїх 6 категорій помилок і план тренування — на вкладці «Мої помилки та скіл».
          </p>
        </div>

        {onOpenPersonalPage && (
          <button
            type="button"
            className="btn btn-primary btn-compact-cta"
            onClick={onOpenPersonalPage}
          >
            <span>Мої помилки та скіл ({deepCount}) →</span>
          </button>
        )}
      </div>

      {(verdict.personalImprovements?.length > 0 || verdict.teamShortcomings?.length > 0) && (
        <div className="verdict-grid">
          <div className="verdict-box verdict-personal">
            <h4 className="verdict-title">Що підтягнути тобі</h4>
            <ul className="verdict-list">
              {(verdict.personalImprovements || []).map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="verdict-box verdict-team">
            <h4 className="verdict-title">Де просіла команда</h4>
            <ul className="verdict-list">
              {(verdict.teamShortcomings || []).map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="team-context-block">
        <div className="yvt-mini-grid team-4-grid">
          <div className="yvt-stat-box">
            <span className="yvt-stat-label">Нерозміняні смерті</span>
            <strong
              className={`yvt-stat-val mono ${
                (team.untradedDeathsNearTeammate ?? 0) > 0 ? 'text-crimson' : 'text-good'
              }`}
            >
              {team.untradedDeathsNearTeammate ?? 0}
            </strong>
            <span className="yvt-stat-sub">Тіммейт поруч (≤750u), 0 розмінів за 4.5с</span>
          </div>

          <div className="yvt-stat-box">
            <span className="yvt-stat-label">Засліплення від своїх</span>
            <strong
              className={`yvt-stat-val mono ${
                (team.teamFlashedCount ?? 0) > 0 ? 'text-amber' : 'text-good'
              }`}
            >
              {team.teamFlashedCount ?? 0} ({(team.teamFlashedTotalSeconds ?? 0).toFixed(1)}с)
            </strong>
            <span className="yvt-stat-sub">
              {(team.diedWhileTeamFlashedCount ?? 0) > 0
                ? `Смертей у білому екрані: ${team.diedWhileTeamFlashedCount}`
                : 'Без летальних тім-флешів'}
            </span>
          </div>

          <div className="yvt-stat-box">
            <span className="yvt-stat-label">Злиті раунди з перевагою</span>
            <strong
              className={`yvt-stat-val mono ${
                (team.thrownAdvantageRoundsCount ?? 0) > 0 ? 'text-crimson' : 'text-good'
              }`}
            >
              {team.thrownAdvantageRoundsCount ?? 0}
            </strong>
            <span className="yvt-stat-sub">Програні 5v3, 4v2 або 5v4 після Open Kill</span>
          </div>

          <div className="yvt-stat-box">
            <span className="yvt-stat-label">Френдлі-фаєр / Тімкіли</span>
            <strong
              className={`yvt-stat-val mono ${
                (team.teamDamageReceived ?? 0) > 0 ? 'text-crimson' : 'text-good'
              }`}
            >
              -{team.teamDamageReceived ?? 0} HP
            </strong>
            <span className="yvt-stat-sub mono">
              Тімкілів по тобі: {team.teamKillsReceived ?? 0}
            </span>
          </div>
        </div>

        {(team.teamIncidents || []).length > 0 && (
          <div className="incident-section">
            <span className="incident-heading">
              Командні інциденти матчу ({team.teamIncidents.length})
            </span>
            <div className="team-incidents-grid">
              {team.teamIncidents.map((inc, idx) => (
                <button
                  key={inc.id || `ti-${idx}`}
                  type="button"
                  className={`incident-card severity-${inc.severity || 'medium'}`}
                  onClick={() => onInspectIncident?.(inc.roundNumber, inc.timeSeconds)}
                  title="Відкрити 2D-реплей за 3 секунди до цієї події"
                >
                  <div className="incident-top">
                    <span className="incident-round mono">
                      Раунд {inc.roundNumber} · {formatClock(inc.timeSeconds)}
                    </span>
                    <span className="incident-jump display-font tabular">
                      ▶ R{inc.roundNumber} · {formatClock(inc.timeSeconds)}
                    </span>
                  </div>
                  <strong className="incident-title">{inc.title}</strong>
                  <span className="incident-desc">{inc.description}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
