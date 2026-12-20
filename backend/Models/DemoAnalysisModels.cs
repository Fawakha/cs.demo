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
    public string? SessionId { get; set; }
    public string FilePath { get; set; } = string.Empty;
    public string SteamId { get; set; } = string.Empty;
    public string PlayerName { get; set; } = string.Empty;
    public string MapName { get; set; } = string.Empty;
    public int TotalRounds { get; set; }
    public int TeamScore { get; set; }
    public int OpponentScore { get; set; }
    public PlayerSummaryStats Summary { get; set; } = new();
    public List<ScoreboardPlayerRow> Scoreboard { get; set; } = new();
    public List<WeaponStat> TopWeapons { get; set; } = new();
    public List<RoundBreakdown> Rounds { get; set; } = new();
    public List<RadarEvent> RadarEvents { get; set; } = new();
    public List<HeatmapPoint> HeatmapPoints { get; set; } = new();
    public List<RoundReplayData> RoundReplays { get; set; } = new();
    public PersonalAnalysis PersonalAnalysis { get; set; } = new();
    public TeamAnalysis TeamAnalysis { get; set; } = new();
    public MatchVerdict MatchVerdict { get; set; } = new();
    public AdvancedAnalytics AdvancedAnalytics { get; set; } = new();
}

public sealed class ScoreboardPlayerRow
{
    public string SteamId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Team { get; set; } = "Unknown";
    public int TeamGroup { get; set; } // 0 = Target player's team, 1 = Opponents
    public int Kills { get; set; }
    public int Deaths { get; set; }
    public int Assists { get; set; }
    public double KdRatio { get; set; }
    public double Adr { get; set; }
    public double HsPercent { get; set; }
    public double KastPercent { get; set; }
    public double Rating { get; set; }
}

public sealed class HeatmapPoint
{
    public float X { get; set; }
    public float Y { get; set; }
    public float? Z { get; set; }
    public string Type { get; set; } = string.Empty; // "kill" | "death"
    public string Side { get; set; } = "Unknown";    // "CT" | "T"
    public int RoundNumber { get; set; }
}

public sealed class PersonalAnalysis
{
    public double CounterStrafeAccuracyPercent { get; set; }
    public int TotalTrackedShots { get; set; }
    public int CounterStrafedShots { get; set; }
    public int RunningShots { get; set; }
    public int DiedWithGrenadeInHand { get; set; }
    public int DiedWhileReloading { get; set; }
    public int DiedWithUnusedUtilityCount { get; set; }
    public int UnusedUtilityTotalValue { get; set; }
    public int SelfFlashCount { get; set; }
    public int DryEarlyDeathCount { get; set; }
    public MultiKillBreakdown MultiKillRounds { get; set; } = new();
    public int ClutchesAttempted { get; set; }
    public int ClutchesWon { get; set; }
    public List<ClutchAttemptInfo> ClutchDetails { get; set; } = new();
    public SkillProfile SkillProfile { get; set; } = new();
    public List<AnalysisIncident> PersonalMistakes { get; set; } = new();
    public DeepMistakeAnalysis DeepMistakeAnalysis { get; set; } = new();
}

public sealed class DeepMistakeAnalysis
{
    public int BackstabDeathsCount { get; set; }
    public int GreedyOverpeeksCount { get; set; }
    public int LostFirstShotDuelsCount { get; set; }
    public int AntiEcoDeathsCount { get; set; }
    public int PredictablePositionsCount { get; set; }
    public double AvgTimeToDamageMs { get; set; }
    public int EngagementCount { get; set; }
    public List<DeepMistakeIncident> Incidents { get; set; } = new();
    public List<PredictableZoneCluster> PredictableZones { get; set; } = new();
    public List<string> TrainingPlan { get; set; } = new();
}

public sealed class DeepMistakeIncident
{
    public string Id { get; set; } = string.Empty;
    public int RoundNumber { get; set; }
    public double TimeSeconds { get; set; }
    public string Category { get; set; } = string.Empty;
    public string Severity { get; set; } = "high";
    public string Title { get; set; } = string.Empty;
    public string Details { get; set; } = string.Empty;
    public float? X { get; set; }
    public float? Y { get; set; }
    public float? Z { get; set; }
}

public sealed class PredictableZoneCluster
{
    public string Side { get; set; } = "Unknown";
    public int DeathCount { get; set; }
    public List<int> RoundNumbers { get; set; } = new();
    public float CenterX { get; set; }
    public float CenterY { get; set; }
    public string Summary { get; set; } = string.Empty;
}

public sealed class MultiKillBreakdown
{
    public int TwoKills { get; set; }
    public int ThreeKills { get; set; }
    public int FourKills { get; set; }
    public int FiveKills { get; set; }
    public int Total { get; set; }
}

public sealed class ClutchAttemptInfo
{
    public int RoundNumber { get; set; }
    public int EnemiesRemaining { get; set; }
    public bool Won { get; set; }
    public double StartSeconds { get; set; }
}

public sealed class SkillProfile
{
    public int AimScore { get; set; }
    public int PositioningScore { get; set; }
    public int UtilityScore { get; set; }
    public int ImpactScore { get; set; }
    public SkillProfileBreakdown Breakdown { get; set; } = new();
}

public sealed class SkillProfileBreakdown
{
    public List<SkillMetricBreakdownItem> Aim { get; set; } = new();
    public List<SkillMetricBreakdownItem> Positioning { get; set; } = new();
    public List<SkillMetricBreakdownItem> Utility { get; set; } = new();
    public List<SkillMetricBreakdownItem> Impact { get; set; } = new();
    public List<SkillMetricBreakdownItem> Kast { get; set; } = new();
}

public sealed class SkillMetricBreakdownItem
{
    public string Label { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
    public string Tone { get; set; } = "neutral"; // "good" | "warning" | "danger" | "neutral"
}

public sealed class TeamAnalysis
{
    public int UntradedDeathsNearTeammate { get; set; }
    public int TeamFlashedCount { get; set; }
    public double TeamFlashedTotalSeconds { get; set; }
    public int DiedWhileTeamFlashedCount { get; set; }
    public int ThrownAdvantageRoundsCount { get; set; }
    public int TeamDamageReceived { get; set; }
    public int TeamKillsReceived { get; set; }
    public List<AnalysisIncident> TeamIncidents { get; set; } = new();
}

public sealed class AnalysisIncident
{
    public string Id { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Severity { get; set; } = "medium";
    public int RoundNumber { get; set; }
    public double TimeSeconds { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
}

public sealed class MatchVerdict
{
    public List<string> PersonalImprovements { get; set; } = new();
    public List<string> TeamShortcomings { get; set; } = new();
}

public sealed class RadarEvent
{
    public float? AttackerX { get; set; }
    public float? AttackerY { get; set; }
    public float? AttackerZ { get; set; }
    public float? VictimX { get; set; }
    public float? VictimY { get; set; }
    public float? VictimZ { get; set; }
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
    public int Deaths { get; set; }
    public int Assists { get; set; }
    public int Headshots { get; set; }
    public int Damage { get; set; }
    public bool Died { get; set; }
    public bool Won { get; set; }
    public string BuyType { get; set; } = "FullBuy";      // Pistol, Eco, Force, FullBuy
    public string EnemyBuyType { get; set; } = "FullBuy"; // Pistol, Eco, Force, FullBuy
    public int TeamEquipmentValue { get; set; }
    public int EnemyEquipmentValue { get; set; }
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
    public string BuyType { get; set; } = "FullBuy";
    public string EnemyBuyType { get; set; } = "FullBuy";
    public int TeamEquipmentValue { get; set; }
    public int EnemyEquipmentValue { get; set; }
    public RoundBombState? BombState { get; set; }
    public List<ReplayFrame> Frames { get; set; } = new();
    public List<RoundGrenadeEvent> Grenades { get; set; } = new();
    public List<RoundReplayKill> Kills { get; set; } = new();
    public List<RoundBlindEvent> BlindEvents { get; set; } = new();
    public List<BulletTracerEvent> BulletTracers { get; set; } = new();
    public List<LoadoutKeyframe> LoadoutFrames { get; set; } = new();
}

public sealed class RoundBombState
{
    public double? PlantTimeSeconds { get; set; }
    public float? PlantX { get; set; }
    public float? PlantY { get; set; }
    public float? PlantZ { get; set; }
    public string? Site { get; set; }
    public string? PlanterSteamId { get; set; }
    public string? PlanterName { get; set; }
    public double? ExplodeTimeSeconds { get; set; }
    public double? DefusedTimeSeconds { get; set; }
    public List<BombDefuseAttempt> DefuseAttempts { get; set; } = new();
}

public sealed class BombDefuseAttempt
{
    public double StartTimeSeconds { get; set; }
    public double EndTimeSeconds { get; set; }
    public double DurationSeconds { get; set; } // 5.0 with kit, 10.0 without kit
    public string DefuserSteamId { get; set; } = string.Empty;
    public string DefuserName { get; set; } = string.Empty;
    public bool HasKit { get; set; }
    public bool Success { get; set; }
}

public sealed class RoundBlindEvent
{
    public string VictimSteamId { get; set; } = string.Empty;
    public double StartTimeSeconds { get; set; }
    public double DurationSeconds { get; set; }
    public double FullBlindDurationSeconds { get; set; }
    public double EffectiveDurationSeconds { get; set; }
    public bool IsHalfFlash { get; set; }
}

public sealed class ReplayFrame
{
    public double TimeSeconds { get; set; }
    public float? DroppedBombX { get; set; }
    public float? DroppedBombY { get; set; }
    public float? DroppedBombZ { get; set; }
    public List<ReplayPlayerState> Players { get; set; } = new();
}

public sealed class ReplayPlayerState
{
    public string SteamId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Team { get; set; } = "Unknown";
    public float X { get; set; }
    public float Y { get; set; }
    public float Z { get; set; }
    public float Yaw { get; set; }
    public int Hp { get; set; }
    public bool IsAlive { get; set; }
    public string ActiveWeapon { get; set; } = string.Empty;
    public string ActiveItemCategory { get; set; } = "knife"; // "primary" | "secondary" | "knife" | "grenade" | "c4" | "taser"
    public bool IsFlashed { get; set; }
    public bool HasBomb { get; set; }
}

public sealed class GrenadeTrajectoryPoint
{
    public double TimeSeconds { get; set; }
    public float X { get; set; }
    public float Y { get; set; }
    public float? Z { get; set; }
}

public sealed class GrenadeBouncePoint
{
    public float X { get; set; }
    public float Y { get; set; }
    public float? Z { get; set; }
}

public sealed class FireCellInfo
{
    public float X { get; set; }
    public float Y { get; set; }
    public float Z { get; set; }
    public double IgniteTimeSeconds { get; set; }
    public double ExtinguishTimeSeconds { get; set; }
}

public sealed class BulletTracerEvent
{
    public double TimeSeconds { get; set; }
    public string ShooterSteamId { get; set; } = string.Empty;
    public string Team { get; set; } = "Unknown";
    public string Weapon { get; set; } = string.Empty;
    public float StartX { get; set; }
    public float StartY { get; set; }
    public float StartZ { get; set; }
    public float EndX { get; set; }
    public float EndY { get; set; }
    public float EndZ { get; set; }
}

public sealed class PlayerGrenadeInventory
{
    public int Smoke { get; set; }
    public int Flash { get; set; }
    public int He { get; set; }
    public int Molotov { get; set; }
    public int Decoy { get; set; }
}

public sealed class LoadoutKeyframe
{
    public double TimeSeconds { get; set; }
    public string SteamId { get; set; } = string.Empty;
    public string Team { get; set; } = "Unknown";
    public string Name { get; set; } = string.Empty;
    public bool IsAlive { get; set; }
    public int Health { get; set; }
    public int Armor { get; set; }
    public bool HasHelmet { get; set; }
    public bool HasDefuseKit { get; set; }
    public bool HasC4 { get; set; }
    public int Money { get; set; }
    public string PrimaryWeapon { get; set; } = string.Empty;
    public string SecondaryWeapon { get; set; } = string.Empty;
    public string ActiveWeapon { get; set; } = string.Empty;
    public string ActiveItemCategory { get; set; } = "knife"; // "primary" | "secondary" | "knife" | "grenade" | "c4" | "taser"
    public PlayerGrenadeInventory Grenades { get; set; } = new();
}

public sealed class RoundGrenadeEvent
{
    public string Id { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty; // Smoke, Molotov, Flash, HE, Decoy
    public float X { get; set; }
    public float Y { get; set; }
    public float? Z { get; set; }
    public float? ThrowZ { get; set; }
    public float? EndZ { get; set; }
    public double ThrowTimeSeconds { get; set; }
    public double DetonateTimeSeconds { get; set; }
    public double EndTimeSeconds { get; set; }
    public double ExpireTimeSeconds { get; set; }
    public double StartSeconds { get; set; }
    public double EndSeconds { get; set; }
    public bool ExtinguishedBySmoke { get; set; }
    public string ThrowerSteamId { get; set; } = string.Empty;
    public string ThrowerName { get; set; } = string.Empty;
    public string ThrowerTeam { get; set; } = "Unknown";
    public bool IsTargetPlayer { get; set; }
    public int Damage { get; set; }
    public List<FireCellInfo> FireCells { get; set; } = new();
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
    public float? AttackerZ { get; set; }
    public string VictimSteamId { get; set; } = string.Empty;
    public string VictimName { get; set; } = string.Empty;
    public string VictimTeam { get; set; } = "Unknown";
    public float? VictimX { get; set; }
    public float? VictimY { get; set; }
    public float? VictimZ { get; set; }
    public string Weapon { get; set; } = string.Empty;
    public bool IsHeadshot { get; set; }
    public bool IsTrade { get; set; }
    public bool IsFlashAssisted { get; set; }
}

public sealed class AdvancedAnalytics
{
    public MechanicsBreakdown MechanicsBreakdown { get; set; } = new();
    public GameSenseAnalytics GameSenseAnalytics { get; set; } = new();
    public EconomyHabits EconomyHabits { get; set; } = new();
}

public sealed class MechanicsBreakdown
{
    public double AvgPreAimDegrees { get; set; }
    public double MedianPreAimDegrees { get; set; }
    public double MedianPreAimYawDegrees { get; set; }
    public double MedianPreAimPitchDegrees { get; set; }
    public int PreAimSamples { get; set; }
    public List<AdvancedWeaponStat> WeaponStats { get; set; } = new();
    public DuelDistancesBreakdown DuelDistances { get; set; } = new();
}

public sealed class AdvancedWeaponStat
{
    public string WeaponGroup { get; set; } = string.Empty;
    public int Kills { get; set; }
    public int Deaths { get; set; }
    public int Damage { get; set; }
    public double HsPercent { get; set; }
    public double CounterStrafePercent { get; set; }
    public int TapBurstKills { get; set; }
    public int SprayKills { get; set; }
}

public sealed class DuelDistancesBreakdown
{
    public DuelDistanceBucket Close { get; set; } = new() { Label = "Ближня (< 500u)" };
    public DuelDistanceBucket Mid { get; set; } = new() { Label = "Середня (500–1200u)" };
    public DuelDistanceBucket Long { get; set; } = new() { Label = "Дальня (> 1200u)" };
}

public sealed class DuelDistanceBucket
{
    public string Label { get; set; } = string.Empty;
    public int Kills { get; set; }
    public int Deaths { get; set; }
    public double WinRatePercent { get; set; }
    public double HsPercent { get; set; }
}

public sealed class GameSenseAnalytics
{
    public SideComparisonStats SideComparison { get; set; } = new();
    public double KastPercent { get; set; }
    public int KastRounds { get; set; }
    public int TotalRounds { get; set; }
    public double TeammateTradeEfficiency { get; set; }
    public int TeammateTradeAttempts { get; set; }
    public int TeammateTradesSuccess { get; set; }
    public PostPlantRetakeStats PostPlantRetake { get; set; } = new();
}

public sealed class SideComparisonStats
{
    public SideStatBlock Ct { get; set; } = new() { Side = "CT" };
    public SideStatBlock T { get; set; } = new() { Side = "T" };
    public string Summary { get; set; } = string.Empty;
}

public sealed class SideStatBlock
{
    public string Side { get; set; } = string.Empty;
    public int RoundsPlayed { get; set; }
    public int Kills { get; set; }
    public int Deaths { get; set; }
    public double Kd { get; set; }
    public double Adr { get; set; }
    public double HsPercent { get; set; }
    public double OpenDuelWinRate { get; set; }
    public double SurvivalRatePercent { get; set; }
    public int MistakesCount { get; set; }
}

public sealed class PostPlantRetakeStats
{
    public int PostPlantRoundsAlive { get; set; }
    public int PostPlantWins { get; set; }
    public double PostPlantWinRatePercent { get; set; }
    public int UnnecessaryPostPlantDeaths { get; set; }
    public int RetakeAttempts { get; set; }
    public int RetakeWins { get; set; }
    public double RetakeWinRatePercent { get; set; }
    public double KitPurchaseRatePercent { get; set; }
    public int CtFullBuyRounds { get; set; }
    public int CtFullBuyWithKit { get; set; }
}

public sealed class EconomyHabits
{
    public int SoloForceBuyCount { get; set; }
    public int NoKitWithExcessMoneyCount { get; set; }
    public int FailedDoomedRetakeCount { get; set; }
    public List<EconomyMistakeItem> EconomyMistakes { get; set; } = new();
}

public sealed class EconomyMistakeItem
{
    public string Id { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public int RoundNumber { get; set; }
    public double TimeSeconds { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Severity { get; set; } = "medium";
}

public sealed class SwitchPlayerRequest
{
    public string SessionId { get; set; } = string.Empty;
    public string SteamId { get; set; } = string.Empty;
}

public sealed class MatchHistoryEntry
{
    public string Id { get; set; } = string.Empty;
    public string DedupKey { get; set; } = string.Empty;
    public DateTime AnalyzedAtUtc { get; set; }
    public string FileName { get; set; } = string.Empty;
    public string SteamId { get; set; } = string.Empty;
    public string PlayerName { get; set; } = string.Empty;
    public string MapName { get; set; } = string.Empty;
    public int TeamScore { get; set; }
    public int OpponentScore { get; set; }
    public string Result { get; set; } = "Draw"; // "Win" | "Loss" | "Draw"
    public int Kills { get; set; }
    public int Deaths { get; set; }
    public int Assists { get; set; }
    public double KdRatio { get; set; }
    public double Adr { get; set; }
    public double HsPercent { get; set; }
    public double KastPercent { get; set; }
    public double CounterStrafePercent { get; set; }
    public double AvgPreAimDegrees { get; set; }
    public double? MedianPreAimDegrees { get; set; }
    public double AvgTimeToDamageMs { get; set; }
    public int AimScore { get; set; }
    public int PositioningScore { get; set; }
    public int UtilityScore { get; set; }
    public int ImpactScore { get; set; }
    public int MistakesCount { get; set; }
}
