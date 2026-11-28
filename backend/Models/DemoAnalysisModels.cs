namespace CS2DemoPulse.Api.Models;

public sealed class DemoPlayerInfo
{
    public string SteamId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Team { get; set; } = "Unknown";
}

public sealed class DemoPlayersResponse
{
    public string FileName { get; set; } = string.Empty;
    public string MapName { get; set; } = string.Empty;
    public List<DemoPlayerInfo> Players { get; set; } = new();
}

public sealed class DemoAnalysisResponse
{
    public string FilePath { get; set; } = string.Empty;
    public string SteamId { get; set; } = string.Empty;
    public string PlayerName { get; set; } = string.Empty;
    public string MapName { get; set; } = string.Empty;
    public int TotalRounds { get; set; }
    public int TeamScore { get; set; }
    public int OpponentScore { get; set; }
    public PlayerSummaryStats Summary { get; set; } = new();
    public List<WeaponStat> TopWeapons { get; set; } = new();
    public List<RoundBreakdown> Rounds { get; set; } = new();
    public List<RadarEvent> RadarEvents { get; set; } = new();
}

public sealed class RadarEvent
{
    public float? AttackerX { get; set; }
    public float? AttackerY { get; set; }
    public float? VictimX { get; set; }
    public float? VictimY { get; set; }
    public bool IsPlayerKill { get; set; }
    public bool IsEarlyDeath { get; set; }
    public bool IsHeadshot { get; set; }
    public bool IsOpening { get; set; }
    public string Weapon { get; set; } = string.Empty;
    public int RoundNumber { get; set; }
    public double RoundTimeSeconds { get; set; }
    public string? Opponent { get; set; }
    public string PlayerSide { get; set; } = "Unknown";
}

public sealed class PlayerSummaryStats
{
    public int Kills { get; set; }
    public int Deaths { get; set; }
    public int Assists { get; set; }
    public double KdRatio { get; set; }
    public int TotalDamage { get; set; }
    public double Adr { get; set; }
    public int Headshots { get; set; }
    public double HeadshotPercentage { get; set; }
    public int OpenKills { get; set; }
    public int OpenDeaths { get; set; }
    public double OpenDuelsWinrate { get; set; }
    public int EarlyDeathsCount { get; set; }
    public double? AvgDeathTimeSeconds { get; set; }
}

public sealed class WeaponStat
{
    public string Weapon { get; set; } = string.Empty;
    public string RawWeapon { get; set; } = string.Empty;
    public int Kills { get; set; }
    public int Headshots { get; set; }
    public double HeadshotPercentage { get; set; }
    public double SharePercentage { get; set; }
}

public sealed class RoundBreakdown
{
    public int RoundNumber { get; set; }
    public string PlayerSide { get; set; } = "Unknown";
    public string Result { get; set; } = "Unknown";
    public string WinnerSide { get; set; } = "Unknown";
    public int Kills { get; set; }
    public int Assists { get; set; }
    public int Damage { get; set; }
    public bool Died { get; set; }
    public List<string> Weapons { get; set; } = new();
    public double? FirstActionSeconds { get; set; }
    public string? FirstActionType { get; set; }
    public double? FirstKillSeconds { get; set; }
    public double? DeathSeconds { get; set; }
    public bool IsEarlyDeath { get; set; }
    public bool IsOpenKill { get; set; }
    public bool IsOpenDeath { get; set; }
    public List<RoundEventItem> Events { get; set; } = new();
}

public sealed class RoundEventItem
{
    public string Type { get; set; } = string.Empty;
    public double Seconds { get; set; }
    public string Weapon { get; set; } = string.Empty;
    public bool Headshot { get; set; }
    public bool IsOpening { get; set; }
    public string? Opponent { get; set; }
}
