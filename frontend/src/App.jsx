import React, { useMemo, useRef, useState } from 'react';
import { analyzeDemo } from './api/demoApi.js';
import { MOCK_DEMO_ANALYSIS } from './data/mockDemoData.js';
import AnalysisForm from './components/AnalysisForm.jsx';
import MetricCards from './components/MetricCards.jsx';
import TopWeapons from './components/TopWeapons.jsx';
import RadarMap from './components/RadarMap.jsx';
import UtilityPanel from './components/UtilityPanel.jsx';
import YouVsTeamPanel from './components/YouVsTeamPanel.jsx';
import RoundsTimeline from './components/RoundsTimeline.jsx';

export default function App() {
  const radarSectionRef = useRef(null);

  const [analysis, setAnalysis] = useState(null);
  const [isMockMode, setIsMockMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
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
      handleSelectRound(pickDefaultRound(result));
      setJumpRequest(null);
      setIsMockMode(false);
    } catch (err) {
      setError(
        err?.message ||
          'Не вдалося проаналізувати демку. Переконайтеся, що сервер запущений і .dem файл коректний.'
      );
    } finally {
      setIsLoading(false);
      setUploadProgress(null);
    }
  };

  const handleLoadMock = () => {
    setError('');
    setAnalysis(MOCK_DEMO_ANALYSIS);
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

  const handleInspectIncident = (roundNumber, timeSeconds) => {
    const replays = analysis?.roundReplays || [];
    const exactMatch = replays.find((r) => r.roundNumber === roundNumber);
    const targetRound = exactMatch?.roundNumber ?? pickDefaultRound(analysis);

    setSelectedRound(targetRound);
    setHoveredGrenadeId(null);
    setPinnedGrenadeId(null);

    const rewindSeconds = Math.max(0, (timeSeconds ?? 0) - 3.0);
    setJumpRequest({
      time: rewindSeconds,
      autoPlay: true,
      seq: Date.now(),
    });
    radarSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const activeHighlightedGrenadeId = hoveredGrenadeId || pinnedGrenadeId;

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

          <div className="topbar-status mono">
            <span className="status-dot" />
            <span>LOCAL PARSER ENGINE · CS2</span>
          </div>
        </div>
      </header>

      <main className="main-content">
        <AnalysisForm
          onAnalyze={handleAnalyze}
          onLoadMock={handleLoadMock}
          isLoading={isLoading}
          uploadProgress={uploadProgress}
          isMockMode={isMockMode}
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
                ? 'Читаємо тіки, траєкторії, гранати та помилки команди...'
                : `Завантажуємо .dem файл (${uploadProgress?.percent ?? 0}%)...`}
            </h3>
            <p className="panel-subtitle">
              Великі .dem файли (150–500 МБ) зазвичай передаються локально за 1–3 секунди та парсяться за кілька секунд.
            </p>
          </section>
        )}

        {!isLoading && analysis && (
          <div className="dashboard-stack">
            <MetricCards data={analysis} isMockMode={isMockMode} />

            <YouVsTeamPanel
              personalAnalysis={analysis.personalAnalysis}
              teamAnalysis={analysis.teamAnalysis}
              matchVerdict={analysis.matchVerdict}
              onInspectIncident={handleInspectIncident}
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
                roundReplays={analysis.roundReplays || []}
                selectedRound={selectedRoundReplay?.roundNumber ?? null}
                onSelectRound={handleSelectRound}
                jumpRequest={jumpRequest}
                highlightedGrenadeId={activeHighlightedGrenadeId}
                onClearHighlightedGrenade={() => {
                  setHoveredGrenadeId(null);
                  setPinnedGrenadeId(null);
                }}
              />
            </div>

            <UtilityPanel
              summary={analysis.summary}
              selectedRoundReplay={selectedRoundReplay}
              selectedRoundNumber={selectedRoundReplay?.roundNumber ?? null}
              highlightedGrenadeId={activeHighlightedGrenadeId}
              onHoverGrenade={setHoveredGrenadeId}
              onSelectGrenade={handleSelectGrenade}
            />

            <RoundsTimeline rounds={analysis.rounds} />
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
                <h4>Розбір «Ти vs Команда» + 2D-реплей</h4>
                <p>
                  Оцінюйте контр-стрейф, особисті помилки й командні провали, та клікайте по інцидентах для миттєвого переходу в 2D-реплей.
                </p>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
