import React from 'react';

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

export default function YouVsTeamPanel({
  personalAnalysis,
  teamAnalysis,
  matchVerdict,
  onInspectIncident,
}) {
  if (!personalAnalysis && !teamAnalysis) return null;

  const personal = personalAnalysis || {};
  const team = teamAnalysis || {};
  const verdict = matchVerdict || {};
  const skill = personal.skillProfile || {
    aimScore: 0,
    positioningScore: 0,
    utilityScore: 0,
    impactScore: 0,
  };
  const mk = personal.multiKillRounds || {};

  const skillBars = [
    { label: 'Aim & Mechanics', value: skill.aimScore ?? 0 },
    { label: 'Positioning', value: skill.positioningScore ?? 0 },
    { label: 'Utility Usage', value: skill.utilityScore ?? 0 },
    { label: 'Round Impact', value: skill.impactScore ?? 0 },
  ];

  const multiKillSummary = [
    mk.twoKills ? `${mk.twoKills}×2K` : null,
    mk.threeKills ? `${mk.threeKills}×3K` : null,
    mk.fourKills ? `${mk.fourKills}×4K` : null,
    mk.fiveKills ? `${mk.fiveKills}×5K` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <section className="panel yvt-panel">
      <div className="panel-header">
        <div>
          <div className="radar-title-row">
            <h3 className="panel-title">Розбір: Ти vs Команда</h3>
            <span className="pill pill-crimson mono">IMPACT &amp; BLAME AUDIT</span>
          </div>
          <p className="panel-subtitle">
            Об’єктивне розділення особистих помилок і командних провалів. Клікніть по будь-якому інциденту, щоб відкрити 2D-реплей за 3 секунди до події.
          </p>
        </div>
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

      <div className="yvt-columns">
        {/* LEFT COLUMN: Personal Skills & Mistakes */}
        <div className="yvt-col">
          <div className="yvt-col-head">
            <h4 className="yvt-col-title">Твої помилки та механіка</h4>
            <span className="pill pill-muted mono">
              {(personal.personalMistakes || []).length} інцид.
            </span>
          </div>

          <div className="skill-bars-grid">
            {skillBars.map((bar) => {
              const tone = getScoreTone(bar.value);
              return (
                <div key={bar.label} className="skill-bar-item">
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

          <div className="yvt-mini-grid">
            <div className="yvt-stat-box">
              <span className="yvt-stat-label">Контр-стрейф</span>
              <strong className="yvt-stat-val mono">
                {(personal.counterStrafeAccuracyPercent ?? 0).toFixed(1)}%
              </strong>
              <span className="yvt-stat-sub mono">
                {personal.runningShots ?? 0} пострілів на бігу
              </span>
            </div>

            <div className="yvt-stat-box">
              <span className="yvt-stat-label">Клатчі (1vX)</span>
              <strong className="yvt-stat-val mono text-good">
                {personal.clutchesWon ?? 0} / {personal.clutchesAttempted ?? 0}
              </strong>
              <span className="yvt-stat-sub mono">
                {multiKillSummary || '0 мультікілів'}
              </span>
            </div>

            <div className="yvt-stat-box">
              <span className="yvt-stat-label">Гранати в руках / Перезарядка</span>
              <strong
                className={`yvt-stat-val mono ${
                  (personal.diedWithGrenadeInHand ?? 0) + (personal.diedWhileReloading ?? 0) > 0
                    ? 'text-crimson'
                    : 'text-good'
                }`}
              >
                {personal.diedWithGrenadeInHand ?? 0} / {personal.diedWhileReloading ?? 0}
              </strong>
              <span className="yvt-stat-sub">Смертей у невдалий таймінг</span>
            </div>

            <div className="yvt-stat-box">
              <span className="yvt-stat-label">Невикористаний Utility</span>
              <strong className="yvt-stat-val mono text-amber">
                ${(personal.unusedUtilityTotalValue ?? 0).toLocaleString('en-US')}
              </strong>
              <span className="yvt-stat-sub mono">
                {personal.diedWithUnusedUtilityCount ?? 0} гранат · {personal.selfFlashCount ?? 0} самофлеш · {personal.dryEarlyDeathCount ?? 0} сухих &lt;25с
              </span>
            </div>
          </div>

          <div className="incident-section">
            <span className="incident-heading">Твої ключові помилки</span>
            {(personal.personalMistakes || []).length === 0 ? (
              <div className="empty-state compact-empty">
                Критичних особистих помилок (граната в руках, перезарядка, сухі ранні смерті) не зафіксовано.
              </div>
            ) : (
              <div className="incident-list">
                {personal.personalMistakes.map((inc, idx) => (
                  <button
                    key={inc.id || `pm-${idx}`}
                    type="button"
                    className={`incident-card severity-${inc.severity || 'medium'}`}
                    onClick={() => onInspectIncident?.(inc.roundNumber, inc.timeSeconds)}
                    title="Відкрити 2D-реплей за 3 секунди до цієї події"
                  >
                    <div className="incident-top">
                      <span className="incident-round mono">
                        Раунд {inc.roundNumber} ({formatClock(inc.timeSeconds)})
                      </span>
                      <span className="incident-jump mono">▶ 2D (-3с)</span>
                    </div>
                    <strong className="incident-title">{inc.title}</strong>
                    <span className="incident-desc">{inc.description}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Team Failures */}
        <div className="yvt-col">
          <div className="yvt-col-head">
            <h4 className="yvt-col-title">Промахи команди</h4>
            <span className="pill pill-crimson mono">
              {(team.teamIncidents || []).length} інцид.
            </span>
          </div>

          <div className="yvt-mini-grid">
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

          <div className="incident-section">
            <span className="incident-heading">Командні інциденти матчу</span>
            {(team.teamIncidents || []).length === 0 ? (
              <div className="empty-state compact-empty">
                Командних провалів (нерозміняних смертей, тім-флешів, злитих переваг чи френдлі-фаєру) не зафіксовано.
              </div>
            ) : (
              <div className="incident-list">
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
                        Раунд {inc.roundNumber} ({formatClock(inc.timeSeconds)})
                      </span>
                      <span className="incident-jump mono">▶ 2D (-3с)</span>
                    </div>
                    <strong className="incident-title">{inc.title}</strong>
                    <span className="incident-desc">{inc.description}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
