namespace CS2DemoPulse.Api.Services;

public sealed class CachedDemoSession
{
    public required string SessionId { get; init; }
    public required string DemFilePath { get; init; }
    public required string DisplayFileName { get; init; }
    public required string FileSha256 { get; init; }
    public DateTime CreatedAtUtc { get; init; } = DateTime.UtcNow;

    internal int ActiveReaders;
    internal bool PendingDelete;
}

/// <summary>
/// Keeps at most one extracted .dem file cached in Temp for the active browser session
/// so switching between any of the 10 players in the Scoreboard requires zero re-upload.
/// Uses an active-reader lease counter so concurrent switch-player reads never trigger
/// Windows file-lock IOExceptions or leave orphaned temp files behind.
/// </summary>
public sealed class DemoSessionCacheService : IDisposable
{
    public sealed class SessionLease : IDisposable
    {
        private readonly DemoSessionCacheService _owner;
        private CachedDemoSession? _session;

        internal SessionLease(DemoSessionCacheService owner, CachedDemoSession session)
        {
            _owner = owner;
            _session = session;
        }

        public CachedDemoSession Session => _session ?? throw new ObjectDisposedException(nameof(SessionLease));

        public void Dispose()
        {
            var session = Interlocked.Exchange(ref _session, null);
            if (session is not null)
            {
                _owner.ReleaseSession(session);
            }
        }
    }

    private readonly object _gate = new();
    private CachedDemoSession? _current;
    private long _nextUploadSequence;
    private long _currentSequence;

    public long BeginUploadSequence() => Interlocked.Increment(ref _nextUploadSequence);

    public string? StoreSession(
        string demFilePath,
        string displayFileName,
        string fileSha256,
        long? uploadSequence = null)
    {
        var seq = uploadSequence ?? Interlocked.Increment(ref _nextUploadSequence);
        var sessionId = Guid.NewGuid().ToString("N");
        var next = new CachedDemoSession
        {
            SessionId = sessionId,
            DemFilePath = demFilePath,
            DisplayFileName = displayFileName,
            FileSha256 = fileSha256,
            CreatedAtUtc = DateTime.UtcNow,
        };

        string? deleteNowPath = null;
        lock (_gate)
        {
            if (seq < _currentSequence)
            {
                return null;
            }

            if (_current is not null && !string.Equals(_current.DemFilePath, demFilePath, StringComparison.OrdinalIgnoreCase))
            {
                if (_current.ActiveReaders > 0)
                {
                    _current.PendingDelete = true;
                }
                else
                {
                    deleteNowPath = _current.DemFilePath;
                }
            }
            _current = next;
            _currentSequence = seq;
        }

        if (!string.IsNullOrEmpty(deleteNowPath))
        {
            SafeDelete(deleteNowPath);
        }

        return sessionId;
    }

    public bool TryAcquireSession(string sessionId, out SessionLease? lease)
    {
        lock (_gate)
        {
            if (_current is not null
                && !_current.PendingDelete
                && string.Equals(_current.SessionId, sessionId, StringComparison.Ordinal)
                && File.Exists(_current.DemFilePath))
            {
                _current.ActiveReaders++;
                lease = new SessionLease(this, _current);
                return true;
            }
        }

        lease = null;
        return false;
    }

    private void ReleaseSession(CachedDemoSession session)
    {
        string? deletePath = null;
        lock (_gate)
        {
            session.ActiveReaders = Math.Max(0, session.ActiveReaders - 1);
            if (session.ActiveReaders == 0 && session.PendingDelete)
            {
                deletePath = session.DemFilePath;
            }
        }

        if (!string.IsNullOrEmpty(deletePath))
        {
            SafeDelete(deletePath);
        }
    }

    public void Clear()
    {
        string? deleteNowPath = null;
        lock (_gate)
        {
            if (_current is not null)
            {
                if (_current.ActiveReaders > 0)
                {
                    _current.PendingDelete = true;
                }
                else
                {
                    deleteNowPath = _current.DemFilePath;
                }
                _current = null;
            }
        }

        if (!string.IsNullOrEmpty(deleteNowPath))
        {
            SafeDelete(deleteNowPath);
        }
    }

    /// <summary>
    /// Safely removes orphaned CS2DemoPulse temp files (strictly matching "cs2dp_*")
    /// left behind in %TEMP% by previous crashed or force-killed runs.
    /// Never touches any other OS or user files.
    /// </summary>
    public static void CleanupOrphanedTempFiles(DateTime currentProcessStartUtc, TimeSpan? minAge = null)
    {
        try
        {
            var tempDir = Path.GetTempPath();
            if (string.IsNullOrWhiteSpace(tempDir) || !Directory.Exists(tempDir))
            {
                return;
            }

            var cutoffUtc = minAge is { Ticks: > 0 } age
                ? currentProcessStartUtc - age
                : currentProcessStartUtc;

            foreach (var filePath in Directory.EnumerateFiles(tempDir, "cs2dp_*"))
            {
                try
                {
                    var fileName = Path.GetFileName(filePath);
                    if (string.IsNullOrWhiteSpace(fileName)
                        || !fileName.StartsWith("cs2dp_", StringComparison.OrdinalIgnoreCase))
                    {
                        continue;
                    }

                    var lastWriteUtc = File.GetLastWriteTimeUtc(filePath);
                    var createdUtc = File.GetCreationTimeUtc(filePath);
                    if (lastWriteUtc < cutoffUtc && createdUtc < cutoffUtc)
                    {
                        File.Delete(filePath);
                    }
                }
                catch
                {
                    // Skip locked or already-removed file without failing startup
                }
            }
        }
        catch
        {
            // Ignore temp directory enumeration issues on startup
        }
    }

    public void Dispose() => Clear();

    private static void SafeDelete(string path)
    {
        try
        {
            if (File.Exists(path))
            {
                File.Delete(path);
            }
        }
        catch
        {
            // Ignore cleanup failures for temporary session file
        }
    }
}
