using System.Text.Json;
using CS2DemoPulse.Api.Models;

namespace CS2DemoPulse.Api.Services;

/// <summary>
/// Stores lightweight match summaries (~0.5-1 KB per match, no raw radar frames)
/// in %LocalAppData%\CS2DemoPulse\history.json with deduplication by file SHA-256 + SteamID.
/// </summary>
public sealed class MatchHistoryService
{
    private const int MaxStoredMatches = 250;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        WriteIndented = true,
    };

    private readonly SemaphoreSlim _mutex = new(1, 1);
    private readonly string _historyFilePath;

    public MatchHistoryService()
    {
        var localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        var baseDir = !string.IsNullOrWhiteSpace(localAppData)
            ? Path.Combine(localAppData, "CS2DemoPulse")
            : Path.Combine(AppContext.BaseDirectory, "data");
        _historyFilePath = Path.Combine(baseDir, "history.json");
    }

    public async Task<List<MatchHistoryEntry>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        await _mutex.WaitAsync(cancellationToken);
        try
        {
            var list = await ReadEntriesUnsafeAsync(cancellationToken);
            return list
                .OrderByDescending(e => e.AnalyzedAtUtc)
                .ToList();
        }
        finally
        {
            _mutex.Release();
        }
    }

    public async Task<MatchHistoryEntry> RecordAnalysisAsync(
        DemoAnalysisResponse analysis,
        string fileSha256,
        string displayFileName,
        CancellationToken cancellationToken = default)
    {
        var hashPrefix = !string.IsNullOrWhiteSpace(fileSha256) && fileSha256.Length >= 16
            ? fileSha256[..16]
            : (fileSha256 ?? string.Empty);
        var dedupKey = $"{hashPrefix}:{analysis.SteamId}";

        var result = analysis.TeamScore > analysis.OpponentScore
            ? "Win"
            : analysis.TeamScore < analysis.OpponentScore
                ? "Loss"
                : "Draw";

        var mechanics = analysis.AdvancedAnalytics.MechanicsBreakdown;
        var effectivePreAim = mechanics.MedianPreAimDegrees > 0
            ? mechanics.MedianPreAimDegrees
            : mechanics.AvgPreAimDegrees;

        var entry = new MatchHistoryEntry
        {
            Id = Guid.NewGuid().ToString("N")[..12],
            DedupKey = dedupKey,
            AnalyzedAtUtc = DateTime.UtcNow,
            FileName = string.IsNullOrWhiteSpace(displayFileName)
                ? Path.GetFileName(analysis.FilePath)
                : displayFileName,
            SteamId = analysis.SteamId,
            PlayerName = analysis.PlayerName,
            MapName = analysis.MapName,
            TeamScore = analysis.TeamScore,
            OpponentScore = analysis.OpponentScore,
            Result = result,
            Kills = analysis.Summary.Kills,
            Deaths = analysis.Summary.Deaths,
            Assists = analysis.Summary.Assists,
            KdRatio = analysis.Summary.KdRatio,
            Adr = analysis.Summary.Adr,
            HsPercent = analysis.Summary.HeadshotPercentage,
            KastPercent = analysis.AdvancedAnalytics.GameSenseAnalytics.KastPercent,
            CounterStrafePercent = analysis.PersonalAnalysis.CounterStrafeAccuracyPercent,
            AvgPreAimDegrees = effectivePreAim,
            MedianPreAimDegrees = mechanics.PreAimSamples > 0 ? effectivePreAim : null,
            AvgTimeToDamageMs = analysis.PersonalAnalysis.DeepMistakeAnalysis.AvgTimeToDamageMs,
            AimScore = analysis.PersonalAnalysis.SkillProfile.AimScore,
            PositioningScore = analysis.PersonalAnalysis.SkillProfile.PositioningScore,
            UtilityScore = analysis.PersonalAnalysis.SkillProfile.UtilityScore,
            ImpactScore = analysis.PersonalAnalysis.SkillProfile.ImpactScore,
            MistakesCount = analysis.PersonalAnalysis.DeepMistakeAnalysis.Incidents.Count,
        };

        await _mutex.WaitAsync(cancellationToken);
        try
        {
            var list = await ReadEntriesUnsafeAsync(cancellationToken);
            var existingIdx = list.FindIndex(x =>
                !string.IsNullOrEmpty(x.DedupKey)
                && string.Equals(x.DedupKey, dedupKey, StringComparison.OrdinalIgnoreCase));

            if (existingIdx >= 0)
            {
                // Preserve original ID and timestamp if re-analyzing the exact same match
                entry.Id = list[existingIdx].Id;
                entry.AnalyzedAtUtc = list[existingIdx].AnalyzedAtUtc;
                list[existingIdx] = entry;
            }
            else
            {
                list.Add(entry);
            }

            list = list
                .OrderByDescending(e => e.AnalyzedAtUtc)
                .Take(MaxStoredMatches)
                .ToList();

            await WriteEntriesUnsafeAsync(list, cancellationToken);
            return entry;
        }
        finally
        {
            _mutex.Release();
        }
    }

    public async Task<bool> DeleteAsync(string id, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(id))
        {
            return false;
        }

        await _mutex.WaitAsync(cancellationToken);
        try
        {
            var list = await ReadEntriesUnsafeAsync(cancellationToken);
            var removed = list.RemoveAll(x => string.Equals(x.Id, id.Trim(), StringComparison.OrdinalIgnoreCase));
            if (removed == 0)
            {
                return false;
            }

            await WriteEntriesUnsafeAsync(list, cancellationToken);
            return true;
        }
        finally
        {
            _mutex.Release();
        }
    }

    private async Task<List<MatchHistoryEntry>> ReadEntriesUnsafeAsync(CancellationToken cancellationToken)
    {
        try
        {
            if (!File.Exists(_historyFilePath))
            {
                return new List<MatchHistoryEntry>();
            }

            await using var fs = new FileStream(
                _historyFilePath,
                FileMode.Open,
                FileAccess.Read,
                FileShare.Read,
                bufferSize: 16 * 1024,
                useAsync: true);

            var data = await JsonSerializer.DeserializeAsync<List<MatchHistoryEntry>>(fs, JsonOptions, cancellationToken);
            return data ?? new List<MatchHistoryEntry>();
        }
        catch
        {
            return new List<MatchHistoryEntry>();
        }
    }

    private async Task WriteEntriesUnsafeAsync(List<MatchHistoryEntry> entries, CancellationToken cancellationToken)
    {
        var dir = Path.GetDirectoryName(_historyFilePath);
        if (!string.IsNullOrWhiteSpace(dir))
        {
            Directory.CreateDirectory(dir);
        }

        var tmpPath = _historyFilePath + ".tmp";
        await using (var fs = new FileStream(
            tmpPath,
            FileMode.Create,
            FileAccess.Write,
            FileShare.None,
            bufferSize: 16 * 1024,
            useAsync: true))
        {
            await JsonSerializer.SerializeAsync(fs, entries, JsonOptions, cancellationToken);
            await fs.FlushAsync(cancellationToken);
        }

        File.Move(tmpPath, _historyFilePath, overwrite: true);
    }
}
