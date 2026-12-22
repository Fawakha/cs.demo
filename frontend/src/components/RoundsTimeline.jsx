import React, { useMemo, useState } from 'react';

const MAX_ROUND_SECONDS = 115;
const EARLY_DEATH_THRESHOLD = 25;

function formatSec(sec) {
  if (sec === null || sec === undefined) return '—';
  return `${sec.toFixed(1)}с`;
}

function getMarkerOffset(seconds) {
  const clamped = Math.max(0, Math.min(seconds, MAX_ROUND_SECONDS));
  return `${(clamped / MAX_ROUND_SECONDS) * 100}%`;
}

export default function RoundsTimeline({ rounds = [], onInspectMoment = null }) {
  const [filter, setFilter] = useState('all');
  const [expandedRound, setExpandedRound] = useState(null);

  const counts = useMemo(() => {
    return {
      all: rounds.length,
      early: rounds.filter((r) => r.isEarlyDeath).length,
      open: rounds.filter((r) => r.isOpenKill || r.isOpenDeath).length,
      multi: rounds.filter((r) => r.kills >= 2).length,
    };
  }, [rounds]);

  const filteredRounds = useMemo(() => {
    switch (filter) {
      case 'early':
        return rounds.filter((r) => r.isEarlyDeath);
      case 'open':
        return rounds.filter((r) => r.isOpenKill || r.isOpenDeath);
      case 'multi':
        return rounds.filter((r) => r.kills >= 2);
      default:
        return rounds;
    }
  }, [rounds, filter]);

  const earlyZoneWidth = `${(EARLY_DEATH_THRESHOLD / MAX_ROUND_SECONDS) * 100}%`;

  return (
    <section className="panel rounds-panel">
      <div className="panel-header rounds-header">
        <div>
          <h3 className="panel-title">Пораундовий таймлайн дуелей</h3>
          <p className="panel-subtitle">
            Час вказано у секундах після завершення freeze time. Червоним підсвічено ранні смерті до 25-ї секунди.
          </p>
        </div>

        <div className="filter-tabs" role="tablist" aria-label="Фільтр раундів">
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            className={`filter-tab ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            Усі <span className="mono">{counts.all}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'early'}
            className={`filter-tab danger ${filter === 'early' ? 'active' : ''}`}
            onClick={() => setFilter('early')}
          >
            Смерті &lt;25с <span className="mono">{counts.early}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'open'}
            className={`filter-tab ${filter === 'open' ? 'active' : ''}`}
            onClick={() => setFilter('open')}
          >
            Open Duels <span className="mono">{counts.open}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'multi'}
            className={`filter-tab ${filter === 'multi' ? 'active' : ''}`}
            onClick={() => setFilter('multi')}
          >
            2+ Кіли <span className="mono">{counts.multi}</span>
          </button>
        </div>
      </div>

      <div className="timeline-legend">
        <span className="legend-item">
          <span className="legend-dot kill" /> Кіл
        </span>
        <span className="legend-item">
          <span className="legend-dot open-kill" /> Open Kill
        </span>
        <span className="legend-item">
          <span className="legend-dot death" /> Смерть
        </span>
        <span className="legend-item">
          <span className="legend-zone" /> Зона ранніх смертей (0–25с)
        </span>
      </div>

      {filteredRounds.length === 0 ? (
        <div className="empty-state">За обраним фільтром раундів не знайдено.</div>
      ) : (
        <div className="table-scroll rounds-table-scroll">
          <table className="rounds-table">
            <thead>
              <tr>
                <th>Раунд</th>
                <th>Результат</th>
                <th>Кіли</th>
                <th>Зброя</th>
                <th>Перша дія / Смерть</th>
                <th className="timeline-col-head">
                  <div className="timeline-head-label">Таймлайн раунду</div>
                  <div className="timeline-ticks timeline-ticks-head mono">
                    <span className="tl-tick-start">0с</span>
                    <span className="tl-tick-mark" style={{ left: '21.74%' }}>25с</span>
                    <span className="tl-tick-mark" style={{ left: '52.17%' }}>60с</span>
                    <span className="tl-tick-end">115с</span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredRounds.map((round) => {
                const isExpanded = expandedRound === round.roundNumber;
                const toggleRow = () =>
                  setExpandedRound(isExpanded ? null : round.roundNumber);
                const rowClasses = [
                  'round-row',
                  round.isEarlyDeath ? 'early-death-row' : '',
                  isExpanded ? 'expanded' : '',
                ]
                  .filter(Boolean)
                  .join(' ');

                return (
                  <React.Fragment key={round.roundNumber}>
                    <tr
                      className={rowClasses}
                      tabIndex={0}
                      aria-expanded={isExpanded}
                      onClick={toggleRow}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          toggleRow();
                        }
                      }}
                      title="Натисніть, щоб розкрити деталі подій у раунді"
                    >
                      <td className="mono">
                        <div className="round-num-cell">
                          <span className="round-expand-chevron" aria-hidden="true">
                            {isExpanded ? '▾' : '▸'}
                          </span>
                          <span className="round-num">R{round.roundNumber}</span>
                          <span className={`side-tag side-${(round.playerSide || '').toLowerCase()}`}>
                            {round.playerSide}
                          </span>
                        </div>
                      </td>

                      <td>
                        {round.result === 'Win' || round.result === 'Loss' ? (
                          <span
                            className={`result-badge ${
                              round.result === 'Win' ? 'win' : 'loss'
                            }`}
                          >
                            {round.result === 'Win' ? 'Перемога' : 'Поразка'}
                          </span>
                        ) : (
                          <span className="pill pill-muted mono">—</span>
                        )}
                      </td>

                      <td className="mono">
                        <div className="kills-cell">
                          <span className={`kills-count ${round.kills >= 2 ? 'multi' : ''}`}>
                            {round.kills}
                          </span>
                          {round.isOpenKill && <span className="micro-badge ok">OK</span>}
                          {round.isOpenDeath && <span className="micro-badge od">OD</span>}
                        </div>
                      </td>

                      <td>
                        {round.weapons && round.weapons.length > 0 ? (
                          <div className="weapon-chips">
                            {round.weapons.map((w) => (
                              <span key={w} className="weapon-chip">
                                {w}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>

                      <td className="mono timing-cell">
                        <div className="timing-stack">
                          {round.firstActionSeconds !== null && round.firstActionSeconds !== undefined ? (
                            <span
                              className={
                                round.firstActionType === 'Death' && round.isEarlyDeath
                                  ? 'text-danger strong'
                                  : ''
                              }
                            >
                              {round.firstActionType === 'Kill' ? 'Кіл' : 'Смерть'}:{' '}
                              {formatSec(round.firstActionSeconds)}
                            </span>
                          ) : (
                            <span className="muted">Без подій</span>
                          )}

                          {round.died && round.firstActionType !== 'Death' && (
                            <span
                              className={`timing-sub ${
                                round.isEarlyDeath ? 'text-danger strong' : 'muted'
                              }`}
                            >
                              Смерть: {formatSec(round.deathSeconds)}
                            </span>
                          )}

                          {round.isEarlyDeath && (
                            <span className="early-badge">Рання смерть &lt;25с</span>
                          )}
                        </div>
                      </td>

                      <td className="timeline-cell">
                        <div className="timeline-bar">
                          <div
                            className="timeline-early-zone"
                            style={{ width: earlyZoneWidth }}
                          />
                          <div
                            className="timeline-threshold-line"
                            style={{ left: earlyZoneWidth }}
                          />
                          {(round.events || []).map((ev, index) => (
                            <span
                              key={`${round.roundNumber}-${index}`}
                              className={`timeline-marker ${
                                ev.type === 'Death'
                                  ? round.isEarlyDeath
                                    ? 'marker-early-death'
                                    : 'marker-death'
                                  : ev.isOpening
                                    ? 'marker-open-kill'
                                    : 'marker-kill'
                              }`}
                              style={{ left: getMarkerOffset(ev.seconds) }}
                              title={`${ev.type === 'Kill' ? 'Кіл' : 'Смерть'} на ${formatSec(ev.seconds)} · ${ev.weapon}${ev.headshot ? ' (HS)' : ''}${ev.opponent ? ` vs ${ev.opponent}` : ''}`}
                            />
                          ))}
                        </div>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="round-detail-row">
                        <td colSpan={6}>
                          <div className="round-detail-box">
                            <div className="round-detail-top">
                              <div className="round-detail-summary mono">
                                <span>Шкода: {round.damage} HP</span>
                                <span>Асисти: {round.assists}</span>
                                <span>Переможець раунду: {round.winnerSide}</span>
                                <span>Статус: {round.died ? 'Загинув' : 'Вижив'}</span>
                              </div>
                              {onInspectMoment && (
                                <button
                                  type="button"
                                  className="btn-round-2d mono"
                                  onClick={() =>
                                    onInspectMoment(
                                      round.roundNumber,
                                      round.firstActionSeconds ?? 0
                                    )
                                  }
                                  title={`Відкрити раунд R${round.roundNumber} у 2D-реплеї (-3с)`}
                                >
                                  ▶ R{round.roundNumber} у 2D
                                </button>
                              )}
                            </div>

                            {round.events && round.events.length > 0 ? (
                              <div className="event-feed">
                                {round.events.map((ev, idx) =>
                                  onInspectMoment ? (
                                    <button
                                      key={idx}
                                      type="button"
                                      className={`event-chip event-chip-btn ${
                                        ev.type === 'Death' ? 'event-death' : 'event-kill'
                                      }`}
                                      onClick={() =>
                                        onInspectMoment(round.roundNumber, ev.seconds ?? 0)
                                      }
                                      title="Перейти в 2D-реплей за 3с до цієї події"
                                    >
                                      <span className="mono event-time">{formatSec(ev.seconds)}</span>
                                      <span className="event-label">
                                        {ev.type === 'Kill' ? 'Кіл' : 'Смерть'}
                                        {ev.isOpening ? ' (Opening)' : ''}
                                      </span>
                                      <span className="event-weapon">{ev.weapon}</span>
                                      {ev.headshot && <span className="hs-tag">HS</span>}
                                      {ev.opponent && (
                                        <span className="event-opp">vs {ev.opponent}</span>
                                      )}
                                      <span className="event-jump-arrow mono" aria-hidden="true">
                                        ▶
                                      </span>
                                    </button>
                                  ) : (
                                    <div
                                      key={idx}
                                      className={`event-chip ${
                                        ev.type === 'Death' ? 'event-death' : 'event-kill'
                                      }`}
                                    >
                                      <span className="mono event-time">{formatSec(ev.seconds)}</span>
                                      <span className="event-label">
                                        {ev.type === 'Kill' ? 'Кіл' : 'Смерть'}
                                        {ev.isOpening ? ' (Opening)' : ''}
                                      </span>
                                      <span className="event-weapon">{ev.weapon}</span>
                                      {ev.headshot && <span className="hs-tag">HS</span>}
                                      {ev.opponent && (
                                        <span className="event-opp">vs {ev.opponent}</span>
                                      )}
                                    </div>
                                  )
                                )}
                              </div>
                            ) : (
                              <div className="muted">
                                У цьому раунді гравець не робив кілів і не гинув.
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
