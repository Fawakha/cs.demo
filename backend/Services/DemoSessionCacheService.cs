namespace CS2DemoPulse.Api.Services;

public sealed class CachedDemoSession
{
    public required string SessionId { get; init; }
    public required string DemFilePath { get; init; }
    public required string DisplayFileName { get; init; }
    public required string FileSha256 { get; init; }
    public DateTime CreatedAtUtc { get; init; } = DateTime.UtcNow;
}

/// <summary>
/// Keeps at most one extracted .dem file cached in Temp for the active browser session
/// so switching between any of the 10 players in the Scoreboard requires zero re-upload.
/// Always deletes previous session files on new upload and cleans up on shutdown.
/// </summary>
public sealed class DemoSessionCacheService : IDisposable
{
    private readonly object _gate = new();
    private CachedDemoSession? _current;

    public string StoreSession(string demFilePath, string displayFileName, string fileSha256)
    {
        var sessionId = Guid.NewGuid().ToString("N");
        var next = new CachedDemoSession
        {
            SessionId = sessionId,
            DemFilePath = demFilePath,
            DisplayFileName = displayFileName,
            FileSha256 = fileSha256,
            CreatedAtUtc = DateTime.UtcNow,
        };

        string? oldPath = null;
        lock (_gate)
        {
            if (_current is not null && !string.Equals(_current.DemFilePath, demFilePath, StringComparison.OrdinalIgnoreCase))
            {
                oldPath = _current.DemFilePath;
            }
            _current = next;
        }

        if (!string.IsNullOrEmpty(oldPath))
        {
            SafeDelete(oldPath);
        }

        return sessionId;
    }

    public bool TryGetSession(string sessionId, out CachedDemoSession? session)
    {
        lock (_gate)
        {
            if (_current is not null
                && string.Equals(_current.SessionId, sessionId, StringComparison.Ordinal)
                && File.Exists(_current.DemFilePath))
            {
                session = _current;
                return true;
            }
        }

        session = null;
        return false;
    }

    public void Clear()
    {
        string? oldPath = null;
        lock (_gate)
        {
            oldPath = _current?.DemFilePath;
            _current = null;
        }

        if (!string.IsNullOrEmpty(oldPath))
        {
            SafeDelete(oldPath);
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
