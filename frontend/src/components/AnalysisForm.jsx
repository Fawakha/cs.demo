import React, { useEffect, useRef, useState } from 'react';
import { fetchDemoPlayers } from '../api/demoApi.js';

const STEAM_ID_STORAGE_KEY = 'cs2demopulse_steam_id';
const MAX_UPLOAD_BYTES = 1024 * 1024 * 1024; // 1 GB

function isSupportedDemoFile(fileName) {
  const lower = (fileName || '').toLowerCase();
  return lower.endsWith('.dem') || lower.endsWith('.dem.zst') || lower.endsWith('.dem.bz2');
}

function getDemoFileBadge(fileName) {
  const lower = (fileName || '').toLowerCase();
  if (lower.endsWith('.dem.zst')) return '.ZST';
  if (lower.endsWith('.dem.bz2')) return '.BZ2';
  return '.DEM';
}

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 МБ';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(2)} ГБ`;
  }
  return `${mb.toFixed(1)} МБ`;
}

export default function AnalysisForm({
  onAnalyze,
  onLoadMock,
  isLoading,
  uploadProgress,
  isMockMode,
  activeSteamId = '',
  mockPlayers = null,
  mockMapName = null,
}) {
  const fileInputRef = useRef(null);
  const playersAbortRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [steamId, setSteamId] = useState(() => localStorage.getItem(STEAM_ID_STORAGE_KEY) || '');
  const [rememberSteamId, setRememberSteamId] = useState(true);
  const [validationError, setValidationError] = useState('');

  const [detectedPlayers, setDetectedPlayers] = useState([]);
  const [detectedMapName, setDetectedMapName] = useState('');
  const [isScanningPlayers, setIsScanningPlayers] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [playersError, setPlayersError] = useState('');

  useEffect(() => {
    if (!isMockMode && activeSteamId && activeSteamId !== steamId) {
      setSteamId(activeSteamId);
    }
  }, [activeSteamId, isMockMode]);

  useEffect(() => {
    return () => {
      playersAbortRef.current?.abort();
    };
  }, []);

  const loadPlayersFromDemo = async (file) => {
    playersAbortRef.current?.abort();
    const controller = new AbortController();
    playersAbortRef.current = controller;

    setIsScanningPlayers(true);
    setScanProgress(0);
    setPlayersError('');
    setDetectedPlayers([]);
    setDetectedMapName('');

    try {
      const response = await fetchDemoPlayers({
        demoFile: file,
        signal: controller.signal,
        onProgress: (p) => setScanProgress(p.percent),
      });

      const list = Array.isArray(response?.players) ? response.players : [];
      setDetectedPlayers(list);
      setDetectedMapName(response?.mapName || '');

      if (list.length === 0) {
        setPlayersError(
          'Не вдалося знайти реальних гравців автоматично — введіть SteamID64 вручну.'
        );
      }
    } catch (err) {
      if (err?.name === 'AbortError') {
        return;
      }
      setPlayersError(
        err?.message ||
          'Не вдалося автоматично зчитати гравців. Ви можете ввести SteamID64 вручну.'
      );
    } finally {
      if (playersAbortRef.current === controller) {
        setIsScanningPlayers(false);
      }
    }
  };

  const validateAndSelectFile = (file) => {
    setValidationError('');
    if (!file) return;

    if (!isSupportedDemoFile(file.name)) {
      setValidationError('Підтримуються файли .dem, .dem.zst (FACEIT) та .dem.bz2 (Valve).');
      return;
    }

    if (file.size === 0) {
      setValidationError('Обраний файл порожній.');
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      setValidationError('Розмір файлу перевищує ліміт 1 ГБ.');
      return;
    }

    setSelectedFile(file);
    loadPlayersFromDemo(file);
  };

  const handleFileInputChange = (e) => {
    const file = e.target.files?.[0];
    validateAndSelectFile(file);
    e.target.value = '';
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLoading) setIsDragActive(true);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLoading && !isDragActive) setIsDragActive(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget)) return;
    setIsDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (isLoading) return;

    const file = e.dataTransfer?.files?.[0];
    validateAndSelectFile(file);
  };

  const handleOpenPicker = () => {
    if (!isLoading) {
      fileInputRef.current?.click();
    }
  };

  const handleDropzoneKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleOpenPicker();
    }
  };

  const handleClearFile = (e) => {
    e.stopPropagation();
    playersAbortRef.current?.abort();
    setSelectedFile(null);
    setDetectedPlayers([]);
    setDetectedMapName('');
    setPlayersError('');
    setIsScanningPlayers(false);
    setValidationError('');
  };

  const handleSteamIdChange = (e) => {
    const next = e.target.value.replace(/\s+/g, '');
    setSteamId(next);
    if (rememberSteamId) {
      if (next.trim()) {
        localStorage.setItem(STEAM_ID_STORAGE_KEY, next.trim());
      } else {
        localStorage.removeItem(STEAM_ID_STORAGE_KEY);
      }
    }
  };

  const handleToggleRemember = (e) => {
    const checked = e.target.checked;
    setRememberSteamId(checked);
    if (checked && steamId.trim()) {
      localStorage.setItem(STEAM_ID_STORAGE_KEY, steamId.trim());
    } else if (!checked) {
      localStorage.removeItem(STEAM_ID_STORAGE_KEY);
    }
  };

  const handleSelectPlayer = (player) => {
    setSteamId(player.steamId);
    setValidationError('');
    if (rememberSteamId) {
      localStorage.setItem(STEAM_ID_STORAGE_KEY, player.steamId);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setValidationError('');

    const cleanSteamId = steamId.trim();

    if (!selectedFile) {
      setValidationError('Перетягніть або оберіть файл .dem, .dem.zst або .dem.bz2 для аналізу.');
      return;
    }

    if (!/^\d{17}$/.test(cleanSteamId)) {
      setValidationError('Оберіть гравця зі списку або введіть 17-значний SteamID64.');
      return;
    }

    if (rememberSteamId) {
      localStorage.setItem(STEAM_ID_STORAGE_KEY, cleanSteamId);
    }

    onAnalyze({ demoFile: selectedFile, steamId: cleanSteamId });
  };

  const handleClearSteamId = () => {
    setSteamId('');
    localStorage.removeItem(STEAM_ID_STORAGE_KEY);
  };

  const progressPercent = uploadProgress?.percent ?? 0;
  const isParsingPhase = uploadProgress?.phase === 'parsing';

  const displayedPlayers = detectedPlayers;
  const displayedMap = detectedPlayers.length > 0 ? detectedMapName : '';
  const cleanSteamId = steamId.trim();
  const isSteamIdMissingFromDemo =
    !isScanningPlayers &&
    displayedPlayers.length > 0 &&
    Boolean(cleanSteamId) &&
    !displayedPlayers.some((p) => String(p.steamId) === cleanSteamId);

  return (
    <section className="panel form-panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Аналіз демки CS2</h2>
          <p className="panel-subtitle">
            Перетягніть <code className="mono">.dem</code>, <code className="mono">.dem.zst</code> (FACEIT) або{' '}
            <code className="mono">.dem.bz2</code> (Valve) файл до 1 ГБ — розпакування та список гравців підвантажаться автоматично.
          </p>
        </div>
        <button
          type="button"
          className={`btn btn-ghost ${isMockMode ? 'btn-ghost-active' : ''}`}
          onClick={onLoadMock}
          disabled={isLoading}
        >
          {isMockMode ? 'Переглядається демо-приклад' : 'Завантажити приклад звіту'}
        </button>
      </div>

      <form className="analysis-form" onSubmit={handleSubmit}>
        <div className="form-grid upload-grid">
          <div className="field">
            <span className="field-label">Демо-файл Counter-Strike 2 (.dem / .dem.zst / .dem.bz2)</span>

            <input
              ref={fileInputRef}
              type="file"
              accept=".dem,.zst,.bz2"
              className="sr-only"
              onChange={handleFileInputChange}
              disabled={isLoading}
            />

            <div
              role="button"
              tabIndex={isLoading ? -1 : 0}
              className={[
                'dropzone',
                isDragActive ? 'dropzone-active' : '',
                selectedFile ? 'dropzone-selected' : '',
                isLoading ? 'dropzone-disabled' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={handleOpenPicker}
              onKeyDown={handleDropzoneKeyDown}
              onDragEnter={handleDragEnter}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              {selectedFile ? (
                <div className="dropzone-file">
                  <div className="file-badge mono">{getDemoFileBadge(selectedFile.name)}</div>
                  <div className="file-meta">
                    <span className="file-name mono" title={selectedFile.name}>
                      {selectedFile.name}
                    </span>
                    <span className="file-size mono">
                      {formatBytes(selectedFile.size)} · Натисніть, щоб замінити
                    </span>
                  </div>
                  {!isLoading && (
                    <button
                      type="button"
                      className="btn-remove-file"
                      onClick={handleClearFile}
                      aria-label="Прибрати обраний файл"
                      title="Прибрати файл"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ) : (
                <div className="dropzone-empty">
                  <div className="dropzone-icon" aria-hidden="true">
                    ⬆
                  </div>
                  <div className="dropzone-text">
                    <strong>Перетягніть .dem / .dem.zst / .dem.bz2 сюди</strong> або{' '}
                    <span className="dropzone-link">оберіть на диску</span>
                  </div>
                  <div className="dropzone-hint mono">
                    .dem · .dem.zst (FACEIT) · .dem.bz2 (Valve) · до 1 ГБ
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="field steam-field">
            <div className="field-label-row">
              <label htmlFor="steam-id" className="field-label">
                SteamID64 гравця <span className="label-muted">(або оберіть нижче)</span>
              </label>
              {steamId && (
                <button
                  type="button"
                  className="text-action"
                  onClick={handleClearSteamId}
                  disabled={isLoading}
                >
                  Очистити
                </button>
              )}
            </div>
            <input
              id="steam-id"
              type="text"
              className="input mono"
              placeholder="76561198084219504"
              value={steamId}
              onChange={handleSteamIdChange}
              disabled={isLoading}
              inputMode="numeric"
            />
            <label className="checkbox-row compact-checkbox">
              <input
                type="checkbox"
                checked={rememberSteamId}
                onChange={handleToggleRemember}
                disabled={isLoading}
              />
              <span>Запам’ятати мій SteamID64</span>
            </label>
          </div>
        </div>

        {(isScanningPlayers || displayedPlayers.length > 0 || playersError) && (
          <div className="players-detector">
            {isScanningPlayers && (
              <div className="players-loading" aria-live="polite">
                <span className="spinner spinner-cyan" aria-hidden="true" />
                <span>
                  Зчитування списку гравців...
                  {scanProgress > 0 && scanProgress < 100 ? ` (${scanProgress}%)` : ''}
                </span>
              </div>
            )}

            {!isScanningPlayers && displayedPlayers.length > 0 && (
              <>
                <div className="players-header">
                  <div className="players-title-group">
                    <span className="players-title">
                      Оберіть гравця матчу
                      {!selectedFile && isMockMode ? ' (демо-список)' : ''}
                    </span>
                    {displayedMap && (
                      <span className="pill pill-muted mono">{displayedMap}</span>
                    )}
                  </div>
                  <span className="players-count mono">
                    Знайдено: {displayedPlayers.length}
                  </span>
                </div>

                <div className="players-chips" role="listbox" aria-label="Гравці матчу">
                  {displayedPlayers.map((player) => {
                    const isSelected = cleanSteamId === String(player.steamId);
                    const sideKey = (player.team || 'unknown').toLowerCase();
                    return (
                      <button
                        key={player.steamId}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={[
                          'player-chip',
                          `player-chip-${sideKey}`,
                          isSelected ? 'active' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        onClick={() => handleSelectPlayer(player)}
                        disabled={isLoading}
                        title={`${player.name} (${player.steamId})`}
                      >
                        {player.team && player.team !== 'Unknown' && (
                          <span className={`chip-side side-${sideKey} mono`}>
                            {player.team}
                          </span>
                        )}
                        <span className="chip-name">{player.name}</span>
                      </button>
                    );
                  })}
                </div>

                {isSteamIdMissingFromDemo && (
                  <div className="players-mismatch-warning" role="status" aria-live="polite">
                    Вказаний <code className="mono">{cleanSteamId}</code> відсутній у цій демці — оберіть потрібного гравця зі списку вище перед запуском аналізу.
                  </div>
                )}
              </>
            )}

            {!isScanningPlayers && playersError && (
              <div className="players-error">{playersError}</div>
            )}
          </div>
        )}

        {isLoading && (
          <div className="upload-progress-box" aria-live="polite">
            <div className="upload-progress-top">
              <span className="upload-progress-label">
                {isParsingPhase
                  ? 'Файл передано — парсинг тіків та подій CS2...'
                  : 'Відправка файлу на локальний парсер...'}
              </span>
              <span className="upload-progress-meta mono">
                {isParsingPhase
                  ? '100%'
                  : `${progressPercent}% (${formatBytes(uploadProgress?.loaded)} / ${formatBytes(uploadProgress?.total || selectedFile?.size)})`}
              </span>
            </div>
            <div className="upload-progress-track">
              <div
                className={`upload-progress-fill ${isParsingPhase ? 'parsing' : ''}`}
                style={{ width: `${Math.max(4, progressPercent)}%` }}
              />
            </div>
          </div>
        )}

        <div className="form-footer">
          <span className="form-tip">
            Демки з Valve Premier/MM зазвичай знаходяться у папці{' '}
            <code className="mono">game/csgo/replays</code>.
          </span>

          <button
            type="submit"
            className={`btn ${selectedFile ? 'btn-primary' : 'btn-pending'}`}
            disabled={isLoading || isScanningPlayers}
          >
            {isLoading ? (
              <>
                <span className="spinner" aria-hidden="true" />
                <span>
                  {isParsingPhase ? 'Парсинг демки...' : `Завантаження ${progressPercent}%`}
                </span>
              </>
            ) : (
              <>
                <span className="btn-icon" aria-hidden="true">▶</span>
                <span>Аналізувати демку</span>
              </>
            )}
          </button>
        </div>

        {validationError && (
          <div className="alert alert-warning" role="alert">
            {validationError}
          </div>
        )}
      </form>
    </section>
  );
}
