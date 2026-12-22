import React, { useEffect, useMemo, useRef, useState } from 'react';
import { analyzeDemo, switchDemoPlayer } from './api/demoApi.js';
import { MOCK_DEMO_ANALYSIS, buildMockAnalysisForPlayer } from './data/mockDemoData.js';
import AnalysisForm from './components/AnalysisForm.jsx';
import MetricCards from './components/MetricCards.jsx';
import MatchHeroBanner from './components/MatchHeroBanner.jsx';
import MatchScoreboard from './components/MatchScoreboard.jsx';
import TopWeapons from './components/TopWeapons.jsx';
import RadarMap from './components/RadarMap.jsx';
import UtilityPanel from './components/UtilityPanel.jsx';
import YouVsTeamPanel from './components/YouVsTeamPanel.jsx';
import PersonalMistakesPage from './components/PersonalMistakesPage.jsx';
import RoundsTimeline from './components/RoundsTimeline.jsx';
import TacticBoard from './components/TacticBoard.jsx';
import ProgressPage from './components/ProgressPage.jsx';

export default function App() {
  const radarSectionRef = useRef(null);
  const jumpScrollTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (jumpScrollTimerRef.current) {
        clearTimeout(jumpScrollTimerRef.current);
      }
    };
  }, []);

  const [mainSection, setMainSection] = useState('demo'); // 'demo' | 'tactics' | 'progress'
  const [analysis, setAnalysis] = useState(null);
  const [activePage, setActivePage] = useState('overview'); // 'overview' | 'mistakes'
  const [jumpedFromMistakes, setJumpedFromMistakes] = useState(false);

  const [isMockMode, setIsMockMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [switchingSteamId, setSwitchingSteamId] = useState(null);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [error, setError] = useState('');
  const [selectedRound, setSelectedRound] = useState(null);
  const [jumpRequest, setJumpRequest] = useState(null);
  const [hoveredGrenadeId, setHoveredGrenadeId] = useState(null);
  const [pinnedGrenadeId, setPinnedGrenadeId] = useState(null);

  const pickDefaultRound = (data) => {
    const replays = data?.roundReplays || [];
    const firstWithFrames = replays.find((r) => r.frames && r.frames.length > 0);
    return firstWithFrames?.roundNumber ?? replays[0]?.roundNumber ?? 1;
  };

  const handleSelectRound = (roundNum) => {
    setSelectedRound(roundNum);
    setJumpRequest(null);
    setHoveredGrenadeId(null);
    setPinnedGrenadeId(null);
  };

  const handleAnalyze = async ({ demoFile, steamId }) => {
    setIsLoading(true);
    setError('');
    setUploadProgress({
      phase: 'uploading',
      percent: 0,
      loaded: 0,
      total: demoFile.size,
    });

    try {
      const result = await analyzeDemo({
        demoFile,
        steamId,
        onProgress: (progress) => setUploadProgress(progress),
      });
      setAnalysis(result);
      setActivePage('overview');
      setJumpedFromMistakes(false);
      handleSelectRound(pickDefaultRound(result));
      setJumpRequest(null);
      setIsMockMode(false);
      setHistoryRefreshKey((k) => k + 1);
    } catch (err) {
      setError(
        err?.message ||
          'Не вдалося проаналізувати демку. Переконайтеся, що сервер запущений і файл коректний.'
      );
    } finally {
      setIsLoading(false);
      setUploadProgress(null);
    }
  };

  const handleSwitchPlayer = async (targetSteamId) => {
    if (!analysis || !targetSteamId || targetSteamId === analysis.steamId || switchingSteamId) {
      return;
    }

    if (isMockMode) {
      const switched = buildMockAnalysisForPlayer(targetSteamId);
      setAnalysis(switched);
      setJumpedFromMistakes(false);
      setJumpRequest(null);
      setHoveredGrenadeId(null);
      setPinnedGrenadeId(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (!analysis.sessionId) {
      setError('Кеш сесії відсутній — завантажте демку ще раз, щоб перемикати гравців.');
      return;
    }

    setSwitchingSteamId(targetSteamId);
    setError('');
    try {
      const next = await switchDemoPlayer({
        sessionId: analysis.sessionId,
        steamId: targetSteamId,
      });
      setAnalysis(next);
      setJumpedFromMistakes(false);
      setJumpRequest(null);
      setHoveredGrenadeId(null);
      setPinnedGrenadeId(null);
      const stillHasRound = (next.roundReplays || []).some(
        (r) => r.roundNumber === selectedRound
      );
      if (!stillHasRound) {
        handleSelectRound(pickDefaultRound(next));
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(
        err?.message || 'Не вдалося перемкнути розбір на обраного гравця.'
      );
    } finally {
      setSwitchingSteamId(null);
    }
  };

  const handleLoadMock = () => {
    setError('');
    setAnalysis(MOCK_DEMO_ANALYSIS);
    setActivePage('overview');
    setJumpedFromMistakes(false);
    handleSelectRound(pickDefaultRound(MOCK_DEMO_ANALYSIS));
    setJumpRequest(null);
    setIsMockMode(true);
  };

  const selectedRoundReplay = useMemo(() => {
    const replays = analysis?.roundReplays || [];
    if (replays.length === 0) return null;
    return (
      replays.find((r) => r.roundNumber === selectedRound) ||
      replays.find((r) => r.frames && r.frames.length > 0) ||
      replays[0]
    );
  }, [analysis, selectedRound]);

  const handleSelectGrenade = (grenade) => {
    if (!grenade) return;
    setPinnedGrenadeId(grenade.id || null);
    const det = grenade.detonateTimeSeconds ?? grenade.startSeconds ?? 0;
    const throwSec =
      grenade.throwTimeSeconds != null && grenade.throwTimeSeconds <= det
        ? grenade.throwTimeSeconds
        : Math.max(0, det - 1.2);
    setJumpRequest({ time: throwSec, autoPlay: false, seq: Date.now() });
    radarSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const jumpToRadarMoment = (roundNumber, timeSeconds, fromMistakesPage) => {
    const replays = analysis?.roundReplays || [];
    const exactMatch = replays.find((r) => r.roundNumber === roundNumber);
    const targetRound = exactMatch?.roundNumber ?? pickDefaultRound(analysis);

    setSelectedRound(targetRound);
    setHoveredGrenadeId(null);
    setPinnedGrenadeId(null);
    setJumpedFromMistakes(Boolean(fromMistakesPage));
    setActivePage('overview');

    const rewindSeconds = Math.max(0, (timeSeconds ?? 0) - 3.0);
    setJumpRequest({
      time: rewindSeconds,
      autoPlay: true,
      seq: Date.now(),
    });

    // Wait a tick if switching from Page 2 -> Page 1 so radarRef is mounted
    if (jumpScrollTimerRef.current) {
      clearTimeout(jumpScrollTimerRef.current);
    }
    jumpScrollTimerRef.current = setTimeout(() => {
      radarSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      jumpScrollTimerRef.current = null;
    }, 60);
  };

  const activeHighlightedGrenadeId = hoveredGrenadeId || pinnedGrenadeId;
  const totalMistakesCount = analysis?.personalAnalysis?.deepMistakeAnalysis?.incidents?.length ?? 0;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <span className="pulse-bar b1" />
              <span className="pulse-bar b2" />
              <span className="pulse-bar b3" />
            </div>
            <div>
              <h1 className="brand-title">
                CS2<span className="brand-accent">DemoPulse</span>
              </h1>
              <p className="brand-tagline">Локальна кіберспортивна аналітика .dem файлів</p>
            </div>
          </div>

          <nav className="header-nav" aria-label="Головні розділи">
            <button
              type="button"
              className={`header-nav-btn ${mainSection === 'demo' ? 'active' : ''}`}
              onClick={() => {
                setMainSection('demo');
                setJumpRequest(null);
              }}
            >
              Аналіз демки
            </button>
            <button
              type="button"
              className={`header-nav-btn ${mainSection === 'tactics' ? 'active' : ''}`}
              onClick={() => {
                setMainSection('tactics');
                setJumpRequest(null);
              }}
            >
              Тактична дошка
            </button>
            <button
              type="button"
              className={`header-nav-btn ${mainSection === 'progress' ? 'active' : ''}`}
              onClick={() => {
                setMainSection('progress');
                setJumpRequest(null);
              }}
            >
              Мій прогрес
            </button>
          </nav>

          <div className="topbar-status mono">
            <span>Офлайн · CS2</span>
          </div>
        </div>
      </header>

      <main className="main-content">
        {mainSection === 'tactics' ? (
          <TacticBoard />
        ) : mainSection === 'progress' ? (
          <ProgressPage isMockMode={isMockMode} refreshKey={historyRefreshKey} />
        ) : (
          <>
            {analysis ? (
              <details
                key={`${analysis.filePath || 'mock'}-${analysis.steamId || ''}`}
                className="analysis-drawer"
                open={isLoading}
              >
                <summary className="analysis-drawer-bar">
                  <div className="analysis-drawer-meta">
                    <span className="analysis-drawer-file mono" title={analysis.filePath}>
                      {(analysis.filePath || 'demo.dem').split(/[\\/]/).pop()}
                    </span>
                    <span className="meta-dot">·</span>
                    <span className="mono">{analysis.mapName || 'CS2'}</span>
                    <span className="meta-dot">·</span>
                    <span>{analysis.playerName || analysis.steamId}</span>
                    {isMockMode && <span className="pill pill-amber mono">MOCK</span>}
                  </div>
                  <span className="analysis-drawer-trigger">
                    Завантажити іншу демку <span aria-hidden="true">▾</span>
                  </span>
                </summary>
                <div className="analysis-drawer-body">
                  <AnalysisForm
                    onAnalyze={handleAnalyze}
                    onLoadMock={handleLoadMock}
                    isLoading={isLoading}
                    uploadProgress={uploadProgress}
                    isMockMode={isMockMode}
                    activeSteamId={analysis?.steamId || ''}
                    mockPlayers={isMockMode ? MOCK_DEMO_ANALYSIS.players : null}
                    mockMapName={isMockMode ? MOCK_DEMO_ANALYSIS.mapName : null}
                  />
                </div>
              </details>
            ) : (
              <AnalysisForm
                onAnalyze={handleAnalyze}
                onLoadMock={handleLoadMock}
                isLoading={isLoading}
                uploadProgress={uploadProgress}
                isMockMode={isMockMode}
                activeSteamId={analysis?.steamId || ''}
                mockPlayers={isMockMode ? MOCK_DEMO_ANALYSIS.players : null}
                mockMapName={isMockMode ? MOCK_DEMO_ANALYSIS.mapName : null}
              />
            )}

        {error && (
          <div className="alert alert-error alert-with-action" role="alert">
            <div>
              <strong>Помилка аналізу:</strong> {error}
              <div className="alert-recovery-hint">
                Перевірте, що файл має формат <code className="mono">.dem</code>,{' '}
                <code className="mono">.dem.zst</code> або <code className="mono">.dem.bz2</code> (до 1 ГБ) і локальний сервер запущений.
              </div>
            </div>
            {!analysis && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleLoadMock}
              >
                Відкрити демо-приклад
              </button>
            )}
          </div>
        )}

        {!isLoading && analysis && (
          <div className="dashboard-stack">
            {/* Match Hero Banner right below compact drawer */}
            <MatchHeroBanner data={analysis} isMockMode={isMockMode} />

            {/* Slim Underline Match View Navigation */}
            <nav className="page-nav-bar" role="tablist" aria-label="Навігація по розділах аналізу">
              <button
                type="button"
                role="tab"
                aria-selected={activePage === 'overview'}
                className={`page-nav-tab ${activePage === 'overview' ? 'active' : ''}`}
                onClick={() => {
                  setActivePage('overview');
                  setJumpedFromMistakes(false);
                  setJumpRequest(null);
                }}
              >
                <span className="page-nav-icon" aria-hidden="true">◎</span>
                <span className="page-nav-label">Огляд матчу та 2D-радар</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activePage === 'mistakes'}
                className={`page-nav-tab ${activePage === 'mistakes' ? 'active' : ''}`}
                onClick={() => {
                  setActivePage('mistakes');
                  setJumpedFromMistakes(false);
                  setJumpRequest(null);
                }}
              >
                <span className="page-nav-icon" aria-hidden="true">⚡</span>
                <span className="page-nav-label">Мої помилки та скіл</span>
                <span className="page-nav-badge mono">{totalMistakesCount}</span>
              </button>
            </nav>

            {activePage === 'overview' ? (
              <>
                <MetricCards data={analysis} isMockMode={isMockMode} />

                <YouVsTeamPanel
                  personalAnalysis={analysis.personalAnalysis}
                  teamAnalysis={analysis.teamAnalysis}
                  matchVerdict={analysis.matchVerdict}
                  onInspectIncident={(r, t) => jumpToRadarMoment(r, t, false)}
                  onOpenPersonalPage={() => {
                    setActivePage('mistakes');
                    setJumpedFromMistakes(false);
                    setJumpRequest(null);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />

                {/* Tightly coupled 2D Radar + Match Utility summary */}
                <div className="radar-utility-group" ref={radarSectionRef}>
                  <RadarMap
                    mapName={analysis.mapName}
                    targetSteamId={analysis.steamId}
                    radarEvents={analysis.radarEvents || []}
                    heatmapPoints={analysis.heatmapPoints || []}
                    roundReplays={analysis.roundReplays || []}
                    selectedRound={selectedRoundReplay?.roundNumber ?? null}
                    onSelectRound={handleSelectRound}
                    jumpRequest={jumpRequest}
                    highlightedGrenadeId={activeHighlightedGrenadeId}
                    onHoverGrenade={setHoveredGrenadeId}
                    onPinGrenade={setPinnedGrenadeId}
                    onClearHighlightedGrenade={() => {
                      setHoveredGrenadeId(null);
                      setPinnedGrenadeId(null);
                    }}
                    showBackToMistakes={jumpedFromMistakes}
                    onBackToMistakes={() => {
                      setActivePage('mistakes');
                      setJumpedFromMistakes(false);
                      setJumpRequest(null);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  />

                  <UtilityPanel
                    summary={analysis.summary}
                    selectedRoundReplay={selectedRoundReplay}
                    selectedRoundNumber={selectedRoundReplay?.roundNumber ?? null}
                    highlightedGrenadeId={activeHighlightedGrenadeId}
                    onHoverGrenade={setHoveredGrenadeId}
                    onSelectGrenade={handleSelectGrenade}
                  />
                </div>

                <MatchScoreboard
                  scoreboard={analysis.scoreboard || []}
                  activeSteamId={analysis.steamId}
                  teamScore={analysis.teamScore}
                  opponentScore={analysis.opponentScore}
                  switchingSteamId={switchingSteamId}
                  onSwitchPlayer={handleSwitchPlayer}
                  canSwitch={isMockMode || Boolean(analysis.sessionId)}
                />

                <div className="dashboard-grid">
                  <TopWeapons weapons={analysis.topWeapons} />
                  <section className="panel insights-panel">
                    <div className="panel-header compact">
                      <div>
                        <h3 className="panel-title">Пульс таймінгів</h3>
                        <p className="panel-subtitle">Швидка діагностика позиціонування та перших дуелей</p>
                      </div>
                    </div>

                    <div className="insight-list">
                      <div className="insight-item">
                        <span className="insight-label">Середній час смерті</span>
                        <span className="insight-value mono">
                          {analysis.summary.avgDeathTimeSeconds !== null &&
                          analysis.summary.avgDeathTimeSeconds !== undefined
                            ? `${analysis.summary.avgDeathTimeSeconds.toFixed(1)}с`
                            : '—'}
                        </span>
                      </div>
                      <div className="insight-item">
                        <span className="insight-label">Ранні смерті (&lt;25с)</span>
                        <span
                          className={`insight-value mono ${
                            analysis.summary.earlyDeathsCount > 0 ? 'text-danger' : 'text-good'
                          }`}
                        >
                          {analysis.summary.earlyDeathsCount} / {analysis.summary.deaths} смертей
                        </span>
                      </div>
                      <div className="insight-item">
                        <span className="insight-label">Баланс Open Duels</span>
                        <span className="insight-value mono">
                          <span className="text-good">+{analysis.summary.openKills}</span> /{' '}
                          <span className="text-danger">-{analysis.summary.openDeaths}</span>
                        </span>
                      </div>
                      <div className="insight-item">
                        <span className="insight-label">Файл демки</span>
                        <span className="insight-file mono" title={analysis.filePath}>
                          {analysis.filePath.split(/[\\/]/).pop()}
                        </span>
                      </div>
                    </div>
                  </section>
                </div>

                <RoundsTimeline rounds={analysis.rounds} />
              </>
            ) : (
              <PersonalMistakesPage
                personalAnalysis={analysis.personalAnalysis}
                advancedAnalytics={analysis.advancedAnalytics}
                onInspectMistake={(r, t) => jumpToRadarMoment(r, t, true)}
              />
            )}
          </div>
        )}

        {!isLoading && !analysis && (
          <section className="panel onboarding-panel">
            <div className="onboarding-grid">
              <div className="onboarding-card">
                <span className="step-num mono">Valve Premier / MM</span>
                <h3>Де знайти локальні реплеї</h3>
                <p>
                  Скачані в CS2 матчі зберігаються у <code className="mono">game/csgo/replays</code> у форматі{' '}
                  <code className="mono">.dem</code> або <code className="mono">.dem.bz2</code> — просто перетягніть файл вище.
                </p>
              </div>
              <div className="onboarding-card">
                <span className="step-num mono">FACEIT · Без розпакування</span>
                <h3>Пряма підтримка .dem.zst</h3>
                <p>
                  Архіви FACEIT розпаковуються на льоту, список реальних гравців матчу визначається автоматично без пошуку SteamID64.
                </p>
              </div>
              <div className="onboarding-card">
                <span className="step-num mono">Офлайн-розбір</span>
                <h3>2D-реплей + розбір «Ти vs Команда»</h3>
                <p>
                  Переглядайте пораундовий 2D-радар, 6 категорій особистих помилок із переходом за 3с до моменту та перемикайте POV усіх 10 гравців.
                </p>
              </div>
            </div>
          </section>
        )}
          </>
        )}
      </main>
    </div>
  );
}
