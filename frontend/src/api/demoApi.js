const API_BASE = import.meta.env.PROD
  ? ''
  : (import.meta.env.VITE_API_URL || 'http://localhost:5055').replace(/\/$/, '');

const ANALYZE_ENDPOINT = `${API_BASE}/api/demo/analyze`;
const PLAYERS_ENDPOINT = `${API_BASE}/api/demo/players`;
const SWITCH_PLAYER_ENDPOINT = `${API_BASE}/api/demo/switch-player`;
const HISTORY_ENDPOINT = `${API_BASE}/api/history`;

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
      let parseFailed = false;
      try {
        payload = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        parseFailed = true;
        payload = null;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        if (parseFailed || !payload || typeof payload !== 'object' || Array.isArray(payload)) {
          reject(
            new Error(
              'Сервер повернув некоректну або порожню JSON-відповідь. Перевірте стан локального бекенду.'
            )
          );
          return;
        }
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

export async function switchDemoPlayer({ sessionId, steamId, signal }) {
  const res = await fetch(SWITCH_PLAYER_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, steamId: String(steamId).trim() }),
    signal,
  });

  let payload = null;
  let parseFailed = false;
  try {
    payload = await res.json();
  } catch {
    parseFailed = true;
    payload = null;
  }

  if (!res.ok) {
    throw new Error(
      payload?.error ||
        payload?.detail ||
        payload?.title ||
        `Не вдалося перемкнути гравця (${res.status}).`
    );
  }

  if (parseFailed || !payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error(
      'Сервер повернув некоректну або порожню відповідь при перемиканні гравця.'
    );
  }

  return payload;
}

export async function fetchMatchHistory({ signal } = {}) {
  const res = await fetch(HISTORY_ENDPOINT, { method: 'GET', signal });
  if (!res.ok) {
    throw new Error(`Не вдалося завантажити історію матчів (${res.status}).`);
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    throw new Error('Сервер повернув пошкоджений JSON історії матчів.');
  }
  if (!data || typeof data !== 'object' || !Array.isArray(data)) {
    throw new Error('Сервер повернув некоректний формат історії матчів.');
  }
  return data;
}

export async function deleteMatchHistoryItem(id) {
  const res = await fetch(`${HISTORY_ENDPOINT}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    let payload = null;
    try {
      payload = await res.json();
    } catch {
      payload = null;
    }
    throw new Error(payload?.error || `Не вдалося видалити запис (${res.status}).`);
  }
  return true;
}
