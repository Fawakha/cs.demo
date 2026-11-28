const API_BASE = import.meta.env.PROD
  ? ''
  : (import.meta.env.VITE_API_URL || 'http://localhost:5055').replace(/\/$/, '');

const ANALYZE_ENDPOINT = `${API_BASE}/api/demo/analyze`;
const PLAYERS_ENDPOINT = `${API_BASE}/api/demo/players`;

function postFormWithProgress({ url, formData, totalBytes, onProgress, signal }) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);

    const onAbortSignal = () => {
      xhr.abort();
    };

    if (signal) {
      if (signal.aborted) {
        reject(new DOMException('Запит скасовано.', 'AbortError'));
        return;
      }
      signal.addEventListener('abort', onAbortSignal, { once: true });
    }

    const cleanup = () => {
      if (signal) {
        signal.removeEventListener('abort', onAbortSignal);
      }
    };

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable || typeof onProgress !== 'function') {
        return;
      }

      const percent = Math.min(100, Math.round((event.loaded / event.total) * 100));
      onProgress({
        phase: percent >= 100 ? 'parsing' : 'uploading',
        percent,
        loaded: event.loaded,
        total: event.total,
      });
    };

    xhr.upload.onload = () => {
      if (typeof onProgress === 'function') {
        onProgress({
          phase: 'parsing',
          percent: 100,
          loaded: totalBytes,
          total: totalBytes,
        });
      }
    };

    xhr.onload = () => {
      cleanup();
      let payload = null;
      try {
        payload = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        payload = null;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(payload);
        return;
      }

      const message =
        payload?.error ||
        payload?.detail ||
        payload?.title ||
        `Помилка сервера (${xhr.status}). Перевірте, чи запущений бекенд.`;
      reject(new Error(message));
    };

    xhr.onerror = () => {
      cleanup();
      reject(
        new Error(
          'Не вдалося підключитися до сервера аналізу. Переконайтеся, що CS2DemoPulse запущений.'
        )
      );
    };

    xhr.onabort = () => {
      cleanup();
      reject(new DOMException('Запит скасовано.', 'AbortError'));
    };

    xhr.send(formData);
  });
}

export function fetchDemoPlayers({ demoFile, onProgress, signal }) {
  const formData = new FormData();
  formData.append('demoFile', demoFile);

  return postFormWithProgress({
    url: PLAYERS_ENDPOINT,
    formData,
    totalBytes: demoFile.size,
    onProgress,
    signal,
  });
}

export function analyzeDemo({ demoFile, steamId, onProgress, signal }) {
  const formData = new FormData();
  formData.append('demoFile', demoFile);
  formData.append('steamId', steamId.trim());

  return postFormWithProgress({
    url: ANALYZE_ENDPOINT,
    formData,
    totalBytes: demoFile.size,
    onProgress,
    signal,
  });
}
