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
    public List<RoundReplayData> RoundReplays { get; set; } = new();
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
    public int EnemiesFlashed { get; set; }
    public int FlashAssists { get; set; }
    public int UtilityDamage { get; set; }
    public int TradeKills { get; set; }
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

public sealed class RoundReplayData
{
    public int RoundNumber { get; set; }
    public double DurationSeconds { get; set; }
    public string PlayerSide { get; set; } = "Unknown";
    public string Result { get; set; } = "Unknown";
    public string WinnerSide { get; set; } = "Unknown";
    public List<ReplayFrame> Frames { get; set; } = new();
    public List<RoundGrenadeEvent> Grenades { get; set; } = new();
    public List<RoundReplayKill> Kills { get; set; } = new();
}

public sealed class ReplayFrame
{
    public double TimeSeconds { get; set; }
    public List<ReplayPlayerState> Players { get; set; } = new();
}

public sealed class ReplayPlayerState
{
    public string SteamId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Team { get; set; } = "Unknown";
    public float X { get; set; }
    public float Y { get; set; }
    public float Yaw { get; set; }
    public int Hp { get; set; }
    public bool IsAlive { get; set; }
    public string ActiveWeapon { get; set; } = string.Empty;
    public bool IsFlashed { get; set; }
}

public sealed class GrenadeTrajectoryPoint
{
    public double TimeSeconds { get; set; }
    public float X { get; set; }
    public float Y { get; set; }
}

public sealed class GrenadeBouncePoint
{
    public float X { get; set; }
    public float Y { get; set; }
}

public sealed class RoundGrenadeEvent
{
    public string Id { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty; // Smoke, Molotov, Flash, HE, Decoy
    public float X { get; set; }
    public float Y { get; set; }
    public double ThrowTimeSeconds { get; set; }
    public double DetonateTimeSeconds { get; set; }
    public double EndTimeSeconds { get; set; }
    public double StartSeconds { get; set; }
    public double EndSeconds { get; set; }
    public string ThrowerSteamId { get; set; } = string.Empty;
    public string ThrowerName { get; set; } = string.Empty;
    public string ThrowerTeam { get; set; } = "Unknown";
    public bool IsTargetPlayer { get; set; }
    public int Damage { get; set; }
    public List<FlashedEnemyInfo> FlashedEnemies { get; set; } = new();
    public List<GrenadeTrajectoryPoint> Trajectory { get; set; } = new();
    public List<GrenadeBouncePoint> Bounces { get; set; } = new();
}

public sealed class FlashedEnemyInfo
{
    public string SteamId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public double Duration { get; set; }
}

public sealed class RoundReplayKill
{
    public double TimeSeconds { get; set; }
    public string AttackerSteamId { get; set; } = string.Empty;
    public string AttackerName { get; set; } = string.Empty;
    public string AttackerTeam { get; set; } = "Unknown";
    public float? AttackerX { get; set; }
    public float? AttackerY { get; set; }
    public string VictimSteamId { get; set; } = string.Empty;
    public string VictimName { get; set; } = string.Empty;
    public string VictimTeam { get; set; } = "Unknown";
    public float? VictimX { get; set; }
    public float? VictimY { get; set; }
    public string Weapon { get; set; } = string.Empty;
    public bool IsHeadshot { get; set; }
    public bool IsTrade { get; set; }
    public bool IsFlashAssisted { get; set; }
}
