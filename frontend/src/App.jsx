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
              onClick={() => setMainSection('demo')}
            >
              Аналіз демки
            </button>
            <button
              type="button"
              className={`header-nav-btn ${mainSection === 'tactics' ? 'active' : ''}`}
              onClick={() => setMainSection('tactics')}
            >
              Тактична дошка
            </button>
            <button
              type="button"
              className={`header-nav-btn ${mainSection === 'progress' ? 'active' : ''}`}
              onClick={() => setMainSection('progress')}
            >
              Мій прогрес
            </button>
          </nav>

          <div className="topbar-status mono">
            <span className="status-dot" />
            <span>LOCAL PARSER ENGINE · CS2</span>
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

        {error && (
          <div className="alert alert-error" role="alert">
            <strong>Помилка аналізу:</strong> {error}
          </div>
        )}

        {isLoading && (
          <section className="panel loading-panel">
            <div className="loading-pulse" />
            <h3>
              {uploadProgress?.phase === 'parsing'
                ? 'Читаємо тіки, траєкторії, гранати та глибокий аналіз помилок...'
                : `Завантажуємо .dem файл (${uploadProgress?.percent ?? 0}%)...`}
            </h3>
            <p className="panel-subtitle">
              Великі .dem файли (150–500 МБ) зазвичай передаються локально за 1–3 секунди та парсяться за кілька секунд.
            </p>
          </section>
        )}

        {!isLoading && analysis && (
          <div className="dashboard-stack">
            {/* Match Hero Banner right below header/form */}
            <MatchHeroBanner data={analysis} isMockMode={isMockMode} />

            {/* Prominent Two-Page Navigation Bar */}
            <nav className="page-nav-bar" aria-label="Навігація по розділах аналізу">
              <button
                type="button"
                className={`page-nav-tab ${activePage === 'overview' ? 'active' : ''}`}
                onClick={() => {
                  setActivePage('overview');
                  setJumpedFromMistakes(false);
                }}
              >
                <span className="page-nav-icon" aria-hidden="true">◎</span>
                <span className="page-nav-label">Огляд матчу та 2D-радар</span>
              </button>

              <button
                type="button"
                className={`page-nav-tab ${activePage === 'mistakes' ? 'active' : ''}`}
                onClick={() => {
                  setActivePage('mistakes');
                  setJumpedFromMistakes(false);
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
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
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

                <div ref={radarSectionRef}>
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
                    onClearHighlightedGrenade={() => {
                      setHoveredGrenadeId(null);
                      setPinnedGrenadeId(null);
                    }}
                    showBackToMistakes={jumpedFromMistakes}
                    onBackToMistakes={() => {
                      setActivePage('mistakes');
                      setJumpedFromMistakes(false);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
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

                <UtilityPanel
                  summary={analysis.summary}
                  selectedRoundReplay={selectedRoundReplay}
                  selectedRoundNumber={selectedRoundReplay?.roundNumber ?? null}
                  highlightedGrenadeId={activeHighlightedGrenadeId}
                  onHoverGrenade={setHoveredGrenadeId}
                  onSelectGrenade={handleSelectGrenade}
                />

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
                <span className="step-num mono">01</span>
                <h4>Перетягніть .dem файл</h4>
                <p>
                  Оберіть або перетягніть скачаний реплей CS2 до 1 ГБ прямо у браузер — файл обробляється локально та автоматично очищується.
                </p>
              </div>
              <div className="onboarding-card">
                <span className="step-num mono">02</span>
                <h4>Оберіть свій нік зі списку</h4>
                <p>
                  Список реальних гравців матчу визначається автоматично — достатньо клікнути по своєму ніку без пошуку SteamID64.
                </p>
              </div>
              <div className="onboarding-card">
                <span className="step-num mono">03</span>
                <h4>2D-реплей + Глибокий розбір помилок</h4>
                <p>
                  Аналізуйте пораундовий 2D-реплей, 6 категорій особистих помилок (спина, перепік, спрей, анти-еко, TTD) та план тренування.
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
