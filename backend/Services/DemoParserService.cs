using CS2DemoPulse.Api.Models;
using DemoFile;
using DemoFile.Game.Cs;

namespace CS2DemoPulse.Api.Services;

public sealed class DemoParserService
{
    private const double EarlyDeathThresholdSeconds = 25.0;
    private const double DryEarlyTeammateRadiusUnits = 700.0;
    private const double DryEarlyUtilityRadiusUnits = 900.0;
    private const double DryEarlyUtilityWindowSeconds = 5.0;
    private const double DryEarlyTradeWindowSeconds = 4.5;
    private const double OverpeekStandStillMaxDistUnits = 65.0;
    private const double OverpeekStandStillMaxSpeed = 70.0;
    private const double OverpeekActivePushMinDistUnits = 85.0;
    private const double OverpeekTowardKillerMinDot = 0.15;
    private const double OverpeekRepeekMinPauseSeconds = 0.8;
    private const double OverpeekRepeekMinSpeed = 135.0;
    private const int PrematureReloadMinClip1 = 6;
    private const float MinFlashMistakeBlindSeconds = 1.2f;
    private const double TradeWindowSeconds = 4.0;
    private const double UntradedTeammateWindowSeconds = 4.5;
    private const double TeammateNearbyDistanceUnits = 750.0;
    private const double BackstabAngleThresholdDegrees = 100.0;
    private const double GreedyOverpeekWindowSeconds = 3.0;
    private const double FirstShotDuelWindowSeconds = 3.5;
    private const double AntiEcoCloseRangeUnits = 650.0;
    private const double PredictableClusterRadiusUnits = 450.0;
    private const float EngagementTtdWindowSeconds = 1.5f;
    private const float CounterStrafeBurstIntervalSeconds = 0.35f;
    private const float MaxSameFloorDeltaZ = 160f;
    private const float MaxUtilitySameFloorDeltaZ = 240f;
    private const float PostPlantUtilDamageGraceSeconds = 2.5f;
    private const float SnapshotIntervalSeconds = 0.25f;
    private const float InfernoSampleIntervalSeconds = 0.12f;
    private const float FireCellMinSpacingUnitsSq = 18f * 18f;
    private const int MaxBulletTracersPerRound = 260;
    private const double MinBulletTracerLengthUnitsSq = 25.0 * 25.0;
    private const float RapidFireTracerThrottleSeconds = 0.18f;
    private const float TargetRapidFireTracerThrottleSeconds = 0.10f;
    private const float LastShotValiditySeconds = 0.08f;
    private const int GrenadeSampleTickInterval = 4;
    private const float MinBlindDurationSeconds = 0.75f;
    private const float MinEffectiveEnemyBlindSeconds = 1.5f;
    private const float HalfFlashDurationThresholdSeconds = 1.75f;
    private const float HalfFlashAlphaThreshold = 210f;
    private const float BackstabFlashTurnWindowSeconds = 1.5f;
    private const double BackstabFlashTurnMaxDistanceUnits = 1600.0;
    private const ulong MinValidSteamId64 = 76561197960265728UL;

    private static readonly HashSet<string> RifleAndSniperWeapons = new(StringComparer.OrdinalIgnoreCase)
    {
        "ak47", "m4a1", "m4a1_silencer", "m4a1silencer", "aug", "sg556", "famas", "galilar",
        "g3sg1", "scar20", "awp", "ssg08"
    };

    private static readonly HashSet<string> PistolWeapons = new(StringComparer.OrdinalIgnoreCase)
    {
        "deagle", "usp_silencer", "uspsilencer", "hkp2000", "glock", "p250",
        "fiveseven", "tec9", "cz75a", "elite", "revolver"
    };

    private static readonly HashSet<string> ExcludedCounterStrafeWeapons = new(StringComparer.OrdinalIgnoreCase)
    {
        // SMGs
        "mp9", "mac10", "mp7", "mp5sd", "ump45", "p90", "bizon",
        // Shotguns
        "xm1014", "nova", "mag7", "sawedoff",
        // LMGs
        "m249", "negev"
    };

    private static readonly HashSet<string> CloseRangeEcoWeapons = new(StringComparer.OrdinalIgnoreCase)
    {
        "nova", "xm1014", "mag7", "sawedoff",
        "mp9", "mac10", "mp7", "mp5sd", "ump45", "p90", "bizon"
    };

    private static readonly HashSet<string> ShotgunWeapons = new(StringComparer.OrdinalIgnoreCase)
    {
        "xm1014", "nova", "mag7", "sawedoff"
    };

    private static readonly HashSet<string> NonBulletWeapons = new(StringComparer.OrdinalIgnoreCase)
    {
        "hegrenade", "inferno", "molotov", "incgrenade", "flashbang", "smokegrenade", "decoy", "c4", "taser", "world", "worldspawn"
    };

    private static readonly Dictionary<string, string> WeaponDisplayNames = new(StringComparer.OrdinalIgnoreCase)
    {
        ["ak47"] = "AK-47",
        ["m4a1"] = "M4A4",
        ["m4a1_silencer"] = "M4A1-S",
        ["m4a1silencer"] = "M4A1-S",
        ["awp"] = "AWP",
        ["ssg08"] = "SSG 08",
        ["aug"] = "AUG",
        ["sg556"] = "SG 553",
        ["famas"] = "FAMAS",
        ["galilar"] = "Galil AR",
        ["g3sg1"] = "G3SG1",
        ["scar20"] = "SCAR-20",
        ["deagle"] = "Desert Eagle",
        ["usp_silencer"] = "USP-S",
        ["uspsilencer"] = "USP-S",
        ["hkp2000"] = "P2000",
        ["glock"] = "Glock-18",
        ["p250"] = "P250",
        ["fiveseven"] = "Five-SeveN",
        ["tec9"] = "Tec-9",
        ["cz75a"] = "CZ75-Auto",
        ["elite"] = "Dual Berettas",
        ["revolver"] = "R8 Revolver",
        ["mp9"] = "MP9",
        ["mac10"] = "MAC-10",
        ["mp7"] = "MP7",
        ["mp5sd"] = "MP5-SD",
        ["ump45"] = "UMP-45",
        ["p90"] = "P90",
        ["bizon"] = "PP-Bizon",
        ["nova"] = "Nova",
        ["xm1014"] = "XM1014",
        ["mag7"] = "MAG-7",
        ["sawedoff"] = "Sawed-Off",
        ["m249"] = "M249",
        ["negev"] = "Negev",
        ["hegrenade"] = "HE Grenade",
        ["inferno"] = "Molotov / Incendiary",
        ["molotov"] = "Molotov",
        ["molotovgrenade"] = "Molotov",
        ["incgrenade"] = "Incendiary",
        ["incendiarygrenade"] = "Incendiary",
        ["flashbang"] = "Flashbang",
        ["smokegrenade"] = "Smoke",
        ["decoy"] = "Decoy",
        ["decoygrenade"] = "Decoy",
        ["taser"] = "Zeus x27",
        ["c4"] = "C4",
        ["knife"] = "Knife",
        ["world"] = "World",
        ["worldspawn"] = "World",
    };

    public async Task<DemoPlayersResponse> GetPlayersAsync(
        string filePath,
        CancellationToken cancellationToken = default,
        string? displayFileName = null,
        bool validateExtension = true)
    {
        if (string.IsNullOrWhiteSpace(filePath))
        {
            throw new ArgumentException("Шлях до .dem файлу не може бути порожнім.");
        }

        var normalizedPath = filePath.Trim().Trim('"', '\'');

        if (!File.Exists(normalizedPath))
        {
            throw new FileNotFoundException($"Демо-файл не знайдено за шляхом: {normalizedPath}", normalizedPath);
        }

        if (validateExtension && !normalizedPath.EndsWith(".dem", StringComparison.OrdinalIgnoreCase))
        {
            throw new ArgumentException("Вказаний файл не має розширення .dem.");
        }

        var demo = new CsDemoParser();
        var playersBySteamId = new Dictionary<ulong, DemoPlayerInfo>();
        var excludedSteamIds = new HashSet<ulong>();
        var liveMatchStarted = false;

        using var earlyStopCts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);

        static bool IsReservedTvName(string? name) =>
            !string.IsNullOrWhiteSpace(name)
            && (name.Equals("GOTV", StringComparison.OrdinalIgnoreCase)
                || name.Equals("SourceTV", StringComparison.OrdinalIgnoreCase)
                || name.Equals("CSTV", StringComparison.OrdinalIgnoreCase));

        void CollectPlayers()
        {
            foreach (var info in demo.PlayerInfos)
            {
                if (info is null)
                {
                    continue;
                }

                var steamId = info.Steamid != 0 ? info.Steamid : info.Xuid;
                if (info.Fakeplayer || info.Ishltv || IsReservedTvName(info.Name))
                {
                    if (steamId > 0)
                    {
                        excludedSteamIds.Add(steamId);
                        playersBySteamId.Remove(steamId);
                    }
                    continue;
                }

                if (steamId < MinValidSteamId64)
                {
                    continue;
                }

                if (!playersBySteamId.TryGetValue(steamId, out var entry))
                {
                    entry = new DemoPlayerInfo
                    {
                        SteamId = steamId.ToString(),
                        Name = string.IsNullOrWhiteSpace(info.Name) ? steamId.ToString() : info.Name,
                        Team = "Unknown",
                    };
                    playersBySteamId[steamId] = entry;
                }
                else if (!string.IsNullOrWhiteSpace(info.Name))
                {
                    entry.Name = info.Name;
                }
            }

            foreach (var controller in demo.PlayersIncludingDisconnected)
            {
                var steamId = controller.SteamID;
                if (steamId < MinValidSteamId64
                    || excludedSteamIds.Contains(steamId)
                    || IsReservedTvName(controller.PlayerName))
                {
                    continue;
                }

                var team = FormatSide(controller.CSTeamNum);
                if (!playersBySteamId.TryGetValue(steamId, out var entry))
                {
                    entry = new DemoPlayerInfo
                    {
                        SteamId = steamId.ToString(),
                        Name = string.IsNullOrWhiteSpace(controller.PlayerName)
                            ? steamId.ToString()
                            : controller.PlayerName,
                        Team = team,
                    };
                    playersBySteamId[steamId] = entry;
                }
                else
                {
                    if (!string.IsNullOrWhiteSpace(controller.PlayerName))
                    {
                        entry.Name = controller.PlayerName;
                    }

                    if (team is "CT" or "T")
                    {
                        entry.Team = team;
                    }
                }
            }
        }

        void TryStopEarly()
        {
            if (earlyStopCts.IsCancellationRequested)
            {
                return;
            }

            CollectPlayers();

            var assignedCount = playersBySteamId.Values.Count(p => p.Team is "CT" or "T");
            if (assignedCount >= 10)
            {
                earlyStopCts.Cancel();
                return;
            }

            if (liveMatchStarted && playersBySteamId.Count > 0)
            {
                earlyStopCts.Cancel();
            }
        }

        demo.Source1GameEvents.RoundAnnounceMatchStart += _ =>
        {
            liveMatchStarted = true;
            TryStopEarly();
        };

        demo.Source1GameEvents.RoundStart += _ =>
        {
            if (!demo.GameRules.WarmupPeriod && demo.GameRules.HasMatchStarted)
            {
                liveMatchStarted = true;
            }
            TryStopEarly();
        };

        demo.Source1GameEvents.RoundFreezeEnd += _ =>
        {
            if (!demo.GameRules.WarmupPeriod && demo.GameRules.HasMatchStarted)
            {
                liveMatchStarted = true;
            }
            TryStopEarly();
        };

        demo.Source1GameEvents.PlayerDeath += _ =>
        {
            if (!demo.GameRules.WarmupPeriod && demo.GameRules.HasMatchStarted)
            {
                liveMatchStarted = true;
            }
            TryStopEarly();
        };

        demo.Source1GameEvents.PlayerHurt += _ =>
        {
            if (!demo.GameRules.WarmupPeriod && demo.GameRules.HasMatchStarted)
            {
                liveMatchStarted = true;
                TryStopEarly();
            }
        };

        await using (var fileStream = new FileStream(
            normalizedPath,
            FileMode.Open,
            FileAccess.Read,
            FileShare.Read | FileShare.Delete,
            bufferSize: 1024 * 64,
            useAsync: true))
        {
            var reader = DemoFileReader.Create(demo, fileStream);
            try
            {
                await reader.ReadAllAsync(earlyStopCts.Token);
            }
            catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
            {
                // Expected early exit once match started or 10 real players were discovered
            }
        }

        CollectPlayers();

        var orderedPlayers = playersBySteamId.Values
            .OrderBy(p => p.Team switch
            {
                "CT" => 0,
                "T" => 1,
                _ => 2,
            })
            .ThenBy(p => p.Name, StringComparer.OrdinalIgnoreCase)
            .ToList();

        return new DemoPlayersResponse
        {
            FileName = string.IsNullOrWhiteSpace(displayFileName)
                ? Path.GetFileName(normalizedPath)
                : displayFileName,
            MapName = string.IsNullOrWhiteSpace(demo.FileHeader?.MapName)
                ? "Unknown"
                : demo.FileHeader.MapName,
            Players = orderedPlayers,
        };
    }

    public async Task<DemoAnalysisResponse> AnalyzeAsync(
        string filePath,
        ulong targetSteamId,
        CancellationToken cancellationToken = default,
        string? displayFileName = null,
        bool validateExtension = true)
    {
        if (string.IsNullOrWhiteSpace(filePath))
        {
            throw new ArgumentException("Шлях до .dem файлу не може бути порожнім.");
        }

        var normalizedPath = filePath.Trim().Trim('"', '\'');

        if (!File.Exists(normalizedPath))
        {
            throw new FileNotFoundException($"Демо-файл не знайдено за шляхом: {normalizedPath}", normalizedPath);
        }

        if (validateExtension && !normalizedPath.EndsWith(".dem", StringComparison.OrdinalIgnoreCase))
        {
            throw new ArgumentException("Вказаний файл не має розширення .dem.");
        }

        var demo = new CsDemoParser();

        var matchLive = false;
        var playerFound = false;
        var playerName = string.Empty;
        var lastKnownSide = CSTeamNumber.Unassigned;

        var totalKills = 0;
        var totalDeaths = 0;
        var totalAssists = 0;
        var totalHeadshots = 0;
        var totalDamage = 0;
        var openKills = 0;
        var openDeaths = 0;
        var enemiesFlashed = 0;
        var flashAssists = 0;
        var utilityDamage = 0;
        var tradeKills = 0;

        // Personal & Team Analysis accumulators
        var totalTrackedShots = 0;
        var counterStrafedShots = 0;
        var runningShots = 0;
        var diedWithGrenadeInHand = 0;
        var diedWhileReloading = 0;
        var diedWithUnusedUtilityCount = 0;
        var unusedUtilityTotalValue = 0;
        var selfFlashCount = 0;
        var dryEarlyDeathCount = 0;
        var personalMistakes = new List<AnalysisIncident>();

        // Deep personal mistake detectors (v1.4.0)
        var backstabDeathsCount = 0;
        var greedyOverpeeksCount = 0;
        var lostFirstShotDuelsCount = 0;
        var antiEcoDeathsCount = 0;
        var deepMistakeIncidents = new List<DeepMistakeIncident>();
        var targetDeathRecords = new List<(string Side, int RoundNumber, double TimeSeconds, float X, float Y, float Z)>();
        var engagementTtdSamplesMs = new List<double>();

        var untradedDeathsNearTeammate = 0;
        var teamFlashedCount = 0;
        var teamFlashedTotalSeconds = 0.0;
        var diedWhileTeamFlashedCount = 0;
        var thrownAdvantageRoundsCount = 0;
        var teamDamageReceived = 0;
        var teamKillsReceived = 0;
        var teamIncidents = new List<AnalysisIncident>();
        var clutchDetails = new List<ClutchAttemptInfo>();

        var weaponAccumulator = new Dictionary<string, WeaponAccumulator>(StringComparer.OrdinalIgnoreCase);
        var scoreboardBySteamId = new Dictionary<ulong, ScoreboardAccumulator>();
        var completedRounds = new List<RoundAccumulator>();
        var radarEvents = new List<RadarEvent>();
        var blindUntilBySteamId = new Dictionary<ulong, float>();
        var pendingMolotovThrowers = new List<(float GameTime, ulong SteamId, string Name, string Team)>();
        CC4? activeC4Entity = null;
        CPlantedC4? activePlantedC4 = null;
        RoundAccumulator? currentRound = null;

        // Advanced Analytics accumulators (purely additive)
        var preAimAngleSamples = new List<double>();
        var preAimYawSamples = new List<double>();
        var preAimPitchSamples = new List<double>();
        var targetLookHistory = new Queue<(float GameTime, float EyeX, float EyeY, float EyeZ, float Yaw, float Pitch, Dictionary<ulong, (float X, float Y, float HeadZ)> EnemyHeads)>();
        var lastPreAimSampleTick = -100;
        var advWeaponStats = new Dictionary<string, AdvancedWeaponAccumulator>(StringComparer.OrdinalIgnoreCase);
        var closeDuel = new DuelDistanceAccumulator("Ближня (< 500u)");
        var midDuel = new DuelDistanceAccumulator("Середня (500–1200u)");
        var longDuel = new DuelDistanceAccumulator("Дальня (> 1200u)");
        var teammateTradeAttempts = 0;
        var teammateTradesSuccess = 0;
        var unnecessaryPostPlantDeaths = 0;
        var ctFullBuyRounds = 0;
        var ctFullBuyWithKit = 0;
        var soloForceBuyCount = 0;
        var noKitWithExcessMoneyCount = 0;
        var failedDoomedRetakeCount = 0;
        var economyMistakes = new List<EconomyMistakeItem>();

        AdvancedWeaponAccumulator GetOrCreateAdvWeapon(string group)
        {
            if (!advWeaponStats.TryGetValue(group, out var acc))
            {
                acc = new AdvancedWeaponAccumulator(group);
                advWeaponStats[group] = acc;
            }
            return acc;
        }

        ScoreboardAccumulator? TrackScoreboardPlayer(CCSPlayerController? ctrl)
        {
            if (ctrl is null || ctrl.SteamID < MinValidSteamId64)
            {
                return null;
            }

            var nm = ctrl.PlayerName;
            if (!string.IsNullOrWhiteSpace(nm)
                && (nm.Equals("GOTV", StringComparison.OrdinalIgnoreCase)
                    || nm.Equals("SourceTV", StringComparison.OrdinalIgnoreCase)
                    || nm.Equals("CSTV", StringComparison.OrdinalIgnoreCase)))
            {
                return null;
            }

            if (!scoreboardBySteamId.TryGetValue(ctrl.SteamID, out var acc))
            {
                acc = new ScoreboardAccumulator(ctrl.SteamID)
                {
                    Name = string.IsNullOrWhiteSpace(nm) ? ctrl.SteamID.ToString() : nm,
                    LastTeam = ctrl.CSTeamNum,
                };
                scoreboardBySteamId[ctrl.SteamID] = acc;
            }
            else
            {
                if (!string.IsNullOrWhiteSpace(nm))
                {
                    acc.Name = nm;
                }
                if (ctrl.CSTeamNum is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)
                {
                    acc.LastTeam = ctrl.CSTeamNum;
                }
            }

            return acc;
        }

        void SampleTargetLookBuffer()
        {
            var tick = demo.CurrentDemoTick.Value;
            if (tick - lastPreAimSampleTick < 2) return;

            var targetCtrl = FindTargetController();
            var pawn = targetCtrl?.PlayerPawn;
            if (pawn is null || !pawn.IsAlive || pawn.Health <= 0) return;

            lastPreAimSampleTick = tick;
            var now = demo.CurrentGameTime.Value;
            var o = pawn.Origin;
            var eyeZ = o.Z + (pawn.ViewOffset.Z > 10f ? pawn.ViewOffset.Z : 64f);
            var enemyHeads = new Dictionary<ulong, (float X, float Y, float HeadZ)>(10);
            foreach (var p in demo.Players)
            {
                if (p.SteamID == targetSteamId || p.SteamID < MinValidSteamId64) continue;
                var pp = p.PlayerPawn;
                if (pp is null || !pp.IsAlive || pp.Health <= 0) continue;
                var po = pp.Origin;
                var pHeadZ = po.Z + (pp.ViewOffset.Z > 10f ? pp.ViewOffset.Z : 62f);
                enemyHeads[p.SteamID] = (po.X, po.Y, pHeadZ);
            }
            targetLookHistory.Enqueue((now, o.X, o.Y, eyeZ, pawn.EyeAngles.Yaw, pawn.EyeAngles.Pitch, enemyHeads));

            while (targetLookHistory.Count > 0 && (now - targetLookHistory.Peek().GameTime) > 0.40f)
            {
                targetLookHistory.Dequeue();
            }

            if (currentRound is not null && !currentRound.HasEnded && !currentRound.Finalized)
            {
                var vel = pawn.Velocity;
                var speed = MathF.Sqrt(vel.X * vel.X + vel.Y * vel.Y);
                currentRound.TargetPositionHistory.Add((now, o.X, o.Y, speed));
                while (currentRound.TargetPositionHistory.Count > 0
                    && (now - currentRound.TargetPositionHistory[0].GameTime) > 3.8f)
                {
                    currentRound.TargetPositionHistory.RemoveAt(0);
                }

                // Capture Clip1 right when InReload transitions false -> true so CS2's mid-animation mag snap doesn't cause false positives
                var activeWepNow = pawn.ActiveWeapon;
                if (activeWepNow is not null && activeWepNow.InReload)
                {
                    var wepClass = activeWepNow.ServerClass.Name;
                    if (!currentRound.WasTargetInReload
                        || !string.Equals(currentRound.TargetReloadWeaponClass, wepClass, StringComparison.Ordinal))
                    {
                        currentRound.WasTargetInReload = true;
                        currentRound.TargetReloadWeaponClass = wepClass;
                        currentRound.TargetReloadStartClip1 = activeWepNow.Clip1;
                    }
                    else if (currentRound.TargetReloadStartClip1.HasValue && activeWepNow.Clip1 < currentRound.TargetReloadStartClip1.Value)
                    {
                        currentRound.TargetReloadStartClip1 = activeWepNow.Clip1;
                    }
                }
                else
                {
                    currentRound.WasTargetInReload = false;
                    currentRound.TargetReloadWeaponClass = null;
                    currentRound.TargetReloadStartClip1 = null;
                }
            }
        }

        void ResetMatchState()
        {
            totalKills = 0;
            totalDeaths = 0;
            totalAssists = 0;
            totalHeadshots = 0;
            totalDamage = 0;
            openKills = 0;
            openDeaths = 0;
            enemiesFlashed = 0;
            flashAssists = 0;
            utilityDamage = 0;
            tradeKills = 0;

            totalTrackedShots = 0;
            counterStrafedShots = 0;
            runningShots = 0;
            diedWithGrenadeInHand = 0;
            diedWhileReloading = 0;
            diedWithUnusedUtilityCount = 0;
            unusedUtilityTotalValue = 0;
            selfFlashCount = 0;
            dryEarlyDeathCount = 0;
            personalMistakes.Clear();

            backstabDeathsCount = 0;
            greedyOverpeeksCount = 0;
            lostFirstShotDuelsCount = 0;
            antiEcoDeathsCount = 0;
            deepMistakeIncidents.Clear();
            targetDeathRecords.Clear();
            engagementTtdSamplesMs.Clear();

            untradedDeathsNearTeammate = 0;
            teamFlashedCount = 0;
            teamFlashedTotalSeconds = 0.0;
            diedWhileTeamFlashedCount = 0;
            thrownAdvantageRoundsCount = 0;
            teamDamageReceived = 0;
            teamKillsReceived = 0;
            teamIncidents.Clear();
            clutchDetails.Clear();

            weaponAccumulator.Clear();
            scoreboardBySteamId.Clear();
            completedRounds.Clear();
            radarEvents.Clear();
            blindUntilBySteamId.Clear();
            pendingMolotovThrowers.Clear();
            currentRound = null;

            preAimAngleSamples.Clear();
            preAimYawSamples.Clear();
            preAimPitchSamples.Clear();
            targetLookHistory.Clear();
            lastPreAimSampleTick = -100;
            advWeaponStats.Clear();
            closeDuel.Reset();
            midDuel.Reset();
            longDuel.Reset();
            teammateTradeAttempts = 0;
            teammateTradesSuccess = 0;
            unnecessaryPostPlantDeaths = 0;
            ctFullBuyRounds = 0;
            ctFullBuyWithKit = 0;
            soloForceBuyCount = 0;
            noKitWithExcessMoneyCount = 0;
            failedDoomedRetakeCount = 0;
            economyMistakes.Clear();
        }

        CCSPlayerController? FindTargetController()
        {
            // Prefer active connected controller strictly matched by SteamID (resilient to reconnects)
            CCSPlayerController? bestConnected = null;
            foreach (var p in demo.Players)
            {
                if (p.SteamID != targetSteamId) continue;
                if (p.PlayerPawn is not null && p.CSTeamNum is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)
                {
                    return p;
                }
                bestConnected ??= p;
            }
            if (bestConnected is not null)
            {
                return bestConnected;
            }

            CCSPlayerController? fallback = null;
            foreach (var p in demo.PlayersIncludingDisconnected)
            {
                if (p.SteamID != targetSteamId) continue;
                if (p.CSTeamNum is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)
                {
                    fallback = p;
                }
                else
                {
                    fallback ??= p;
                }
            }
            return fallback;
        }

        bool IsMatchPaused() =>
            demo.GameRules.GamePaused || demo.GameRules.TechnicalTimeOut;

        void UpdatePlayerIdentity(CCSPlayerController? controller)
        {
            if (controller is null || controller.SteamID != targetSteamId)
            {
                return;
            }

            playerFound = true;
            if (!string.IsNullOrWhiteSpace(controller.PlayerName))
            {
                playerName = controller.PlayerName;
            }

            if (controller.CSTeamNum is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist)
            {
                lastKnownSide = controller.CSTeamNum;
            }
        }

        bool IsLivePlay()
        {
            if (demo.GameRules.WarmupPeriod)
            {
                return false;
            }

            return matchLive || demo.GameRules.HasMatchStarted;
        }

        double GetSecondsSinceFreezeEnd(RoundAccumulator round)
        {
            float baseTime;
            if (round.FreezeEndGameTime.HasValue)
            {
                baseTime = round.FreezeEndGameTime.Value;
            }
            else if (demo.GameRules.RoundStartTime.Value > 0f)
            {
                baseTime = demo.GameRules.RoundStartTime.Value;
            }
            else
            {
                baseTime = round.RoundStartGameTime;
            }

            var elapsed = demo.CurrentGameTime.Value - baseTime;
            return Math.Round(Math.Max(0.0, elapsed), 2);
        }

        static string GetProjectileType(CBaseCSGrenadeProjectile proj) => proj switch
        {
            CSmokeGrenadeProjectile => "Smoke",
            CFlashbangProjectile => "Flash",
            CHEGrenadeProjectile => "HE",
            CMolotovProjectile => "Molotov",
            CDecoyProjectile => "Decoy",
            _ => "Unknown",
        };

        static CCSPlayerController? ResolveProjectileThrower(CBaseCSGrenadeProjectile proj)
        {
            if (proj.Thrower?.OriginalController is { } throwerCtrl)
            {
                return throwerCtrl;
            }

            if (proj.OwnerEntity is CCSPlayerPawn ownerPawn && ownerPawn.OriginalController is { } ownerCtrl)
            {
                return ownerCtrl;
            }

            return null;
        }

        void AppendTrajectoryPoint(TrackedProjectile tracked, double timeSec, float x, float y, float z, bool force = false)
        {
            var rx = MathF.Round(x, 1);
            var ry = MathF.Round(y, 1);
            var rz = MathF.Round(z, 0);
            if (!force && tracked.Trajectory.Count > 0)
            {
                var last = tracked.Trajectory[^1];
                var dx = rx - last.X;
                var dy = ry - last.Y;
                if ((dx * dx + dy * dy) < 4.0f)
                {
                    return;
                }
            }

            tracked.Trajectory.Add(new GrenadeTrajectoryPoint
            {
                TimeSeconds = Math.Round(timeSec, 2),
                X = rx,
                Y = ry,
                Z = rz,
            });
        }

        void SampleActiveProjectiles(RoundAccumulator round)
        {
            if (round.ActiveProjectiles.Count == 0 || round.Finalized)
            {
                return;
            }

            var tick = demo.CurrentDemoTick.Value;
            var sec = GetSecondsSinceFreezeEnd(round);

            foreach (var tracked in round.ActiveProjectiles.Values)
            {
                var proj = tracked.Projectile;

                if (tracked.ThrowerSteamId == 0UL)
                {
                    var ctrl = ResolveProjectileThrower(proj);
                    if (ctrl is not null && ctrl.SteamID >= MinValidSteamId64)
                    {
                        tracked.ThrowerSteamId = ctrl.SteamID;
                        tracked.ThrowerName = ctrl.PlayerName ?? ctrl.SteamID.ToString();
                        tracked.ThrowerTeam = FormatSide(ctrl.CSTeamNum);
                    }
                }

                var pos = proj.Origin;
                if (pos.X == 0f && pos.Y == 0f)
                {
                    continue;
                }

                // Engine-accurate bounce detection via projectile.Bounces counter
                if (proj.Bounces > tracked.LastBounceCount)
                {
                    tracked.LastBounceCount = proj.Bounces;
                    tracked.Bounces.Add(new GrenadeBouncePoint
                    {
                        X = MathF.Round(pos.X, 1),
                        Y = MathF.Round(pos.Y, 1),
                        Z = MathF.Round(pos.Z, 0),
                    });
                    AppendTrajectoryPoint(tracked, sec, pos.X, pos.Y, pos.Z, force: true);
                    tracked.LastSampleTick = tick;
                    continue;
                }

                if (tick - tracked.LastSampleTick >= GrenadeSampleTickInterval)
                {
                    AppendTrajectoryPoint(tracked, sec, pos.X, pos.Y, pos.Z);
                    tracked.LastSampleTick = tick;
                }
            }
        }

        TrackedProjectile? MatchProjectileForDetonation(
            RoundAccumulator round,
            int entityId,
            string grenadeType,
            ulong throwerSteamId,
            float detX,
            float detY,
            double detSeconds)
        {
            // 1. Exact EntityIndex match (Smoke, Flash, HE)
            if (entityId > 0)
            {
                if (round.ActiveProjectiles.TryGetValue(entityId, out var activeMatch) && !activeMatch.Linked)
                {
                    activeMatch.Linked = true;
                    return activeMatch;
                }

                var finishedById = round.FinishedProjectiles.LastOrDefault(p =>
                    !p.Linked && p.EntityId == entityId && p.Type == grenadeType);
                if (finishedById is not null)
                {
                    finishedById.Linked = true;
                    return finishedById;
                }
            }

            // 2. Spatial + temporal match (essential for Molotov/Inferno where Inferno has a new EntityId)
            var candidates = round.ActiveProjectiles.Values
                .Concat(round.FinishedProjectiles)
                .Where(p => !p.Linked
                    && p.Type == grenadeType
                    && p.Trajectory.Count > 0
                    && detSeconds >= p.ThrowTimeSeconds - 0.2
                    && detSeconds - p.ThrowTimeSeconds <= 8.5);

            TrackedProjectile? best = null;
            var bestScore = double.MaxValue;

            foreach (var cand in candidates)
            {
                var last = cand.Trajectory[^1];
                var dx = last.X - detX;
                var dy = last.Y - detY;
                var dist = Math.Sqrt(dx * dx + dy * dy);
                if (dist > 320.0)
                {
                    continue;
                }

                var score = dist;
                if (throwerSteamId > 0 && cand.ThrowerSteamId == throwerSteamId)
                {
                    score *= 0.25;
                }

                if (score < bestScore)
                {
                    bestScore = score;
                    best = cand;
                }
            }

            if (best is not null)
            {
                best.Linked = true;
            }

            return best;
        }

        void AttachTrajectoryToGrenade(RoundGrenadeEvent grenade, TrackedProjectile? tracked, double detSeconds, float detX, float detY, float detZ)
        {
            var rz = MathF.Round(detZ, 0);
            grenade.Z = rz;
            grenade.EndZ = rz;

            if (tracked is not null)
            {
                grenade.ThrowTimeSeconds = Math.Round(tracked.ThrowTimeSeconds, 2);
                grenade.Trajectory.AddRange(tracked.Trajectory);
                grenade.Bounces.AddRange(tracked.Bounces);
                grenade.ThrowZ = tracked.Trajectory.Count > 0 ? tracked.Trajectory[0].Z : rz;

                // Ensure final detonation coordinate is the last point of the flight line
                var rx = MathF.Round(detX, 1);
                var ry = MathF.Round(detY, 1);
                if (grenade.Trajectory.Count == 0
                    || Math.Abs(grenade.Trajectory[^1].X - rx) > 1.5f
                    || Math.Abs(grenade.Trajectory[^1].Y - ry) > 1.5f)
                {
                    grenade.Trajectory.Add(new GrenadeTrajectoryPoint
                    {
                        TimeSeconds = Math.Round(detSeconds, 2),
                        X = rx,
                        Y = ry,
                        Z = rz,
                    });
                }

                if (string.IsNullOrEmpty(grenade.ThrowerSteamId) && tracked.ThrowerSteamId >= MinValidSteamId64)
                {
                    grenade.ThrowerSteamId = tracked.ThrowerSteamId.ToString();
                    grenade.ThrowerName = tracked.ThrowerName;
                    grenade.ThrowerTeam = tracked.ThrowerTeam;
                    grenade.IsTargetPlayer = tracked.ThrowerSteamId == targetSteamId;
                }
            }
            else
            {
                grenade.ThrowTimeSeconds = Math.Round(Math.Max(0.0, detSeconds - 1.2), 2);
                grenade.ThrowZ = rz;
            }
        }

        CCSWeaponBase? ResolveActiveWeapon(CCSPlayerPawn pawn) =>
            pawn.ActiveWeapon ?? (pawn.WeaponServices?.ActiveWeaponHandle.Get(demo) as CCSWeaponBase);

        void CaptureReplaySnapshot(RoundAccumulator round, bool force = false)
        {
            if (round.Finalized || demo.GameRules.WarmupPeriod || IsMatchPaused())
            {
                return;
            }

            var tick = demo.CurrentDemoTick.Value;
            if (!force && tick <= round.LastSnapshotTick)
            {
                return;
            }

            var now = demo.CurrentGameTime.Value;

            // On FACEIT / post-knife Round 1, RoundFreezeEnd may precede RoundAnnounceMatchStart or be skipped.
            // Auto-initialize FreezeEndGameTime as soon as FreezePeriod is over (or on forced snapshot).
            if (!round.FreezeEndGameTime.HasValue)
            {
                if (demo.GameRules.FreezePeriod && !force)
                {
                    return;
                }

                var rulesRoundStart = demo.GameRules.RoundStartTime.Value;
                round.FreezeEndGameTime = (rulesRoundStart > 0f && rulesRoundStart <= now)
                    ? rulesRoundStart
                    : now;
            }

            if (!force && round.LastSnapshotGameTime.HasValue && (now - round.LastSnapshotGameTime.Value) < SnapshotIntervalSeconds)
            {
                return;
            }

            if (!round.EconomyCaptured)
            {
                CaptureRoundEconomy(round);
            }

            var timeSec = Math.Round(Math.Max(0.0, now - round.FreezeEndGameTime.Value), 2);
            if (!force && round.Frames.Count > 0 && Math.Abs(round.Frames[^1].TimeSeconds - timeSec) < 0.04)
            {
                return;
            }

            var players = new List<ReplayPlayerState>(10);
            var seenSteamIds = new HashSet<ulong>();

            var bombPlanted = round.BombState.PlantTimeSeconds.HasValue;
            ulong c4CarrierSteamId = 0UL;
            if (!bombPlanted && activeC4Entity is not null && activeC4Entity.OwnerEntity is CCSPlayerPawn c4OwnerPawn)
            {
                c4CarrierSteamId = c4OwnerPawn.OriginalController?.SteamID ?? 0UL;
            }

            var anyPlayerHasBomb = false;

            foreach (var controller in demo.Players)
            {
                if (controller.SteamID < MinValidSteamId64)
                {
                    continue;
                }

                if (controller.CSTeamNum is not (CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist))
                {
                    continue;
                }

                var pawn = controller.PlayerPawn;
                if (pawn is null || !pawn.IsAlive || pawn.Health <= 0)
                {
                    continue;
                }

                if (!seenSteamIds.Add(controller.SteamID))
                {
                    continue;
                }

                var origin = pawn.Origin;
                var isFlashed = blindUntilBySteamId.TryGetValue(controller.SteamID, out var blindUntil)
                    && now < blindUntil;

                var hasBomb = false;
                if (!bombPlanted && controller.CSTeamNum == CSTeamNumber.Terrorist)
                {
                    hasBomb = (c4CarrierSteamId != 0UL && controller.SteamID == c4CarrierSteamId)
                        || pawn.Weapons.Any(w => w is CC4);
                    if (hasBomb)
                    {
                        anyPlayerHasBomb = true;
                    }
                }

                var (activeShortWeapon, activeItemCat) = ClassifyWeaponItem(ResolveActiveWeapon(pawn));

                players.Add(new ReplayPlayerState
                {
                    SteamId = controller.SteamID.ToString(),
                    Name = string.IsNullOrWhiteSpace(controller.PlayerName)
                        ? controller.SteamID.ToString()
                        : controller.PlayerName,
                    Team = FormatSide(controller.CSTeamNum),
                    X = MathF.Round(origin.X, 1),
                    Y = MathF.Round(origin.Y, 1),
                    Z = MathF.Round(origin.Z, 0),
                    Yaw = MathF.Round(pawn.EyeAngles.Yaw, 1),
                    Hp = pawn.Health,
                    IsAlive = true,
                    ActiveWeapon = activeShortWeapon,
                    ActiveItemCategory = activeItemCat,
                    IsFlashed = isFlashed,
                    HasBomb = hasBomb,
                });
            }

            CaptureLoadoutKeyframes(round, forceAll: round.LoadoutFrames.Count == 0);

            float? droppedBombX = null;
            float? droppedBombY = null;
            float? droppedBombZ = null;
            if (!bombPlanted && !anyPlayerHasBomb && activeC4Entity is not null && activeC4Entity.OwnerEntity is null)
            {
                var c4Pos = activeC4Entity.Origin;
                if (c4Pos.X != 0f || c4Pos.Y != 0f)
                {
                    droppedBombX = MathF.Round(c4Pos.X, 1);
                    droppedBombY = MathF.Round(c4Pos.Y, 1);
                    droppedBombZ = MathF.Round(c4Pos.Z, 0);
                }
            }

            var frame = new ReplayFrame
            {
                TimeSeconds = timeSec,
                DroppedBombX = droppedBombX,
                DroppedBombY = droppedBombY,
                DroppedBombZ = droppedBombZ,
                Players = players,
            };

            if (round.Frames.Count > 0 && Math.Abs(round.Frames[^1].TimeSeconds - timeSec) < 0.04)
            {
                round.Frames[^1] = frame;
            }
            else
            {
                round.Frames.Add(frame);
            }

            round.LastSnapshotGameTime = now;
            round.LastSnapshotTick = tick;
            if (timeSec > round.DurationSeconds)
            {
                round.DurationSeconds = timeSec;
            }
        }

        void SampleSingleInferno(TrackedInferno tracked, RoundAccumulator round, bool force = false)
        {
            if (tracked.Completed || round.Finalized)
            {
                return;
            }

            if (tracked.Entity is null && tracked.EntityId > 0)
            {
                tracked.Entity = demo.GetEntityByIndex<CInferno>(new CEntityIndex((uint)tracked.EntityId));
                if (tracked.Entity is null)
                {
                    return;
                }

                if (string.IsNullOrEmpty(tracked.Grenade.ThrowerSteamId)
                    && tracked.Entity.OwnerEntity is CCSPlayerPawn lateOwnerPawn
                    && lateOwnerPawn.OriginalController is { } lateOwnerCtrl
                    && lateOwnerCtrl.SteamID >= MinValidSteamId64)
                {
                    tracked.Grenade.ThrowerSteamId = lateOwnerCtrl.SteamID.ToString();
                    tracked.Grenade.ThrowerName = lateOwnerCtrl.PlayerName ?? lateOwnerCtrl.SteamID.ToString();
                    tracked.Grenade.ThrowerTeam = FormatSide(lateOwnerCtrl.CSTeamNum);
                    tracked.Grenade.IsTargetPlayer = lateOwnerCtrl.SteamID == targetSteamId;
                }
            }

            var inf = tracked.Entity;
            if (inf is null)
            {
                return;
            }

            var now = demo.CurrentGameTime.Value;
            if (!force && (now - tracked.LastSampleGameTime) < InfernoSampleIntervalSeconds)
            {
                return;
            }

            tracked.LastSampleGameTime = now;
            var sec = Math.Round(GetSecondsSinceFreezeEnd(round), 2);
            var positions = inf.FirePositions;
            var burning = inf.FireIsBurning;
            if (positions is null || burning is null)
            {
                return;
            }

            var count = Math.Min(inf.FireCount, Math.Min(positions.Length, burning.Length));
            var origin = inf.Origin;
            var hasValidOrigin = origin.X != 0f || origin.Y != 0f || origin.Z != 0f;

            for (var i = 0; i < count; i++)
            {
                var isBurning = burning[i];
                if (isBurning)
                {
                    if (tracked.CellsByIndex.TryGetValue(i, out var activeSlotCell) && activeSlotCell.ExtinguishTimeSeconds <= 0.0)
                    {
                        continue;
                    }
                    if (tracked.IgnoredIndices.Contains(i))
                    {
                        continue;
                    }

                    var fp = positions[i];
                    if (fp.X == 0f && fp.Y == 0f && fp.Z == 0f)
                    {
                        continue;
                    }

                    // CS2 Source 2 FirePositions are world-space; fallback to Origin + delta only if clearly relative in XY and Z
                    float wx = fp.X;
                    float wy = fp.Y;
                    float wz = fp.Z;
                    var isRelativeXY = hasValidOrigin
                        && (MathF.Abs(origin.X) > 420f || MathF.Abs(origin.Y) > 420f)
                        && MathF.Abs(fp.X) <= 320f
                        && MathF.Abs(fp.Y) <= 320f
                        && (MathF.Abs(fp.X - origin.X) > 420f || MathF.Abs(fp.Y - origin.Y) > 420f);
                    var isRelativeZ = MathF.Abs(origin.Z) <= 320f
                        || (MathF.Abs(fp.Z - origin.Z) > 320f && MathF.Abs(fp.Z) <= 256f);
                    if (isRelativeXY && isRelativeZ)
                    {
                        wx = origin.X + fp.X;
                        wy = origin.Y + fp.Y;
                        wz = origin.Z + fp.Z;
                    }

                    var rx = MathF.Round(wx, 1);
                    var ry = MathF.Round(wy, 1);
                    var rz = MathF.Round(wz, 0);

                    var tooClose = false;
                    foreach (var existing in tracked.Grenade.FireCells)
                    {
                        if (existing.ExtinguishTimeSeconds > 0.0)
                        {
                            continue;
                        }
                        var dx = existing.X - rx;
                        var dy = existing.Y - ry;
                        if ((dx * dx + dy * dy) < FireCellMinSpacingUnitsSq && MathF.Abs(existing.Z - rz) < 64f)
                        {
                            tooClose = true;
                            break;
                        }
                    }

                    if (tooClose)
                    {
                        tracked.IgnoredIndices.Add(i);
                        continue;
                    }

                    var cell = new FireCellInfo
                    {
                        X = rx,
                        Y = ry,
                        Z = rz,
                        IgniteTimeSeconds = sec,
                        ExtinguishTimeSeconds = 0.0,
                    };
                    tracked.CellsByIndex[i] = cell;
                    tracked.Grenade.FireCells.Add(cell);
                }
                else
                {
                    tracked.IgnoredIndices.Remove(i);
                    if (tracked.CellsByIndex.TryGetValue(i, out var cell) && cell.ExtinguishTimeSeconds <= 0.0)
                    {
                        cell.ExtinguishTimeSeconds = sec;
                    }
                }
            }
        }

        void SampleActiveInfernos(RoundAccumulator round)
        {
            if (round.ActiveInfernos.Count == 0 || round.Finalized)
            {
                return;
            }

            foreach (var tracked in round.ActiveInfernos.Values)
            {
                SampleSingleInferno(tracked, round);
            }
        }

        void CloseTrackedInferno(RoundAccumulator round, int entityId, double closeSec)
        {
            if (!round.ActiveInfernos.Remove(entityId, out var tracked))
            {
                return;
            }

            tracked.Completed = true;
            foreach (var cell in tracked.Grenade.FireCells)
            {
                if (cell.ExtinguishTimeSeconds <= 0.0 || cell.ExtinguishTimeSeconds < cell.IgniteTimeSeconds)
                {
                    cell.ExtinguishTimeSeconds = Math.Max(closeSec, cell.IgniteTimeSeconds);
                }
            }
        }

        void FlushPendingBulletImpacts(RoundAccumulator round)
        {
            if (round.PendingTickImpacts.Count == 0)
            {
                round.PendingImpactsTick = -1;
                return;
            }

            foreach (var entry in round.PendingTickImpacts.Values)
            {
                if (round.BulletTracers.Count >= MaxBulletTracersPerRound)
                {
                    break;
                }

                if (entry.Impacts.Count == 0)
                {
                    continue;
                }

                if (entry.IsRapidFire)
                {
                    var minGap = entry.ShooterId == targetSteamId
                        ? TargetRapidFireTracerThrottleSeconds
                        : RapidFireTracerThrottleSeconds;
                    if (round.LastRapidTracerGameTimeByShooter.TryGetValue(entry.ShooterId, out var prevRapidGt)
                        && (entry.GameTime - prevRapidGt) < minGap)
                    {
                        continue;
                    }
                }

                var emitted = false;
                if (entry.IsShotgun && entry.Impacts.Count > 1)
                {
                    // Cap shotgun pellets per tick to up to 3 representative spread rays (wrap angles across ±π West seam)
                    var refAngle = Math.Atan2(entry.Impacts[0].Y - entry.StartY, entry.Impacts[0].X - entry.StartX);
                    var ordered = entry.Impacts
                        .Select(p =>
                        {
                            var rawAngle = Math.Atan2(p.Y - entry.StartY, p.X - entry.StartX);
                            var relAngle = rawAngle - refAngle;
                            if (relAngle > Math.PI) relAngle -= 2.0 * Math.PI;
                            else if (relAngle < -Math.PI) relAngle += 2.0 * Math.PI;
                            return (Impact: p, RelAngle: relAngle);
                        })
                        .OrderBy(x => x.RelAngle)
                        .Select(x => x.Impact)
                        .ToList();
                    var pickIndices = ordered.Count == 2
                        ? new[] { 0, 1 }
                        : new[] { 0, ordered.Count / 2, ordered.Count - 1 };

                    foreach (var idx in pickIndices)
                    {
                        if (round.BulletTracers.Count >= MaxBulletTracersPerRound)
                        {
                            break;
                        }

                        var imp = ordered[idx];
                        var dx = (double)imp.X - entry.StartX;
                        var dy = (double)imp.Y - entry.StartY;
                        var dz = (double)imp.Z - entry.StartZ;
                        if ((dx * dx + dy * dy + dz * dz) < MinBulletTracerLengthUnitsSq)
                        {
                            continue;
                        }

                        round.BulletTracers.Add(new BulletTracerEvent
                        {
                            TimeSeconds = entry.TimeSeconds,
                            ShooterSteamId = entry.ShooterSteamId,
                            Team = entry.Team,
                            Weapon = entry.Weapon,
                            StartX = entry.StartX,
                            StartY = entry.StartY,
                            StartZ = entry.StartZ,
                            EndX = MathF.Round(imp.X, 0),
                            EndY = MathF.Round(imp.Y, 0),
                            EndZ = MathF.Round(imp.Z, 0),
                        });
                        emitted = true;
                    }
                }
                else
                {
                    // Wallbang / penetration: keep the farthest impact in this tick so the tracer spans full distance
                    var farthest = entry.Impacts[0];
                    var maxDistSq = -1.0;
                    foreach (var imp in entry.Impacts)
                    {
                        var dx = (double)imp.X - entry.StartX;
                        var dy = (double)imp.Y - entry.StartY;
                        var dz = (double)imp.Z - entry.StartZ;
                        var dSq = dx * dx + dy * dy + dz * dz;
                        if (dSq > maxDistSq)
                        {
                            maxDistSq = dSq;
                            farthest = imp;
                        }
                    }

                    if (maxDistSq >= MinBulletTracerLengthUnitsSq)
                    {
                        round.BulletTracers.Add(new BulletTracerEvent
                        {
                            TimeSeconds = entry.TimeSeconds,
                            ShooterSteamId = entry.ShooterSteamId,
                            Team = entry.Team,
                            Weapon = entry.Weapon,
                            StartX = entry.StartX,
                            StartY = entry.StartY,
                            StartZ = entry.StartZ,
                            EndX = MathF.Round(farthest.X, 0),
                            EndY = MathF.Round(farthest.Y, 0),
                            EndZ = MathF.Round(farthest.Z, 0),
                        });
                        emitted = true;
                    }
                }

                if (emitted && entry.IsRapidFire)
                {
                    round.LastRapidTracerGameTimeByShooter[entry.ShooterId] = entry.GameTime;
                }
            }

            round.PendingTickImpacts.Clear();
            round.PendingImpactsTick = -1;
        }

        void UpsertLoadoutKeyframe(RoundAccumulator round, ulong sid, LoadoutKeyframe keyframe)
        {
            if (round.LastLoadoutFrameIndexBySteamId.TryGetValue(sid, out var prevIdx)
                && prevIdx >= 0
                && prevIdx < round.LoadoutFrames.Count
                && Math.Abs(round.LoadoutFrames[prevIdx].TimeSeconds - keyframe.TimeSeconds) < 0.04)
            {
                round.LoadoutFrames[prevIdx] = keyframe;
                return;
            }

            round.LastLoadoutFrameIndexBySteamId[sid] = round.LoadoutFrames.Count;
            round.LoadoutFrames.Add(keyframe);
        }

        void CaptureLoadoutKeyframes(RoundAccumulator round, bool forceAll = false, ulong? forceDeadSteamId = null)
        {
            if (round.Finalized || demo.GameRules.WarmupPeriod || IsMatchPaused())
            {
                return;
            }

            var timeSec = round.FreezeEndGameTime.HasValue
                ? Math.Round(Math.Max(0.0, demo.CurrentGameTime.Value - round.FreezeEndGameTime.Value), 2)
                : 0.0;

            var bombPlanted = round.BombState.PlantTimeSeconds.HasValue;
            ulong c4CarrierSteamId = 0UL;
            if (!bombPlanted && activeC4Entity is not null && activeC4Entity.OwnerEntity is CCSPlayerPawn c4OwnerPawn)
            {
                c4CarrierSteamId = c4OwnerPawn.OriginalController?.SteamID ?? 0UL;
            }

            var seen = new HashSet<ulong>();
            foreach (var controller in demo.Players)
            {
                var sid = controller.SteamID;
                if (sid < MinValidSteamId64
                    || controller.CSTeamNum is not (CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)
                    || !seen.Add(sid))
                {
                    continue;
                }

                var teamStr = FormatSide(controller.CSTeamNum);
                var nameStr = string.IsNullOrWhiteSpace(controller.PlayerName) ? sid.ToString() : controller.PlayerName;
                var pawn = controller.PlayerPawn;
                var isAlive = forceDeadSteamId != sid
                    && !round.RoundDied.Contains(sid)
                    && pawn is { IsAlive: true, Health: > 0 };

                int money;
                if (round.HasEnded && round.LastMoneyBySteamId.TryGetValue(sid, out var frozenMoney))
                {
                    money = frozenMoney;
                }
                else
                {
                    money = Math.Max(0, controller.InGameMoneyServices?.Account ?? 0);
                    round.LastMoneyBySteamId[sid] = money;
                }

                var hp = 0;
                var armor = 0;
                var hasHelmet = false;
                var hasKit = false;
                var hasC4 = false;
                var primary = string.Empty;
                var secondary = string.Empty;
                var activeWeapon = string.Empty;
                var activeCat = string.Empty;
                var gSmoke = 0;
                var gFlash = 0;
                var gHe = 0;
                var gMolotov = 0;
                var gDecoy = 0;

                if (isAlive && pawn is not null)
                {
                    hp = pawn.Health;
                    armor = Math.Clamp(pawn.ArmorValue, 0, 100);
                    hasHelmet = pawn.ItemServices?.HasHelmet ?? false;
                    hasKit = controller.CSTeamNum == CSTeamNumber.CounterTerrorist
                        && (pawn.ItemServices?.HasDefuser ?? false);

                    (activeWeapon, activeCat) = ClassifyWeaponItem(ResolveActiveWeapon(pawn));

                    if (!bombPlanted && controller.CSTeamNum == CSTeamNumber.Terrorist && c4CarrierSteamId == sid)
                    {
                        hasC4 = true;
                    }

                    foreach (var w in pawn.Weapons)
                    {
                        if (w is null) continue;
                        var (wName, wCat) = ClassifyWeaponItem(w);
                        if (wCat == "c4")
                        {
                            if (!bombPlanted) hasC4 = true;
                        }
                        else if (wCat == "primary")
                        {
                            if (string.IsNullOrEmpty(primary)) primary = wName;
                        }
                        else if (wCat == "secondary")
                        {
                            if (string.IsNullOrEmpty(secondary)) secondary = wName;
                        }
                        else if (wCat == "grenade")
                        {
                            if (wName == "Smoke") gSmoke++;
                            else if (wName == "Flash") gFlash++;
                            else if (wName == "HE") gHe++;
                            else if (wName is "Molotov" or "Incendiary") gMolotov++;
                            else if (wName == "Decoy") gDecoy++;
                        }
                    }
                }

                round.LastLoadoutMetaBySteamId[sid] = (teamStr, nameStr, isAlive);

                // Exclude activeWeapon/activeCat from change-detection sig so QQ-switching doesn't spam keyframes
                var sig = $"{teamStr}|{(isAlive ? 1 : 0)}|{hp}|{armor}|{(hasHelmet ? 1 : 0)}|{(hasKit ? 1 : 0)}|{(hasC4 ? 1 : 0)}|{money}|{primary}|{secondary}|{gSmoke},{gFlash},{gHe},{gMolotov},{gDecoy}";

                if (!forceAll
                    && round.LastLoadoutSignatureBySteamId.TryGetValue(sid, out var prevSig)
                    && string.Equals(prevSig, sig, StringComparison.Ordinal))
                {
                    continue;
                }

                round.LastLoadoutSignatureBySteamId[sid] = sig;
                UpsertLoadoutKeyframe(round, sid, new LoadoutKeyframe
                {
                    TimeSeconds = timeSec,
                    SteamId = sid.ToString(),
                    Team = teamStr,
                    Name = nameStr,
                    IsAlive = isAlive,
                    Health = hp,
                    Armor = armor,
                    HasHelmet = hasHelmet,
                    HasDefuseKit = hasKit,
                    HasC4 = hasC4,
                    Money = money,
                    PrimaryWeapon = primary,
                    SecondaryWeapon = secondary,
                    ActiveWeapon = activeWeapon,
                    ActiveItemCategory = activeCat,
                    Grenades = new PlayerGrenadeInventory
                    {
                        Smoke = gSmoke,
                        Flash = gFlash,
                        He = gHe,
                        Molotov = gMolotov,
                        Decoy = gDecoy,
                    },
                });
            }

            // Emit dead/offline keyframe if a previously alive tracked player disconnected mid-round
            foreach (var (prevSid, meta) in round.LastLoadoutMetaBySteamId.ToList())
            {
                if (seen.Contains(prevSid) || !meta.IsAlive)
                {
                    continue;
                }

                var frozenMoney = round.LastMoneyBySteamId.TryGetValue(prevSid, out var m) ? m : 0;
                var deadSig = $"{meta.Team}|0|0|0|0|0|0|{frozenMoney}|||0,0,0,0,0";
                round.LastLoadoutMetaBySteamId[prevSid] = (meta.Team, meta.Name, false);
                if (!forceAll
                    && round.LastLoadoutSignatureBySteamId.TryGetValue(prevSid, out var prevSig)
                    && string.Equals(prevSig, deadSig, StringComparison.Ordinal))
                {
                    continue;
                }

                round.LastLoadoutSignatureBySteamId[prevSid] = deadSig;
                UpsertLoadoutKeyframe(round, prevSid, new LoadoutKeyframe
                {
                    TimeSeconds = timeSec,
                    SteamId = prevSid.ToString(),
                    Team = meta.Team,
                    Name = meta.Name,
                    IsAlive = false,
                    Health = 0,
                    Armor = 0,
                    HasHelmet = false,
                    HasDefuseKit = false,
                    HasC4 = false,
                    Money = frozenMoney,
                    PrimaryWeapon = string.Empty,
                    SecondaryWeapon = string.Empty,
                    ActiveWeapon = string.Empty,
                    ActiveItemCategory = string.Empty,
                    Grenades = new PlayerGrenadeInventory(),
                });
            }
        }

        void CaptureRoundEconomy(RoundAccumulator round)
        {
            var ctEquip = 0;
            var tEquip = 0;
            var totalCashSpentAll = 0;
            var anyPlayerSeen = false;
            var ctKitCount = 0;
            var targetEquip = 0;
            var targetCashSpent = 0;
            var targetMoneyLeft = 0;
            var targetHasKit = false;
            var targetSeen = false;
            var teammateEquipValues = new List<int>(4);

            var side = round.PlayerSide is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist
                ? round.PlayerSide
                : lastKnownSide;

            // Pass 1: Resolve target player's exact current side first (critical on halftime R13 & OT side swaps)
            foreach (var controller in demo.Players)
            {
                if (controller.SteamID != targetSteamId) continue;
                if (controller.CSTeamNum is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)
                {
                    side = controller.CSTeamNum;
                    round.PlayerSide = side;
                    lastKnownSide = side;
                    break;
                }
            }

            // Pass 2: Aggregate team/enemy equipment & teammate eco values with guaranteed accurate side
            foreach (var controller in demo.Players)
            {
                if (controller.SteamID < MinValidSteamId64) continue;
                if (controller.CSTeamNum is not (CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)) continue;

                TrackScoreboardPlayer(controller);
                round.RoundPlayerSides[controller.SteamID] = controller.CSTeamNum;

                var pawn = controller.PlayerPawn;
                if (pawn is null) continue;
                anyPlayerSeen = true;

                var equipVal = Math.Max(
                    (int)pawn.CurrentEquipmentValue,
                    Math.Max((int)pawn.FreezetimeEndEquipmentValue, (int)pawn.RoundStartEquipmentValue));
                totalCashSpentAll += Math.Max(0, controller.InGameMoneyServices?.CashSpentThisRound ?? 0);

                if (controller.CSTeamNum == CSTeamNumber.CounterTerrorist)
                {
                    ctEquip += equipVal;
                    if (pawn.ItemServices?.HasDefuser == true) ctKitCount++;
                }
                else
                {
                    tEquip += equipVal;
                }

                if (controller.SteamID == targetSteamId)
                {
                    targetSeen = true;
                    targetEquip = equipVal;
                    targetCashSpent = controller.InGameMoneyServices?.CashSpentThisRound ?? 0;
                    targetMoneyLeft = controller.InGameMoneyServices?.Account ?? 0;
                    targetHasKit = pawn.ItemServices?.HasDefuser == true;
                }
                else if (controller.CSTeamNum == side)
                {
                    teammateEquipValues.Add(equipVal);
                }
            }

            if (!anyPlayerSeen) return;

            if (side == CSTeamNumber.CounterTerrorist)
            {
                round.TeamEquipmentValue = ctEquip;
                round.EnemyEquipmentValue = tEquip;
            }
            else if (side == CSTeamNumber.Terrorist)
            {
                round.TeamEquipmentValue = tEquip;
                round.EnemyEquipmentValue = ctEquip;
            }
            else
            {
                round.TeamEquipmentValue = ctEquip;
                round.EnemyEquipmentValue = tEquip;
            }

            round.BuyType = ClassifyBuyType(round.RoundNumber, round.TeamEquipmentValue);
            round.EnemyBuyType = ClassifyBuyType(round.RoundNumber, round.EnemyEquipmentValue);
            round.TotalCashSpentAllPlayers = totalCashSpentAll;
            round.EconomyCaptured = true;

            if (targetSeen)
            {
                // Track CT kit purchase rate & NoKitWithExcessMoney on FullBuy rounds
                if (side == CSTeamNumber.CounterTerrorist && round.BuyType == "FullBuy")
                {
                    round.CountedCtFullBuy = true;
                    round.TargetHadKitOnFullBuy = targetHasKit;
                    if (!targetHasKit && targetMoneyLeft >= 1000 && ctKitCount < 3)
                    {
                        round.NoKitExcessMoneyAmount = targetMoneyLeft;
                        round.CtKitCountAtBuy = ctKitCount;
                    }
                }

                // Track SoloForceBuy: target spent >= $2500 (or equip >= $2800) while 3+ teammates are on full eco (< $1500)
                if (round.RoundNumber != 1 && round.RoundNumber != 13)
                {
                    var ecoTeammates = teammateEquipValues.Count(v => v < 1500);
                    var targetForced = targetCashSpent >= 2500 || targetEquip >= 2800;
                    if (targetForced && ecoTeammates >= 3)
                    {
                        round.TargetDidSoloForce = true;
                        round.SoloForceSpent = Math.Max(targetCashSpent, targetEquip);
                        round.SoloForceEcoTeammates = ecoTeammates;
                    }
                }
            }
        }

        int GetOpponentWinsSoFar() => completedRounds.Count(r =>
            r.WinnerSide is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist
            && r.PlayerSide is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist
            && r.WinnerSide != r.PlayerSide);

        void FinalizeCurrentRound()
        {
            if (currentRound is null || currentRound.Finalized)
            {
                return;
            }

            // Discard FACEIT knife rounds before match start (all kills by knife, $0 spent, no gun fire, no bomb plant)
            if (completedRounds.Count == 0
                && currentRound.KnifeKillsCount > 0
                && !currentRound.HasNonKnifeKill
                && !currentRound.HasNonKnifeWeaponFire
                && !currentRound.BombState.PlantTimeSeconds.HasValue
                && currentRound.TotalCashSpentAllPlayers == 0)
            {
                ResetMatchState();
                return;
            }

            // Skip completely empty phantom rounds (e.g., created during technical pause / round restore)
            if (!currentRound.HasEnded
                && currentRound.WinnerSide is CSTeamNumber.Unassigned or CSTeamNumber.Spectator
                && currentRound.Events.Count == 0
                && currentRound.ReplayKills.Count == 0
                && currentRound.Damage == 0
                && !currentRound.BombState.PlantTimeSeconds.HasValue)
            {
                currentRound.Finalized = true;
                currentRound = null;
                blindUntilBySteamId.Clear();
                pendingMolotovThrowers.Clear();
                targetLookHistory.Clear();
                return;
            }

            FlushPendingBulletImpacts(currentRound);
            var finalizeSec = Math.Round(Math.Max(currentRound.DurationSeconds, GetSecondsSinceFreezeEnd(currentRound)), 2);
            foreach (var infernoEntityId in currentRound.ActiveInfernos.Keys.ToList())
            {
                CloseTrackedInferno(currentRound, infernoEntityId, finalizeSec);
            }

            CaptureReplaySnapshot(currentRound, force: true);

            if (currentRound.ActiveDefuseAttempt is { } danglingDefuse)
            {
                danglingDefuse.EndTimeSeconds = Math.Round(Math.Max(currentRound.DurationSeconds, danglingDefuse.StartTimeSeconds), 2);
                currentRound.ActiveDefuseAttempt = null;
            }
            activePlantedC4 = null;

            if (currentRound.PlayerSide is CSTeamNumber.Unassigned or CSTeamNumber.Spectator)
            {
                var target = FindTargetController();
                UpdatePlayerIdentity(target);
                if (lastKnownSide is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist)
                {
                    currentRound.PlayerSide = lastKnownSide;
                }
            }

            if (currentRound.WinnerSide is CSTeamNumber.Unassigned or CSTeamNumber.Spectator)
            {
                var rulesWinner = (CSTeamNumber)demo.GameRules.RoundEndWinnerTeam;
                if (rulesWinner is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist)
                {
                    currentRound.WinnerSide = rulesWinner;
                }
            }

            var roundEndCap = Math.Max(currentRound.DurationSeconds, 5.0);
            foreach (var g in currentRound.Grenades)
            {
                if (!g.ExtinguishedBySmoke && g.EndTimeSeconds <= g.DetonateTimeSeconds)
                {
                    g.EndTimeSeconds = g.Type switch
                    {
                        "Smoke" => Math.Round(Math.Min(g.DetonateTimeSeconds + 20.0, roundEndCap + 2.0), 2),
                        "Molotov" => Math.Round(Math.Min(g.DetonateTimeSeconds + 7.0, roundEndCap + 2.0), 2),
                        "Flash" => Math.Round(g.DetonateTimeSeconds + 1.5, 2),
                        _ => Math.Round(g.DetonateTimeSeconds + 1.0, 2),
                    };
                }
                g.ExpireTimeSeconds = g.EndTimeSeconds;
                g.StartSeconds = g.DetonateTimeSeconds;
                g.EndSeconds = g.EndTimeSeconds;

                if (g.Type == "Molotov")
                {
                    var instantlyExtinguishedBySmoke = g.ExtinguishedBySmoke
                        && (g.EndTimeSeconds - g.DetonateTimeSeconds) < 0.25;
                    if (g.FireCells.Count == 0)
                    {
                        if (!instantlyExtinguishedBySmoke)
                        {
                            g.FireCells.AddRange(BuildFallbackFireCells(g.X, g.Y, g.Z ?? 0f, g.DetonateTimeSeconds, g.EndTimeSeconds));
                        }
                    }
                    else
                    {
                        foreach (var cell in g.FireCells)
                        {
                            if (cell.ExtinguishTimeSeconds <= 0.0 || cell.ExtinguishTimeSeconds < cell.IgniteTimeSeconds)
                            {
                                cell.ExtinguishTimeSeconds = Math.Round(Math.Max(g.EndTimeSeconds, cell.IgniteTimeSeconds), 2);
                            }
                        }
                    }
                }
            }

            // Resolve any pending solo dry early death (only counted if NOT traded within 4.5s)
            if (currentRound.PendingDryEarlyDeath is { } pendingDry)
            {
                dryEarlyDeathCount++;
                var dryId = $"dry-early-r{currentRound.RoundNumber}-{personalMistakes.Count + 1}";
                var dryTitle = $"Соло суха рання смерть на {pendingDry.DeathSeconds:F1}с";
                var dryDesc = $"Загинув до 25-ї секунди без тіммейта поруч (≤ 700u), без утілки за останні 5с і без розміну протягом 4.5с (вбив {pendingDry.KillerName} з {pendingDry.DisplayWeapon}).";
                personalMistakes.Add(new AnalysisIncident
                {
                    Id = dryId,
                    Category = "DryEarlyDeath",
                    Severity = "high",
                    RoundNumber = currentRound.RoundNumber,
                    TimeSeconds = pendingDry.DeathSeconds,
                    Title = dryTitle,
                    Description = dryDesc,
                });
                if (pendingDry.X.HasValue || pendingDry.Y.HasValue)
                {
                    deepMistakeIncidents.Add(new DeepMistakeIncident
                    {
                        Id = dryId,
                        RoundNumber = currentRound.RoundNumber,
                        TimeSeconds = pendingDry.DeathSeconds,
                        Category = "DryEarlyDeath",
                        Severity = "high",
                        Title = dryTitle,
                        Details = dryDesc,
                        X = pendingDry.X,
                        Y = pendingDry.Y,
                        Z = pendingDry.Z,
                    });
                }
                currentRound.PendingDryEarlyDeath = null;
            }

            // Capture any active players missed at round start and finalize per-round Scoreboard / KAST
            foreach (var p in demo.Players)
            {
                if (p.SteamID < MinValidSteamId64) continue;
                if (p.CSTeamNum is not (CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)) continue;
                TrackScoreboardPlayer(p);
                currentRound.RoundPlayerSides.TryAdd(p.SteamID, p.CSTeamNum);
            }

            foreach (var (sid, sideInRound) in currentRound.RoundPlayerSides)
            {
                if (!scoreboardBySteamId.TryGetValue(sid, out var sb)) continue;
                sb.RoundsPlayed++;
                sb.LastTeam = sideInRound;
                if (currentRound.PlayerSide is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)
                {
                    if (sideInRound == currentRound.PlayerSide) sb.SameTeamRounds++;
                    else sb.OppTeamRounds++;
                }

                var hasK = currentRound.RoundKillsBy.Contains(sid);
                var hasA = currentRound.RoundAssistsBy.Contains(sid);
                var survived = !currentRound.RoundDied.Contains(sid);
                var traded = currentRound.RoundTraded.Contains(sid);
                if (hasK || hasA || survived || traded)
                {
                    sb.KastRounds++;
                }
            }

            // Resolve any pending untraded death near teammate
            if (currentRound.PendingUntradedDeath is { } pendingUntraded)
            {
                untradedDeathsNearTeammate++;
                teamIncidents.Add(new AnalysisIncident
                {
                    Id = $"team-untraded-r{currentRound.RoundNumber}",
                    Category = "UntradedDeath",
                    Severity = "high",
                    RoundNumber = currentRound.RoundNumber,
                    TimeSeconds = pendingUntraded.DeathSeconds,
                    Title = "Нерозміняна смерть поруч із тіммейтом",
                    Description = $"Тіммейт {pendingUntraded.TeammateName} був за ~{pendingUntraded.DistanceUnits} юнітів, але не розміняв {pendingUntraded.KillerName} протягом 4.5с.",
                });
                currentRound.PendingUntradedDeath = null;
            }

            var roundWon = currentRound.WinnerSide is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist
                && currentRound.PlayerSide is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist
                && currentRound.WinnerSide == currentRound.PlayerSide;

            var roundLost = currentRound.WinnerSide is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist
                && currentRound.PlayerSide is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist
                && currentRound.WinnerSide != currentRound.PlayerSide;

            // Record clutch attempt result
            if (currentRound.ClutchEnemiesRemaining > 0)
            {
                clutchDetails.Add(new ClutchAttemptInfo
                {
                    RoundNumber = currentRound.RoundNumber,
                    EnemiesRemaining = currentRound.ClutchEnemiesRemaining,
                    Won = roundWon,
                    StartSeconds = currentRound.ClutchStartSeconds,
                });
            }

            // Record thrown advantage round (e.g. 5v3, 4v2, 5v4 after open kill)
            if (roundLost && !string.IsNullOrEmpty(currentRound.BestAdvantageLabel))
            {
                thrownAdvantageRoundsCount++;
                teamIncidents.Add(new AnalysisIncident
                {
                    Id = $"team-thrown-r{currentRound.RoundNumber}",
                    Category = "ThrownAdvantage",
                    Severity = "high",
                    RoundNumber = currentRound.RoundNumber,
                    TimeSeconds = currentRound.BestAdvantageSeconds,
                    Title = $"Злитий раунд із перевагою ({currentRound.BestAdvantageLabel})",
                    Description = $"Команда мала перевагу {currentRound.BestAdvantageLabel}, але все одно програла раунд.",
                });
            }

            // Advanced Economy Habits checks at round end
            var isHalfEndOrMatchPoint = IsHalfEndOrMatchPointRound(currentRound.RoundNumber, GetOpponentWinsSoFar());
            if (currentRound.CountedCtFullBuy)
            {
                ctFullBuyRounds++;
                if (currentRound.TargetHadKitOnFullBuy)
                {
                    ctFullBuyWithKit++;
                }
                if (currentRound.NoKitExcessMoneyAmount.HasValue && !isHalfEndOrMatchPoint)
                {
                    noKitWithExcessMoneyCount++;
                    economyMistakes.Add(new EconomyMistakeItem
                    {
                        Id = $"econ-nokit-r{currentRound.RoundNumber}",
                        Type = "NoKitWithExcessMoney",
                        RoundNumber = currentRound.RoundNumber,
                        TimeSeconds = 0.0,
                        Title = $"Без Defuse Kit із ${currentRound.NoKitExcessMoneyAmount.Value:N0} на балансі",
                        Description = $"У збройовому раунді за CT після закупу лишилось ${currentRound.NoKitExcessMoneyAmount.Value:N0}, а в команди було лише {currentRound.CtKitCountAtBuy} кіт(ів) — варто було докупити кіт за $400.",
                        Severity = "medium",
                    });
                }
            }

            if (currentRound.TargetDidSoloForce && roundLost)
            {
                soloForceBuyCount++;
                economyMistakes.Add(new EconomyMistakeItem
                {
                    Id = $"econ-soloforce-r{currentRound.RoundNumber}",
                    Type = "SoloForceBuy",
                    RoundNumber = currentRound.RoundNumber,
                    TimeSeconds = 0.0,
                    Title = $"Одиночний форс-бай (~${currentRound.SoloForceSpent:N0}) на еко команди",
                    Description = $"Ти витратив/мав спорядження на ${currentRound.SoloForceSpent:N0}, коли {currentRound.SoloForceEcoTeammates} тіммейти грали повне еко (< $1,500), і раунд програно — це збиває спільну економіку.",
                    Severity = "high",
                });
            }

            currentRound.Finalized = true;
            completedRounds.Add(currentRound);
            currentRound = null;
            blindUntilBySteamId.Clear();
            pendingMolotovThrowers.Clear();
            targetLookHistory.Clear();
        }

        RoundAccumulator StartNewRound()
        {
            var target = FindTargetController();
            UpdatePlayerIdentity(target);

            var side = target?.CSTeamNum is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist
                ? target.CSTeamNum
                : lastKnownSide;

            var roundNumber = completedRounds.Count + 1;
            var round = new RoundAccumulator
            {
                RoundNumber = roundNumber,
                PlayerSide = side,
                RoundStartGameTime = demo.CurrentGameTime.Value,
            };

            blindUntilBySteamId.Clear();
            pendingMolotovThrowers.Clear();
            targetLookHistory.Clear();
            currentRound = round;
            return round;
        }

        // Projectile lifecycle hooks for grenade flight trajectories & wall bounces
        demo.EntityEvents.CBaseCSGrenadeProjectile.Create += proj =>
        {
            if (!IsLivePlay())
            {
                return;
            }

            var grenadeType = GetProjectileType(proj);
            if (grenadeType == "Unknown")
            {
                return;
            }

            currentRound ??= StartNewRound();
            var entityId = (int)proj.EntityIndex.Value;
            var sec = GetSecondsSinceFreezeEnd(currentRound);
            var thrower = ResolveProjectileThrower(proj);

            var tracked = new TrackedProjectile
            {
                EntityId = entityId,
                Projectile = proj,
                Type = grenadeType,
                ThrowTimeSeconds = sec,
                ThrowerSteamId = thrower?.SteamID ?? 0UL,
                ThrowerName = thrower?.PlayerName ?? "Unknown",
                ThrowerTeam = thrower is not null ? FormatSide(thrower.CSTeamNum) : "Unknown",
                LastSampleTick = demo.CurrentDemoTick.Value,
                LastBounceCount = proj.Bounces,
            };

            var pos = proj.Origin;
            if (pos.X != 0f || pos.Y != 0f)
            {
                AppendTrajectoryPoint(tracked, sec, pos.X, pos.Y, pos.Z, force: true);
            }

            currentRound.ActiveProjectiles[entityId] = tracked;
        };

        demo.EntityEvents.CBaseCSGrenadeProjectile.Delete += proj =>
        {
            if (currentRound is null)
            {
                return;
            }

            var entityId = (int)proj.EntityIndex.Value;
            if (currentRound.ActiveProjectiles.Remove(entityId, out var tracked))
            {
                var pos = proj.Origin;
                if (pos.X != 0f || pos.Y != 0f)
                {
                    AppendTrajectoryPoint(tracked, GetSecondsSinceFreezeEnd(currentRound), pos.X, pos.Y, pos.Z);
                }
                currentRound.FinishedProjectiles.Add(tracked);
            }
        };

        demo.Source1GameEvents.RoundAnnounceMatchStart += _ =>
        {
            matchLive = true;

            // Preserve active clean Round 1 if RoundStart/RoundFreezeEnd already opened it (common on FACEIT demos)
            var isCleanActiveRound1 = completedRounds.Count == 0
                && currentRound is not null
                && !currentRound.HasEnded
                && currentRound.Events.Count == 0
                && currentRound.ReplayKills.Count == 0
                && currentRound.Damage == 0;

            if (!isCleanActiveRound1)
            {
                ResetMatchState();
                StartNewRound();
            }

            if (currentRound is not null && !demo.GameRules.WarmupPeriod && !demo.GameRules.FreezePeriod)
            {
                currentRound.FreezeEndGameTime ??= demo.CurrentGameTime.Value;
                CaptureReplaySnapshot(currentRound, force: true);
            }
        };

        demo.Source1GameEvents.RoundStart += _ =>
        {
            var target = FindTargetController();
            UpdatePlayerIdentity(target);

            if (!IsLivePlay())
            {
                return;
            }

            matchLive = true;

            if (currentRound is not null
                && !currentRound.HasEnded
                && currentRound.WinnerSide is CSTeamNumber.Unassigned or CSTeamNumber.Spectator
                && currentRound.Events.Count == 0
                && currentRound.ReplayKills.Count == 0
                && currentRound.Damage == 0
                && !currentRound.BombState.PlantTimeSeconds.HasValue)
            {
                // Replace empty unended round cleanly so no grenades, infernos, projectiles, shots, or blind events leak across restarts
                var preservedRoundNumber = currentRound.RoundNumber;
                var preservedSide = lastKnownSide is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist
                    ? lastKnownSide
                    : currentRound.PlayerSide;

                currentRound = new RoundAccumulator
                {
                    RoundNumber = preservedRoundNumber,
                    PlayerSide = preservedSide,
                    RoundStartGameTime = demo.CurrentGameTime.Value,
                };
                blindUntilBySteamId.Clear();
                pendingMolotovThrowers.Clear();
                targetLookHistory.Clear();

                if (!demo.GameRules.WarmupPeriod && !demo.GameRules.FreezePeriod && !IsMatchPaused())
                {
                    currentRound.FreezeEndGameTime ??= demo.CurrentGameTime.Value;
                    CaptureReplaySnapshot(currentRound, force: true);
                }
                return;
            }

            if (currentRound is not null)
            {
                FinalizeCurrentRound();
            }

            StartNewRound();
        };

        demo.EntityEvents.CC4.Create += c4 =>
        {
            activeC4Entity = c4;
        };

        demo.EntityEvents.CC4.Delete += c4 =>
        {
            if (activeC4Entity == c4)
            {
                activeC4Entity = null;
            }
        };

        demo.EntityEvents.CPlantedC4.Create += planted =>
        {
            activePlantedC4 = planted;
            if (!IsLivePlay() || currentRound is null)
            {
                return;
            }

            var pos = planted.Origin;
            if (pos.X != 0f || pos.Y != 0f)
            {
                currentRound.BombState.PlantX = MathF.Round(pos.X, 1);
                currentRound.BombState.PlantY = MathF.Round(pos.Y, 1);
                currentRound.BombState.PlantZ = MathF.Round(pos.Z, 0);
            }

            currentRound.BombState.Site = planted.BombSite == 0 ? "A" : "B";
            currentRound.BombState.PlantTimeSeconds ??= Math.Round(GetSecondsSinceFreezeEnd(currentRound), 2);
        };

        demo.EntityEvents.CPlantedC4.Delete += planted =>
        {
            if (activePlantedC4 == planted)
            {
                activePlantedC4 = null;
            }
        };

        demo.Source1GameEvents.BombPlanted += e =>
        {
            if (!IsLivePlay()) return;
            currentRound ??= StartNewRound();

            var sec = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 2);
            currentRound.BombState.PlantTimeSeconds = sec;

            var planter = e.Player;
            if (planter is not null)
            {
                currentRound.BombState.PlanterSteamId = planter.SteamID.ToString();
                currentRound.BombState.PlanterName = string.IsNullOrWhiteSpace(planter.PlayerName)
                    ? planter.SteamID.ToString()
                    : planter.PlayerName;
            }

            if (activePlantedC4 is not null)
            {
                var pos = activePlantedC4.Origin;
                if (pos.X != 0f || pos.Y != 0f)
                {
                    currentRound.BombState.PlantX = MathF.Round(pos.X, 1);
                    currentRound.BombState.PlantY = MathF.Round(pos.Y, 1);
                    currentRound.BombState.PlantZ = MathF.Round(pos.Z, 0);
                }
                currentRound.BombState.Site = activePlantedC4.BombSite == 0 ? "A" : "B";
            }

            if (!currentRound.BombState.PlantX.HasValue && planter?.PlayerPawn is { } planterPawn)
            {
                var origin = planterPawn.Origin;
                if (origin.X != 0f || origin.Y != 0f)
                {
                    currentRound.BombState.PlantX = MathF.Round(origin.X, 1);
                    currentRound.BombState.PlantY = MathF.Round(origin.Y, 1);
                    currentRound.BombState.PlantZ = MathF.Round(origin.Z, 0);
                }
            }

            if (sec > currentRound.DurationSeconds)
            {
                currentRound.DurationSeconds = sec;
            }

            var targetAtPlant = FindTargetController()?.PlayerPawn;
            if (targetAtPlant is { IsAlive: true, Health: > 0 })
            {
                currentRound.TargetAliveAtPlant = true;
            }

            CaptureReplaySnapshot(currentRound, force: true);
        };

        demo.Source1GameEvents.BombBegindefuse += e =>
        {
            if (!IsLivePlay() || currentRound is null) return;

            var sec = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 2);
            var defuser = e.Player;
            var hasKit = e.Haskit || (defuser?.PlayerPawn?.ItemServices?.HasDefuser ?? false);

            if (currentRound.ActiveDefuseAttempt is { } previous)
            {
                previous.EndTimeSeconds = sec;
                previous.Success = false;
            }

            var attempt = new BombDefuseAttempt
            {
                StartTimeSeconds = sec,
                EndTimeSeconds = sec,
                DurationSeconds = hasKit ? 5.0 : 10.0,
                HasKit = hasKit,
                DefuserSteamId = defuser?.SteamID.ToString() ?? string.Empty,
                DefuserName = string.IsNullOrWhiteSpace(defuser?.PlayerName)
                    ? (defuser?.SteamID.ToString() ?? "CT")
                    : defuser!.PlayerName,
                Success = false,
            };

            currentRound.BombState.DefuseAttempts.Add(attempt);
            currentRound.ActiveDefuseAttempt = attempt;

            if (!currentRound.BombState.PlantX.HasValue)
            {
                var fallbackOrigin = activePlantedC4?.Origin ?? defuser?.PlayerPawn?.Origin;
                if (fallbackOrigin is { } pos && (pos.X != 0f || pos.Y != 0f))
                {
                    currentRound.BombState.PlantX = MathF.Round(pos.X, 1);
                    currentRound.BombState.PlantY = MathF.Round(pos.Y, 1);
                    currentRound.BombState.PlantZ = MathF.Round(pos.Z, 0);
                }
            }
        };

        demo.Source1GameEvents.BombAbortdefuse += _ =>
        {
            if (!IsLivePlay() || currentRound is null) return;
            if (currentRound.ActiveDefuseAttempt is { } active)
            {
                active.EndTimeSeconds = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 2);
                active.Success = false;
                currentRound.ActiveDefuseAttempt = null;
            }
        };

        demo.Source1GameEvents.BombDefused += _ =>
        {
            if (!IsLivePlay() || currentRound is null) return;
            var sec = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 2);
            currentRound.BombState.DefusedTimeSeconds = sec;

            if (currentRound.ActiveDefuseAttempt is { } active)
            {
                active.EndTimeSeconds = sec;
                active.Success = true;
                currentRound.ActiveDefuseAttempt = null;
            }

            currentRound.DurationSeconds = Math.Max(currentRound.DurationSeconds, sec + 1.5);
            CaptureReplaySnapshot(currentRound, force: true);
        };

        demo.Source1GameEvents.BombExploded += _ =>
        {
            if (!IsLivePlay() || currentRound is null) return;
            var sec = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 2);
            currentRound.BombState.ExplodeTimeSeconds = sec;

            if (currentRound.ActiveDefuseAttempt is { } active)
            {
                active.EndTimeSeconds = sec;
                active.Success = false;
                currentRound.ActiveDefuseAttempt = null;
            }

            currentRound.DurationSeconds = Math.Max(currentRound.DurationSeconds, sec + 1.5);
            CaptureReplaySnapshot(currentRound, force: true);
        };

        demo.Source1GameEvents.RoundFreezeEnd += _ =>
        {
            if (!IsLivePlay())
            {
                return;
            }

            var target = FindTargetController();
            UpdatePlayerIdentity(target);

            currentRound ??= StartNewRound();
            currentRound.FreezeEndGameTime = demo.CurrentGameTime.Value;

            if (target?.CSTeamNum is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist)
            {
                currentRound.PlayerSide = target.CSTeamNum;
            }

            CaptureRoundEconomy(currentRound);
            CaptureLoadoutKeyframes(currentRound, forceAll: true);
            CaptureReplaySnapshot(currentRound, force: true);
        };

        demo.EntityEvents.CInferno.Create += inf =>
        {
            if (!IsLivePlay() || currentRound is null || currentRound.Finalized)
            {
                return;
            }

            var entityId = (int)inf.EntityIndex.Value;
            if (entityId <= 0)
            {
                return;
            }

            if (currentRound.ActiveInfernos.TryGetValue(entityId, out var tracked)
                && !tracked.Completed
                && tracked.Entity is null)
            {
                tracked.Entity = inf;
                if (string.IsNullOrEmpty(tracked.Grenade.ThrowerSteamId)
                    && inf.OwnerEntity is CCSPlayerPawn lateOwnerPawn
                    && lateOwnerPawn.OriginalController is { } lateOwnerCtrl
                    && lateOwnerCtrl.SteamID >= MinValidSteamId64)
                {
                    tracked.Grenade.ThrowerSteamId = lateOwnerCtrl.SteamID.ToString();
                    tracked.Grenade.ThrowerName = lateOwnerCtrl.PlayerName ?? lateOwnerCtrl.SteamID.ToString();
                    tracked.Grenade.ThrowerTeam = FormatSide(lateOwnerCtrl.CSTeamNum);
                    tracked.Grenade.IsTargetPlayer = lateOwnerCtrl.SteamID == targetSteamId;
                }
                SampleSingleInferno(tracked, currentRound, force: true);
            }
        };

        demo.EntityEvents.CInferno.Delete += inf =>
        {
            if (currentRound is null || currentRound.Finalized)
            {
                return;
            }

            var entityId = (int)inf.EntityIndex.Value;
            var seconds = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 2);
            if (currentRound.InfernosByEntityId.Remove(entityId, out var inferno))
            {
                if (seconds >= inferno.DetonateTimeSeconds)
                {
                    inferno.EndTimeSeconds = seconds;
                    inferno.ExpireTimeSeconds = seconds;
                    inferno.EndSeconds = seconds;
                }
                currentRound.RecentlyDeletedInfernosByEntityId[entityId] = (inferno, demo.CurrentGameTime.Value);
            }

            CloseTrackedInferno(currentRound, entityId, seconds);
        };

        demo.Source1GameEvents.BulletImpact += e =>
        {
            if (!IsLivePlay() || IsMatchPaused() || demo.GameRules.FreezePeriod)
            {
                return;
            }

            if (currentRound is null || currentRound.Finalized || currentRound.HasEnded)
            {
                return;
            }

            var shooter = e.Player;
            if (shooter is null || shooter.SteamID < MinValidSteamId64)
            {
                return;
            }

            var tick = demo.CurrentDemoTick.Value;
            if (currentRound.PendingImpactsTick >= 0 && tick != currentRound.PendingImpactsTick)
            {
                FlushPendingBulletImpacts(currentRound);
            }
            currentRound.PendingImpactsTick = tick;

            var now = demo.CurrentGameTime.Value;
            var sec = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 2);
            var sid = shooter.SteamID;

            float startX;
            float startY;
            float startZ;
            string weaponName;
            string teamStr;
            bool isShotgun;
            bool isRapidFire;

            if (currentRound.LastShotByPlayer.TryGetValue(sid, out var lastShot)
                && now >= lastShot.GameTime
                && (now - lastShot.GameTime) <= LastShotValiditySeconds)
            {
                startX = lastShot.X;
                startY = lastShot.Y;
                startZ = lastShot.Z;
                weaponName = lastShot.Weapon;
                teamStr = lastShot.Team;
                isShotgun = lastShot.IsShotgun;
                isRapidFire = lastShot.IsRapidFire;
            }
            else
            {
                var pawn = e.PlayerPawn ?? shooter.PlayerPawn;
                if (pawn is null)
                {
                    return;
                }

                var (wName, wCat) = ClassifyWeaponItem(pawn.ActiveWeapon);
                if (wCat is "knife" or "grenade" or "c4" or "taser" || wName == "Zeus")
                {
                    return;
                }

                var origin = pawn.Origin;
                var eyeZ = origin.Z + (pawn.ViewOffset.Z > 10f ? pawn.ViewOffset.Z : 64f);
                var displayWeapon = NormalizeActiveWeapon(pawn.ActiveWeapon);
                startX = MathF.Round(origin.X, 0);
                startY = MathF.Round(origin.Y, 0);
                startZ = MathF.Round(eyeZ, 0);
                weaponName = !string.IsNullOrWhiteSpace(displayWeapon)
                    ? displayWeapon
                    : (string.IsNullOrEmpty(wName) ? "Gun" : wName);
                teamStr = FormatSide(shooter.CSTeamNum);
                isShotgun = weaponName is "XM1014" or "Nova" or "MAG-7" or "Sawed-Off";
                isRapidFire = IsRapidFireWeaponName(weaponName);
            }

            if (!currentRound.PendingTickImpacts.TryGetValue(sid, out var pending))
            {
                pending = new PendingShooterImpacts
                {
                    ShooterId = sid,
                    GameTime = now,
                    TimeSeconds = sec,
                    ShooterSteamId = sid.ToString(),
                    Team = teamStr,
                    Weapon = weaponName,
                    StartX = startX,
                    StartY = startY,
                    StartZ = startZ,
                    IsShotgun = isShotgun,
                    IsRapidFire = isRapidFire,
                };
                currentRound.PendingTickImpacts[sid] = pending;
            }

            pending.Impacts.Add((e.X, e.Y, e.Z));
        };

        demo.Source1GameEvents.WeaponFire += e =>
        {
            if (!IsLivePlay() || IsMatchPaused())
            {
                return;
            }

            var rawWeapon = (e.Weapon ?? string.Empty).Trim();
            if (rawWeapon.StartsWith("weapon_", StringComparison.OrdinalIgnoreCase))
            {
                rawWeapon = rawWeapon["weapon_".Length..];
            }

            var isBulletGun = !NonBulletWeapons.Contains(rawWeapon)
                && !rawWeapon.Contains("knife", StringComparison.OrdinalIgnoreCase)
                && !rawWeapon.Contains("bayonet", StringComparison.OrdinalIgnoreCase);

            // Track any real gun fire in the round to reliably distinguish FACEIT knife rounds from real rounds
            if (currentRound is not null && isBulletGun)
            {
                currentRound.HasNonKnifeWeaponFire = true;

                if (!currentRound.Finalized && !currentRound.HasEnded && !demo.GameRules.FreezePeriod && e.Player is { } fireShooter && fireShooter.SteamID >= MinValidSteamId64)
                {
                    var firePawn = e.PlayerPawn ?? fireShooter.PlayerPawn;
                    if (firePawn is not null)
                    {
                        var origin = firePawn.Origin;
                        var eyeZ = origin.Z + (firePawn.ViewOffset.Z > 10f ? firePawn.ViewOffset.Z : 64f);
                        var isShotgun = ShotgunWeapons.Contains(rawWeapon);
                        var isRapidFire = ExcludedCounterStrafeWeapons.Contains(rawWeapon) && !isShotgun;
                        currentRound.LastShotByPlayer[fireShooter.SteamID] = (
                            demo.CurrentGameTime.Value,
                            MathF.Round(origin.X, 0),
                            MathF.Round(origin.Y, 0),
                            MathF.Round(eyeZ, 0),
                            NormalizeWeaponName(rawWeapon),
                            FormatSide(fireShooter.CSTeamNum),
                            isShotgun,
                            isRapidFire);
                    }
                }
            }

            var player = e.Player;
            if (player is null || player.SteamID != targetSteamId)
            {
                return;
            }

            // Record every non-grenade gun shot timestamp for TTD, LostFirstShotDuel & Tap/Burst vs Spray tracking
            var weaponGroup = isBulletGun ? NormalizeWeaponGroup(rawWeapon) : null;
            var isFirstBulletOfBurst = true;
            if (currentRound is not null && isBulletGun)
            {
                var fireRoundSec = GetSecondsSinceFreezeEnd(currentRound);
                var fireGameTime = demo.CurrentGameTime.Value;
                if (currentRound.LastTargetBulletFireGameTime.HasValue
                    && (fireGameTime - currentRound.LastTargetBulletFireGameTime.Value) < CounterStrafeBurstIntervalSeconds)
                {
                    isFirstBulletOfBurst = false;
                }
                currentRound.LastTargetBulletFireGameTime = fireGameTime;

                currentRound.TargetGunFireTimes.Add((fireGameTime, fireRoundSec));
                if (weaponGroup is not null)
                {
                    currentRound.TargetWeaponShots.Add((fireGameTime, weaponGroup));
                }
            }

            // Clean Counter-Strafe tracking:
            // Strictly exclude FreezeTime, post-round time (RoundEnd), paused state, SMGs, shotguns & LMGs,
            // and evaluate primarily on the first bullet of each burst (>= 0.35s gap)
            if (!isFirstBulletOfBurst
                || demo.GameRules.FreezePeriod
                || currentRound is null
                || currentRound.HasEnded
                || currentRound.Finalized
                || !currentRound.FreezeEndGameTime.HasValue
                || ExcludedCounterStrafeWeapons.Contains(rawWeapon)
                || (!RifleAndSniperWeapons.Contains(rawWeapon) && !PistolWeapons.Contains(rawWeapon)))
            {
                return;
            }

            var pawn = e.PlayerPawn ?? player.PlayerPawn;
            if (pawn is null || !pawn.IsAlive || pawn.Health <= 0)
            {
                return;
            }

            var vel = pawn.Velocity;
            var horizontalSpeed = Math.Sqrt((double)vel.X * vel.X + (double)vel.Y * vel.Y);
            var isScoped = pawn.IsScoped;
            var maxSpeed = GetCounterStrafeMaxSpeed(rawWeapon, isScoped);

            // CS2 mechanics: airborne shots are inaccurate; crouching (crab-walk) preserves firing accuracy
            var isAirborne = pawn.Flags != 0 ? (pawn.Flags & 1u) == 0 : Math.Abs((double)vel.Z) > 25.0;
            var isCrouching = !isAirborne
                && ((pawn.MovementServices is CCSPlayer_MovementServices csMove && (csMove.Ducked || csMove.Ducking))
                    || (pawn.Flags & 2u) != 0
                    || (pawn.ViewOffset.Z > 10f && pawn.ViewOffset.Z < 54f));

            var isCounterStrafed = !isAirborne && (isCrouching || horizontalSpeed <= maxSpeed);
            totalTrackedShots++;
            if (isCounterStrafed)
            {
                counterStrafedShots++;
            }
            else
            {
                runningShots++;
            }

            if (weaponGroup is not null)
            {
                var wAcc = GetOrCreateAdvWeapon(weaponGroup);
                wAcc.TrackedShots++;
                if (isCounterStrafed) wAcc.CounterStrafedShots++;
            }
        };

        demo.Source1GameEvents.GrenadeThrown += e =>
        {
            if (!IsLivePlay() || e.Player is null)
            {
                return;
            }

            var isCoverNade = e.Weapon.Contains("flash", StringComparison.OrdinalIgnoreCase)
                || e.Weapon.Contains("smoke", StringComparison.OrdinalIgnoreCase)
                || e.Weapon.Contains("molotov", StringComparison.OrdinalIgnoreCase)
                || e.Weapon.Contains("incgrenade", StringComparison.OrdinalIgnoreCase);

            if (currentRound is not null && isCoverNade)
            {
                if (e.Player.SteamID == targetSteamId)
                {
                    currentRound.TargetUsedCoverUtility = true;
                }

                var throwerOrigin = e.PlayerPawn?.Origin ?? e.Player.PlayerPawn?.Origin;
                if (throwerOrigin is not null
                    && e.Player.CSTeamNum is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)
                {
                    currentRound.TeamUtilityEvents.Add((
                        GetSecondsSinceFreezeEnd(currentRound),
                        e.Player.CSTeamNum,
                        throwerOrigin.Value.X,
                        throwerOrigin.Value.Y,
                        throwerOrigin.Value.Z));
                }
            }

            if (e.Weapon.Contains("molotov", StringComparison.OrdinalIgnoreCase)
                || e.Weapon.Contains("incgrenade", StringComparison.OrdinalIgnoreCase))
            {
                pendingMolotovThrowers.Add((
                    demo.CurrentGameTime.Value,
                    e.Player.SteamID,
                    e.Player.PlayerName ?? e.Player.SteamID.ToString(),
                    FormatSide(e.Player.CSTeamNum)));
            }

            if (currentRound is not null)
            {
                CaptureLoadoutKeyframes(currentRound, forceAll: false);
            }
        };

        demo.Source1GameEvents.SmokegrenadeDetonate += e =>
        {
            if (!IsLivePlay())
            {
                return;
            }

            currentRound ??= StartNewRound();
            var seconds = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 2);
            var thrower = e.Player;
            var throwerId = thrower?.SteamID ?? 0UL;
            var endSec = Math.Round(seconds + 20.0, 2);

            var grenade = new RoundGrenadeEvent
            {
                Id = $"r{currentRound.RoundNumber}-g{currentRound.Grenades.Count + 1}",
                Type = "Smoke",
                X = MathF.Round(e.X, 1),
                Y = MathF.Round(e.Y, 1),
                DetonateTimeSeconds = seconds,
                EndTimeSeconds = endSec,
                ExpireTimeSeconds = endSec,
                StartSeconds = seconds,
                EndSeconds = endSec,
                ThrowerSteamId = throwerId > 0 ? throwerId.ToString() : string.Empty,
                ThrowerName = thrower?.PlayerName ?? "Unknown",
                ThrowerTeam = thrower is not null ? FormatSide(thrower.CSTeamNum) : "Unknown",
                IsTargetPlayer = throwerId == targetSteamId,
            };

            var tracked = MatchProjectileForDetonation(currentRound, e.Entityid, "Smoke", throwerId, e.X, e.Y, seconds);
            AttachTrajectoryToGrenade(grenade, tracked, seconds, e.X, e.Y, e.Z);

            if (thrower is not null && thrower.CSTeamNum is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)
            {
                currentRound.TeamUtilityEvents.Add((seconds, thrower.CSTeamNum, e.X, e.Y, e.Z));
            }

            currentRound.Grenades.Add(grenade);
            currentRound.SmokesByEntityId[e.Entityid] = grenade;
        };

        demo.Source1GameEvents.SmokegrenadeExpired += e =>
        {
            if (!IsLivePlay() || currentRound is null)
            {
                return;
            }

            if (currentRound.SmokesByEntityId.TryGetValue(e.Entityid, out var smoke))
            {
                var seconds = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 2);
                if (seconds > smoke.DetonateTimeSeconds)
                {
                    smoke.EndTimeSeconds = seconds;
                    smoke.ExpireTimeSeconds = seconds;
                    smoke.EndSeconds = seconds;
                }
            }
        };

        demo.Source1GameEvents.InfernoStartburn += e =>
        {
            if (!IsLivePlay())
            {
                return;
            }

            currentRound ??= StartNewRound();
            var seconds = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 2);
            var now = demo.CurrentGameTime.Value;

            if (e.Entityid > 0)
            {
                currentRound.RecentlyDeletedInfernosByEntityId.Remove(e.Entityid);
                if (currentRound.InfernosByEntityId.Remove(e.Entityid, out var prevInferno))
                {
                    if (seconds >= prevInferno.DetonateTimeSeconds && prevInferno.EndTimeSeconds > seconds)
                    {
                        prevInferno.EndTimeSeconds = seconds;
                        prevInferno.ExpireTimeSeconds = seconds;
                        prevInferno.EndSeconds = seconds;
                    }
                }
                CloseTrackedInferno(currentRound, e.Entityid, seconds);
            }

            ulong throwerId = 0UL;
            var throwerName = "Unknown";
            var throwerTeam = "Unknown";
            CInferno? infernoEntity = null;

            if (e.Entityid > 0)
            {
                infernoEntity = demo.GetEntityByIndex<CInferno>(new CEntityIndex((uint)e.Entityid));
                if (infernoEntity?.OwnerEntity is CCSPlayerPawn ownerPawn && ownerPawn.OriginalController is { } ownerCtrl)
                {
                    throwerId = ownerCtrl.SteamID;
                    throwerName = ownerCtrl.PlayerName ?? throwerId.ToString();
                    throwerTeam = FormatSide(ownerCtrl.CSTeamNum);
                }
                else if (infernoEntity is not null && infernoEntity.CSTeamNum is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)
                {
                    throwerTeam = FormatSide(infernoEntity.CSTeamNum);
                }
            }

            // Resolve TrackedProjectile first to recover thrower when OwnerEntity is null
            var tracked = MatchProjectileForDetonation(currentRound, 0, "Molotov", throwerId, e.X, e.Y, seconds);
            if (throwerId == 0UL && tracked is not null && tracked.ThrowerSteamId >= MinValidSteamId64)
            {
                throwerId = tracked.ThrowerSteamId;
                throwerName = tracked.ThrowerName;
                throwerTeam = tracked.ThrowerTeam;
            }

            pendingMolotovThrowers.RemoveAll(p => (now - p.GameTime) > 7.5f);

            if (throwerId == 0UL && pendingMolotovThrowers.Count > 0)
            {
                var targetThrowGameTime = tracked is not null && currentRound.FreezeEndGameTime.HasValue
                    ? currentRound.FreezeEndGameTime.Value + (float)tracked.ThrowTimeSeconds
                    : now;
                var bestIdx = -1;
                var bestDelta = float.MaxValue;
                for (var pi = 0; pi < pendingMolotovThrowers.Count; pi++)
                {
                    var p = pendingMolotovThrowers[pi];
                    var delta = tracked is not null
                        ? MathF.Abs(p.GameTime - targetThrowGameTime)
                        : (now >= p.GameTime ? now - p.GameTime : (p.GameTime - now) + 10f);
                    if (delta < bestDelta)
                    {
                        bestDelta = delta;
                        bestIdx = pi;
                    }
                }

                if (bestIdx >= 0)
                {
                    var pending = pendingMolotovThrowers[bestIdx];
                    pendingMolotovThrowers.RemoveAt(bestIdx);
                    throwerId = pending.SteamId;
                    throwerName = pending.Name;
                    throwerTeam = pending.Team;
                }
            }
            else if (throwerId != 0UL && pendingMolotovThrowers.Count > 0)
            {
                var removeIdx = -1;
                var bestDelta = float.MaxValue;
                for (var pi = 0; pi < pendingMolotovThrowers.Count; pi++)
                {
                    var p = pendingMolotovThrowers[pi];
                    if (p.SteamId != throwerId) continue;
                    var delta = MathF.Abs(now - p.GameTime);
                    if (delta < bestDelta)
                    {
                        bestDelta = delta;
                        removeIdx = pi;
                    }
                }
                if (removeIdx >= 0)
                {
                    pendingMolotovThrowers.RemoveAt(removeIdx);
                }
            }

            var endSec = Math.Round(seconds + 7.0, 2);
            var grenade = new RoundGrenadeEvent
            {
                Id = $"r{currentRound.RoundNumber}-g{currentRound.Grenades.Count + 1}",
                Type = "Molotov",
                X = MathF.Round(e.X, 1),
                Y = MathF.Round(e.Y, 1),
                DetonateTimeSeconds = seconds,
                EndTimeSeconds = endSec,
                ExpireTimeSeconds = endSec,
                StartSeconds = seconds,
                EndSeconds = endSec,
                ThrowerSteamId = throwerId > 0 ? throwerId.ToString() : string.Empty,
                ThrowerName = throwerName,
                ThrowerTeam = throwerTeam,
                IsTargetPlayer = throwerId == targetSteamId,
            };

            AttachTrajectoryToGrenade(grenade, tracked, seconds, e.X, e.Y, e.Z);

            var mollySide = throwerTeam == "CT"
                ? CSTeamNumber.CounterTerrorist
                : throwerTeam == "T"
                    ? CSTeamNumber.Terrorist
                    : CSTeamNumber.Unassigned;
            if (mollySide is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)
            {
                currentRound.TeamUtilityEvents.Add((seconds, mollySide, e.X, e.Y, e.Z));
            }

            currentRound.Grenades.Add(grenade);
            if (e.Entityid > 0)
            {
                currentRound.InfernosByEntityId[e.Entityid] = grenade;

                var trackedInferno = new TrackedInferno
                {
                    EntityId = e.Entityid,
                    Entity = infernoEntity,
                    Grenade = grenade,
                    LastSampleGameTime = -1000f,
                };
                currentRound.ActiveInfernos[e.Entityid] = trackedInferno;
                if (infernoEntity is not null)
                {
                    SampleSingleInferno(trackedInferno, currentRound, force: true);
                }
            }
        };

        void EndInferno(int entityId, bool extinguishedBySmoke)
        {
            if (!IsLivePlay() || currentRound is null)
            {
                return;
            }

            var seconds = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 2);
            if (currentRound.InfernosByEntityId.Remove(entityId, out var inferno))
            {
                currentRound.RecentlyDeletedInfernosByEntityId.Remove(entityId);
                if (seconds >= inferno.DetonateTimeSeconds)
                {
                    inferno.EndTimeSeconds = seconds;
                    inferno.ExpireTimeSeconds = seconds;
                    inferno.EndSeconds = seconds;
                }
                if (extinguishedBySmoke)
                {
                    inferno.ExtinguishedBySmoke = true;
                }
            }
            else if (extinguishedBySmoke
                && currentRound.RecentlyDeletedInfernosByEntityId.Remove(entityId, out var recent)
                && (demo.CurrentGameTime.Value - recent.ClosedGameTime) <= 0.5f)
            {
                recent.Inferno.ExtinguishedBySmoke = true;
                if (seconds >= recent.Inferno.DetonateTimeSeconds && seconds < recent.Inferno.EndTimeSeconds)
                {
                    recent.Inferno.EndTimeSeconds = seconds;
                    recent.Inferno.ExpireTimeSeconds = seconds;
                    recent.Inferno.EndSeconds = seconds;
                }
            }

            CloseTrackedInferno(currentRound, entityId, seconds);
        }

        demo.Source1GameEvents.InfernoExpire += e => EndInferno(e.Entityid, extinguishedBySmoke: false);
        demo.Source1GameEvents.InfernoExtinguish += e => EndInferno(e.Entityid, extinguishedBySmoke: true);

        demo.Source1GameEvents.FlashbangDetonate += e =>
        {
            if (!IsLivePlay())
            {
                return;
            }

            currentRound ??= StartNewRound();
            var seconds = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 2);
            var thrower = e.Player;
            var throwerId = thrower?.SteamID ?? 0UL;
            var endSec = Math.Round(seconds + 1.5, 2);

            // Track enemy flash detonations so turning away from a flash isn't penalized as a BackstabDeath
            var targetTeam = currentRound.PlayerSide is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist
                ? currentRound.PlayerSide
                : lastKnownSide;
            if (thrower is null || (targetTeam is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist && thrower.CSTeamNum != targetTeam))
            {
                currentRound.RecentEnemyFlashes.Add((demo.CurrentGameTime.Value, e.X, e.Y, e.Z));
            }

            var grenade = new RoundGrenadeEvent
            {
                Id = $"r{currentRound.RoundNumber}-g{currentRound.Grenades.Count + 1}",
                Type = "Flash",
                X = MathF.Round(e.X, 1),
                Y = MathF.Round(e.Y, 1),
                DetonateTimeSeconds = seconds,
                EndTimeSeconds = endSec,
                StartSeconds = seconds,
                EndSeconds = endSec,
                ThrowerSteamId = throwerId > 0 ? throwerId.ToString() : string.Empty,
                ThrowerName = thrower?.PlayerName ?? "Unknown",
                ThrowerTeam = thrower is not null ? FormatSide(thrower.CSTeamNum) : "Unknown",
                IsTargetPlayer = throwerId == targetSteamId,
            };

            var tracked = MatchProjectileForDetonation(currentRound, e.Entityid, "Flash", throwerId, e.X, e.Y, seconds);
            AttachTrajectoryToGrenade(grenade, tracked, seconds, e.X, e.Y, e.Z);

            if (thrower is not null && thrower.CSTeamNum is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)
            {
                currentRound.TeamUtilityEvents.Add((seconds, thrower.CSTeamNum, e.X, e.Y, e.Z));
            }

            currentRound.Grenades.Add(grenade);
            currentRound.FlashesByEntityId[e.Entityid] = grenade;
        };

        demo.Source1GameEvents.PlayerBlind += e =>
        {
            if (!IsLivePlay())
            {
                return;
            }

            var attacker = e.Attacker;
            var victim = e.Player;
            if (victim is null)
            {
                return;
            }

            // Record even micro-blinds (< 0.75s) from enemy flashes on target player so flash-dodges aren't flagged as backstabs
            if (victim.SteamID == targetSteamId
                && currentRound is not null
                && (attacker is null || attacker.CSTeamNum != victim.CSTeamNum)
                && e.BlindDuration >= 0.1f)
            {
                currentRound.LastTargetEnemyBlindGameTime = demo.CurrentGameTime.Value;
            }

            if (e.BlindDuration < MinBlindDurationSeconds)
            {
                return;
            }

            var victimPawn = victim.PlayerPawn;
            var flashMaxAlpha = victimPawn?.FlashMaxAlpha ?? 0f;
            var hasValidFlashAlpha = flashMaxAlpha > 1f;

            var isHalfFlash = e.BlindDuration < HalfFlashDurationThresholdSeconds
                || (hasValidFlashAlpha && flashMaxAlpha < HalfFlashAlphaThreshold);

            float fullBlindDuration;
            float effectiveDuration;
            if (isHalfFlash)
            {
                fullBlindDuration = Math.Max(0f, e.BlindDuration - 1.35f);
                effectiveDuration = Math.Min(e.BlindDuration * 0.6f, 0.9f);
            }
            else
            {
                fullBlindDuration = Math.Max(0.3f, e.BlindDuration - 1.4f);
                effectiveDuration = Math.Max(0.6f, e.BlindDuration - 0.6f);
            }

            var blindUntil = demo.CurrentGameTime.Value + effectiveDuration;
            if (!blindUntilBySteamId.TryGetValue(victim.SteamID, out var existing) || blindUntil > existing)
            {
                blindUntilBySteamId[victim.SteamID] = blindUntil;
            }

            if (currentRound is not null && victim.SteamID >= MinValidSteamId64)
            {
                var blindStartSec = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 2);
                currentRound.BlindEvents.Add(new RoundBlindEvent
                {
                    VictimSteamId = victim.SteamID.ToString(),
                    StartTimeSeconds = blindStartSec,
                    DurationSeconds = Math.Round(e.BlindDuration, 2),
                    FullBlindDurationSeconds = Math.Round(fullBlindDuration, 2),
                    EffectiveDurationSeconds = Math.Round(effectiveDuration, 2),
                    IsHalfFlash = isHalfFlash,
                });
            }

            // Track self-flash and team-flash on target player (strictly live round & exclude micro-blinds)
            var isLiveRoundForBlind = currentRound is null || (!currentRound.HasEnded && !currentRound.Finalized);
            if (isLiveRoundForBlind
                && victim.SteamID == targetSteamId
                && attacker is not null
                && e.BlindDuration >= MinFlashMistakeBlindSeconds)
            {
                var flashSec = currentRound is not null ? Math.Round(GetSecondsSinceFreezeEnd(currentRound), 1) : 0.0;
                if (attacker.SteamID == targetSteamId)
                {
                    selfFlashCount++;
                    if (currentRound is not null)
                    {
                        personalMistakes.Add(new AnalysisIncident
                        {
                            Id = $"self-flash-r{currentRound.RoundNumber}-{personalMistakes.Count + 1}",
                            Category = "SelfFlash",
                            Severity = !isHalfFlash ? "high" : "medium",
                            RoundNumber = currentRound.RoundNumber,
                            TimeSeconds = flashSec,
                            Title = isHalfFlash
                                ? "Напівфлеш від власної флешки"
                                : "Самозасліплення власною флешкою",
                            Description = $"Засліпив себе на {effectiveDuration:F1}с (ефективно; raw {e.BlindDuration:F1}с) власною флешкою.",
                        });
                    }
                }
                else if (attacker.SteamID != targetSteamId
                    && attacker.CSTeamNum == victim.CSTeamNum)
                {
                    teamFlashedCount++;
                    teamFlashedTotalSeconds += effectiveDuration;
                    if (currentRound is not null)
                    {
                        var incident = new AnalysisIncident
                        {
                            Id = $"team-flash-r{currentRound.RoundNumber}-{teamIncidents.Count + 1}",
                            Category = "TeamFlash",
                            Severity = !isHalfFlash && e.BlindDuration >= 2.0f ? "high" : "medium",
                            RoundNumber = currentRound.RoundNumber,
                            TimeSeconds = flashSec,
                            Title = $"Тіммейт засліпив на {effectiveDuration:F1}с",
                            Description = $"{attacker.PlayerName ?? "Тіммейт"} засліпив тебе флешкою на {effectiveDuration:F1}с (raw {e.BlindDuration:F1}с).",
                        };
                        teamIncidents.Add(incident);
                        currentRound.LastTeamFlash = (blindUntil, attacker.PlayerName ?? "Тіммейт", effectiveDuration, incident);
                    }
                }
            }

            if (attacker is null
                || attacker.SteamID == victim.SteamID
                || attacker.CSTeamNum == victim.CSTeamNum
                || e.BlindDuration < MinEffectiveEnemyBlindSeconds)
            {
                return;
            }

            if (attacker.SteamID == targetSteamId)
            {
                enemiesFlashed++;
            }

            if (currentRound is null)
            {
                return;
            }

            if (!currentRound.FlashesByEntityId.TryGetValue(e.Entityid, out var flashEvent))
            {
                var sec = GetSecondsSinceFreezeEnd(currentRound);
                flashEvent = currentRound.Grenades.LastOrDefault(g =>
                    g.Type == "Flash"
                    && g.ThrowerSteamId == attacker.SteamID.ToString()
                    && Math.Abs(sec - g.DetonateTimeSeconds) <= 1.5);
            }

            if (flashEvent is not null)
            {
                flashEvent.FlashedEnemies.Add(new FlashedEnemyInfo
                {
                    SteamId = victim.SteamID.ToString(),
                    Name = victim.PlayerName ?? victim.SteamID.ToString(),
                    Duration = Math.Round(effectiveDuration, 2),
                });
            }
        };

        demo.Source1GameEvents.HegrenadeDetonate += e =>
        {
            if (!IsLivePlay())
            {
                return;
            }

            currentRound ??= StartNewRound();
            var seconds = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 2);
            var thrower = e.Player;
            var throwerId = thrower?.SteamID ?? 0UL;
            var endSec = Math.Round(seconds + 1.0, 2);

            var grenade = new RoundGrenadeEvent
            {
                Id = $"r{currentRound.RoundNumber}-g{currentRound.Grenades.Count + 1}",
                Type = "HE",
                X = MathF.Round(e.X, 1),
                Y = MathF.Round(e.Y, 1),
                DetonateTimeSeconds = seconds,
                EndTimeSeconds = endSec,
                StartSeconds = seconds,
                EndSeconds = endSec,
                ThrowerSteamId = throwerId > 0 ? throwerId.ToString() : string.Empty,
                ThrowerName = thrower?.PlayerName ?? "Unknown",
                ThrowerTeam = thrower is not null ? FormatSide(thrower.CSTeamNum) : "Unknown",
                IsTargetPlayer = throwerId == targetSteamId,
            };

            var tracked = MatchProjectileForDetonation(currentRound, e.Entityid, "HE", throwerId, e.X, e.Y, seconds);
            AttachTrajectoryToGrenade(grenade, tracked, seconds, e.X, e.Y, e.Z);

            currentRound.Grenades.Add(grenade);
            currentRound.LastHeByThrower[throwerId] = grenade;
        };

        demo.Source1GameEvents.PlayerHurt += e =>
        {
            UpdatePlayerIdentity(e.Attacker);
            UpdatePlayerIdentity(e.Player);

            if (!IsLivePlay())
            {
                return;
            }

            var attacker = e.Attacker;
            var victim = e.Player;
            if (attacker is null || victim is null)
            {
                return;
            }

            var dmg = Math.Clamp(e.DmgHealth, 0, 100);
            if (dmg <= 0)
            {
                return;
            }

            // Friendly fire received by target player (ignore post-round fun/save damage)
            if (attacker.SteamID != victim.SteamID && attacker.CSTeamNum == victim.CSTeamNum)
            {
                var isPostRoundHurt = currentRound is not null && (currentRound.HasEnded || currentRound.Finalized);
                if (!isPostRoundHurt && victim.SteamID == targetSteamId)
                {
                    teamDamageReceived += dmg;
                    if (dmg >= 25 && currentRound is not null)
                    {
                        teamIncidents.Add(new AnalysisIncident
                        {
                            Id = $"team-dmg-r{currentRound.RoundNumber}-{teamIncidents.Count + 1}",
                            Category = "TeamDamage",
                            Severity = dmg >= 50 ? "high" : "medium",
                            RoundNumber = currentRound.RoundNumber,
                            TimeSeconds = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 1),
                            Title = $"Френдлі-фаєр від тіммейта (-{dmg} HP)",
                            Description = $"{attacker.PlayerName ?? "Тіммейт"} завдав тобі {dmg} урону з {NormalizeWeaponName(e.Weapon)}.",
                        });
                    }
                }
                return;
            }

            if (attacker.SteamID == victim.SteamID)
            {
                return;
            }

            currentRound ??= StartNewRound();

            // Accumulate enemy damage for all-10-player scoreboard
            var hurtAttackerSb = TrackScoreboardPlayer(attacker);
            if (hurtAttackerSb is not null)
            {
                hurtAttackerSb.TotalDamage += dmg;
                if (attacker.CSTeamNum is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)
                {
                    currentRound.RoundPlayerSides.TryAdd(attacker.SteamID, attacker.CSTeamNum);
                }
            }
            if (victim.SteamID >= MinValidSteamId64 && victim.CSTeamNum is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)
            {
                TrackScoreboardPlayer(victim);
                currentRound.RoundPlayerSides.TryAdd(victim.SteamID, victim.CSTeamNum);
            }

            var isHe = e.Weapon.Equals("hegrenade", StringComparison.OrdinalIgnoreCase);
            var isMolotov = e.Weapon.Equals("inferno", StringComparison.OrdinalIgnoreCase)
                || e.Weapon.Equals("molotov", StringComparison.OrdinalIgnoreCase)
                || e.Weapon.Equals("incgrenade", StringComparison.OrdinalIgnoreCase);

            if (isHe && currentRound.LastHeByThrower.TryGetValue(attacker.SteamID, out var heEvent))
            {
                var sec = GetSecondsSinceFreezeEnd(currentRound);
                if (Math.Abs(sec - heEvent.DetonateTimeSeconds) <= 1.5)
                {
                    heEvent.Damage += dmg;
                }
            }
            else if (isMolotov)
            {
                var sec = GetSecondsSinceFreezeEnd(currentRound);
                var attackerIdStr = attacker.SteamID.ToString();
                var molotovEvent = currentRound.Grenades.LastOrDefault(g =>
                    g.Type == "Molotov"
                    && g.ThrowerSteamId == attackerIdStr
                    && sec >= g.DetonateTimeSeconds - 0.5
                    && sec <= g.EndTimeSeconds + 1.0)
                    ?? currentRound.Grenades.LastOrDefault(g =>
                        g.Type == "Molotov"
                        && string.IsNullOrEmpty(g.ThrowerSteamId)
                        && sec >= g.DetonateTimeSeconds - 0.5
                        && sec <= g.EndTimeSeconds + 1.0);

                if (molotovEvent is not null)
                {
                    if (string.IsNullOrEmpty(molotovEvent.ThrowerSteamId))
                    {
                        molotovEvent.ThrowerSteamId = attackerIdStr;
                        molotovEvent.ThrowerName = attacker.PlayerName ?? attackerIdStr;
                        molotovEvent.ThrowerTeam = FormatSide(attacker.CSTeamNum);
                        molotovEvent.IsTargetPlayer = attacker.SteamID == targetSteamId;
                    }
                    molotovEvent.Damage += dmg;
                }
            }

            var isBulletWeapon = !NonBulletWeapons.Contains(e.Weapon ?? string.Empty)
                && !(e.Weapon ?? string.Empty).Contains("knife", StringComparison.OrdinalIgnoreCase);

            if (attacker.SteamID == targetSteamId)
            {
                totalDamage += dmg;
                currentRound.Damage += dmg;
                if (isHe || isMolotov)
                {
                    utilityDamage += dmg;
                }
                else if (isBulletWeapon)
                {
                    var nowGt = demo.CurrentGameTime.Value;
                    var sec = GetSecondsSinceFreezeEnd(currentRound);
                    currentRound.TargetBulletDamageDealt.Add((sec, victim.SteamID, dmg));
                    GetOrCreateAdvWeapon(NormalizeWeaponGroup(e.Weapon ?? string.Empty)).Damage += dmg;

                    // Engagement TTD & Pre-Aim Crosshair Placement on first bullet hit of engagement
                    if (!currentRound.LastEngagementByEnemy.TryGetValue(victim.SteamID, out var engagedUntil)
                        || nowGt > engagedUntil)
                    {
                        float? earliestStart = null;
                        foreach (var (gt, _) in currentRound.TargetGunFireTimes)
                        {
                            if (nowGt - gt <= EngagementTtdWindowSeconds && nowGt >= gt)
                            {
                                earliestStart = earliestStart.HasValue ? MathF.Min(earliestStart.Value, gt) : gt;
                            }
                        }
                        foreach (var (gt, _, aId) in currentRound.TargetBulletDamageTaken)
                        {
                            if (aId == victim.SteamID && nowGt - gt <= EngagementTtdWindowSeconds && nowGt >= gt)
                            {
                                earliestStart = earliestStart.HasValue ? MathF.Min(earliestStart.Value, gt) : gt;
                            }
                        }

                        if (earliestStart.HasValue)
                        {
                            var ttdMs = Math.Clamp((nowGt - earliestStart.Value) * 1000.0, 0.0, 1500.0);
                            engagementTtdSamplesMs.Add(ttdMs);
                        }

                        // Pre-Aim angle: compare target's look vector ~200ms before hit to enemy head position at that same timestamp
                        var victimPawn = e.PlayerPawn ?? victim.PlayerPawn;
                        if (targetLookHistory.Count > 0)
                        {
                            var desiredTime = nowGt - 0.20f;
                            (float GameTime, float EyeX, float EyeY, float EyeZ, float Yaw, float Pitch, Dictionary<ulong, (float X, float Y, float HeadZ)> EnemyHeads)? bestSample = null;
                            var bestDelta = float.MaxValue;
                            foreach (var sample in targetLookHistory)
                            {
                                var age = nowGt - sample.GameTime;
                                if (age < 0.08f || age > 0.36f) continue;
                                var delta = MathF.Abs(sample.GameTime - desiredTime);
                                if (delta < bestDelta)
                                {
                                    bestDelta = delta;
                                    bestSample = sample;
                                }
                            }

                            if (bestSample is { } s)
                            {
                                float targetX;
                                float targetY;
                                float targetHeadZ;
                                var hasEnemyPos = false;
                                if (s.EnemyHeads.TryGetValue(victim.SteamID, out var bufferedHead))
                                {
                                    targetX = bufferedHead.X;
                                    targetY = bufferedHead.Y;
                                    targetHeadZ = bufferedHead.HeadZ;
                                    hasEnemyPos = true;
                                }
                                else if (victimPawn is not null)
                                {
                                    var vo = victimPawn.Origin;
                                    var victimHeadOffset = victimPawn.ViewOffset.Z > 10f ? victimPawn.ViewOffset.Z : 62f;
                                    targetX = vo.X;
                                    targetY = vo.Y;
                                    targetHeadZ = vo.Z + victimHeadOffset;
                                    hasEnemyPos = true;
                                }
                                else
                                {
                                    targetX = 0f;
                                    targetY = 0f;
                                    targetHeadZ = 0f;
                                }

                                if (hasEnemyPos)
                                {
                                    var dx = targetX - s.EyeX;
                                    var dy = targetY - s.EyeY;
                                    var dz = targetHeadZ - s.EyeZ;
                                    var horizDist = Math.Sqrt((double)dx * dx + (double)dy * dy);
                                    var dist3D = Math.Sqrt((double)dx * dx + (double)dy * dy + (double)dz * dz);
                                    if (horizDist > 80.0 && dist3D > 80.0)
                                    {
                                        var yawRad = s.Yaw * Math.PI / 180.0;
                                        var pitchRad = s.Pitch * Math.PI / 180.0;
                                        var lookX = Math.Cos(pitchRad) * Math.Cos(yawRad);
                                        var lookY = Math.Cos(pitchRad) * Math.Sin(yawRad);
                                        var lookZ = -Math.Sin(pitchRad);

                                        var dot = (lookX * dx + lookY * dy + lookZ * dz) / dist3D;
                                        var angleDeg = Math.Acos(Math.Clamp(dot, -1.0, 1.0)) * 180.0 / Math.PI;
                                        if (angleDeg < 90.0)
                                        {
                                            preAimAngleSamples.Add(angleDeg);

                                            var targetYawDeg = Math.Atan2(dy, dx) * 180.0 / Math.PI;
                                            var yawDelta = Math.Abs((((targetYawDeg - s.Yaw) % 360.0) + 540.0) % 360.0 - 180.0);
                                            preAimYawSamples.Add(yawDelta);

                                            var targetPitchDeg = Math.Atan2(-dz, horizDist) * 180.0 / Math.PI;
                                            var pitchDelta = Math.Abs(targetPitchDeg - s.Pitch);
                                            preAimPitchSamples.Add(pitchDelta);
                                        }
                                    }
                                }
                            }
                        }

                        currentRound.LastEngagementByEnemy[victim.SteamID] = nowGt + 2.0f;
                    }
                }
            }
            else if (victim.SteamID == targetSteamId && (isHe || isMolotov))
            {
                currentRound.LastTargetUtilityDamageTakenGameTime = demo.CurrentGameTime.Value;
            }
            else if (victim.SteamID == targetSteamId && isBulletWeapon)
            {
                var nowGt = demo.CurrentGameTime.Value;
                var sec = GetSecondsSinceFreezeEnd(currentRound);
                currentRound.TargetBulletDamageTaken.Add((nowGt, sec, attacker.SteamID));
            }
        };

        demo.Source1GameEvents.PlayerDeath += e =>
        {
            UpdatePlayerIdentity(e.Attacker);
            UpdatePlayerIdentity(e.Player);
            UpdatePlayerIdentity(e.Assister);

            if (!IsLivePlay())
            {
                return;
            }

            currentRound ??= StartNewRound();

            var attacker = e.Attacker;
            var victim = e.Player;
            var assister = e.Assister;

            var isEnemyKill = attacker is not null
                && victim is not null
                && attacker.SteamID != victim.SteamID
                && attacker.CSTeamNum != victim.CSTeamNum;

            var isOpeningKillEvent = false;
            if (isEnemyKill && !currentRound.FirstKillOccurred)
            {
                currentRound.FirstKillOccurred = true;
                isOpeningKillEvent = true;
            }

            var seconds = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 2);
            var rawWeapon = string.IsNullOrWhiteSpace(e.Weapon) ? "unknown" : e.Weapon;
            var displayWeapon = NormalizeWeaponName(rawWeapon);

            if (isEnemyKill)
            {
                if (rawWeapon.Contains("knife", StringComparison.OrdinalIgnoreCase)
                    || rawWeapon.Contains("bayonet", StringComparison.OrdinalIgnoreCase))
                {
                    currentRound.KnifeKillsCount++;
                }
                else
                {
                    currentRound.HasNonKnifeKill = true;
                }
            }

            var attackerOrigin = e.AttackerPawn?.Origin ?? attacker?.PlayerPawn?.Origin;
            var victimOrigin = e.PlayerPawn?.Origin ?? victim?.PlayerPawn?.Origin;
            var currentSideLabel = FormatSide(
                currentRound.PlayerSide is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist
                    ? currentRound.PlayerSide
                    : lastKnownSide);

            var isTradeKill = false;
            if (isEnemyKill)
            {
                isTradeKill = currentRound.RecentDeaths.Any(d =>
                    (seconds - d.TimeSeconds) <= TradeWindowSeconds
                    && d.AttackerSteamId == victim!.SteamID
                    && d.VictimTeam == attacker!.CSTeamNum);

                currentRound.RecentDeaths.Add((seconds, victim!.SteamID, victim.CSTeamNum, attacker!.SteamID));
            }

            var isPostRound = currentRound.HasEnded || currentRound.Finalized;

            // Accumulate all-10-player scoreboard K/D/A & per-round KAST
            if (isEnemyKill)
            {
                var attSb = TrackScoreboardPlayer(attacker);
                if (attSb is not null)
                {
                    attSb.Kills++;
                    if (e.Headshot) attSb.Headshots++;
                    currentRound.RoundKillsBy.Add(attacker!.SteamID);
                    if (attacker.CSTeamNum is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)
                    {
                        currentRound.RoundPlayerSides.TryAdd(attacker.SteamID, attacker.CSTeamNum);
                    }
                }

                var vicSb = TrackScoreboardPlayer(victim);
                if (vicSb is not null)
                {
                    vicSb.Deaths++;
                    currentRound.RoundDied.Add(victim!.SteamID);
                    currentRound.RoundDeathsForKast[victim.SteamID] = (seconds, attacker!.SteamID, victim.CSTeamNum);
                    if (victim.CSTeamNum is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)
                    {
                        currentRound.RoundPlayerSides.TryAdd(victim.SteamID, victim.CSTeamNum);
                    }
                }

                // Resolve KAST trades for all 10 players (teammate kills the enemy who killed them within 5.0s)
                foreach (var (deadId, deathInfo) in currentRound.RoundDeathsForKast)
                {
                    if (deathInfo.KillerSteamId == victim!.SteamID
                        && deathInfo.VictimTeam == attacker!.CSTeamNum
                        && (seconds - deathInfo.DeathSeconds) <= 5.0)
                    {
                        currentRound.RoundTraded.Add(deadId);
                    }
                }
            }
            else if (victim is not null && victim.SteamID >= MinValidSteamId64)
            {
                var vicSb = TrackScoreboardPlayer(victim);
                if (vicSb is not null)
                {
                    vicSb.Deaths++;
                    currentRound.RoundDied.Add(victim.SteamID);
                    if (victim.CSTeamNum is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)
                    {
                        currentRound.RoundPlayerSides.TryAdd(victim.SteamID, victim.CSTeamNum);
                    }
                }
            }

            if (assister is not null
                && victim is not null
                && assister.SteamID != victim.SteamID
                && assister.CSTeamNum != victim.CSTeamNum
                && assister.SteamID >= MinValidSteamId64)
            {
                var asstSb = TrackScoreboardPlayer(assister);
                if (asstSb is not null)
                {
                    asstSb.Assists++;
                    currentRound.RoundAssistsBy.Add(assister.SteamID);
                    if (assister.CSTeamNum is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)
                    {
                        currentRound.RoundPlayerSides.TryAdd(assister.SteamID, assister.CSTeamNum);
                    }
                }
            }

            if (victim is not null)
            {
                // Resolve pending trade check if a teammate killed target's killer within 4.5s
                if (currentRound.PendingUntradedDeath is { } pending
                    && attacker is not null
                    && victim.SteamID == pending.KillerSteamId
                    && attacker.CSTeamNum == currentRound.PlayerSide
                    && (seconds - pending.DeathSeconds) <= UntradedTeammateWindowSeconds)
                {
                    currentRound.PendingUntradedDeath = null;
                }

                // Resolve pending solo dry early death if traded by a teammate within 4.5s
                if (currentRound.PendingDryEarlyDeath is { } pendingDry
                    && attacker is not null
                    && victim.SteamID == pendingDry.KillerSteamId
                    && attacker.CSTeamNum == currentRound.PlayerSide
                    && (seconds - pendingDry.DeathSeconds) <= DryEarlyTradeWindowSeconds)
                {
                    currentRound.PendingDryEarlyDeath = null;
                }

                // KAST 'T' (Traded within 5.0s after target player's death)
                if (currentRound.TargetDeathForKast is { } kastDeath
                    && attacker is not null
                    && victim.SteamID == kastDeath.KillerSteamId
                    && attacker.CSTeamNum == currentRound.PlayerSide
                    && (seconds - kastDeath.DeathSeconds) <= 5.0)
                {
                    currentRound.TargetWasTraded = true;
                }

                // Track your own Teammate Trade Opportunities: teammate died within < 800u of alive target player
                if (isEnemyKill
                    && victim.SteamID != targetSteamId
                    && victim.CSTeamNum == currentRound.PlayerSide
                    && victimOrigin is not null)
                {
                    var targetPawnNow = FindTargetController()?.PlayerPawn;
                    if (targetPawnNow is { IsAlive: true, Health: > 0 })
                    {
                        var tp = targetPawnNow.Origin;
                        var dx = tp.X - victimOrigin.Value.X;
                        var dy = tp.Y - victimOrigin.Value.Y;
                        var dz = MathF.Abs(tp.Z - victimOrigin.Value.Z);
                        var dist = Math.Sqrt((double)dx * dx + (double)dy * dy);
                        if (dist < 800.0 && dz <= MaxSameFloorDeltaZ)
                        {
                            teammateTradeAttempts++;
                            currentRound.PendingMyTradeOpportunities.Add(new PendingTradeOpportunity
                            {
                                KillerSteamId = attacker!.SteamID,
                                DeathSeconds = seconds,
                                Traded = false,
                            });
                        }
                    }
                }

                // Evaluate alive player counts right after this death for clutches & man-advantage tracking
                var targetTeam = currentRound.PlayerSide is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist
                    ? currentRound.PlayerSide
                    : lastKnownSide;
                if (targetTeam is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)
                {
                    var aliveTeam = 0;
                    var aliveEnemy = 0;
                    var targetAlive = false;
                    foreach (var p in demo.Players)
                    {
                        if (p.SteamID == victim.SteamID || p.SteamID < MinValidSteamId64)
                        {
                            continue;
                        }
                        var pawn = p.PlayerPawn;
                        if (pawn is null || !pawn.IsAlive || pawn.Health <= 0)
                        {
                            continue;
                        }

                        if (p.CSTeamNum == targetTeam)
                        {
                            aliveTeam++;
                            if (p.SteamID == targetSteamId) targetAlive = true;
                        }
                        else if (p.CSTeamNum is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist)
                        {
                            aliveEnemy++;
                        }
                    }

                    if (targetAlive && aliveTeam == 1 && aliveEnemy >= 1 && currentRound.ClutchEnemiesRemaining == 0)
                    {
                        currentRound.ClutchEnemiesRemaining = aliveEnemy;
                        currentRound.ClutchStartSeconds = seconds;
                    }

                    var diff = aliveTeam - aliveEnemy;
                    if (diff >= 2 && aliveTeam >= 3)
                    {
                        if (diff > currentRound.BestAdvantageDiff)
                        {
                            currentRound.BestAdvantageDiff = diff;
                            currentRound.BestAdvantageLabel = $"{aliveTeam}v{aliveEnemy}";
                            currentRound.BestAdvantageSeconds = seconds;
                        }
                    }
                    else if (isOpeningKillEvent
                        && attacker?.SteamID == targetSteamId
                        && aliveTeam == 5
                        && aliveEnemy == 4
                        && currentRound.BestAdvantageDiff < 1)
                    {
                        currentRound.BestAdvantageDiff = 1;
                        currentRound.BestAdvantageLabel = "5v4 після Open Kill";
                        currentRound.BestAdvantageSeconds = seconds;
                    }
                }

                currentRound.ReplayKills.Add(new RoundReplayKill
                {
                    TimeSeconds = seconds,
                    AttackerSteamId = attacker?.SteamID.ToString() ?? string.Empty,
                    AttackerName = attacker?.PlayerName ?? "World",
                    AttackerTeam = attacker is not null ? FormatSide(attacker.CSTeamNum) : "Unknown",
                    AttackerX = attackerOrigin is not null ? MathF.Round(attackerOrigin.Value.X, 1) : null,
                    AttackerY = attackerOrigin is not null ? MathF.Round(attackerOrigin.Value.Y, 1) : null,
                    AttackerZ = attackerOrigin is not null ? MathF.Round(attackerOrigin.Value.Z, 0) : null,
                    VictimSteamId = victim.SteamID.ToString(),
                    VictimName = victim.PlayerName ?? victim.SteamID.ToString(),
                    VictimTeam = FormatSide(victim.CSTeamNum),
                    VictimX = victimOrigin is not null ? MathF.Round(victimOrigin.Value.X, 1) : null,
                    VictimY = victimOrigin is not null ? MathF.Round(victimOrigin.Value.Y, 1) : null,
                    VictimZ = victimOrigin is not null ? MathF.Round(victimOrigin.Value.Z, 0) : null,
                    Weapon = displayWeapon,
                    IsHeadshot = e.Headshot,
                    IsTrade = isTradeKill,
                    IsFlashAssisted = e.Assistedflash,
                });

                CaptureLoadoutKeyframes(currentRound, forceAll: false, forceDeadSteamId: victim.SteamID);
            }

            if (isEnemyKill && attacker!.SteamID == targetSteamId)
            {
                totalKills++;
                currentRound.Kills++;

                // Track alive count at moment of target's kill for Greedy Overpeek context
                var aliveTeamNow = 0;
                var aliveEnemyNow = 0;
                foreach (var p in demo.Players)
                {
                    if (p.SteamID == victim!.SteamID || p.SteamID < MinValidSteamId64) continue;
                    var pp = p.PlayerPawn;
                    if (pp is null || !pp.IsAlive || pp.Health <= 0) continue;
                    if (p.CSTeamNum == attacker.CSTeamNum) aliveTeamNow++;
                    else if (p.CSTeamNum is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist) aliveEnemyNow++;
                }
                currentRound.LastTargetKill = (
                    seconds,
                    demo.CurrentGameTime.Value,
                    victim!.PlayerName ?? "ворога",
                    aliveTeamNow,
                    aliveEnemyNow,
                    attackerOrigin?.X,
                    attackerOrigin?.Y);

                if (e.Headshot)
                {
                    totalHeadshots++;
                    currentRound.Headshots++;
                }

                if (isTradeKill)
                {
                    tradeKills++;
                }

                // Resolve our own Teammate Trade Opportunity if we killed the killer within 4.5s
                if (victim is not null)
                {
                    foreach (var opp in currentRound.PendingMyTradeOpportunities)
                    {
                        if (!opp.Traded && opp.KillerSteamId == victim.SteamID && (seconds - opp.DeathSeconds) <= 4.5)
                        {
                            opp.Traded = true;
                            teammateTradesSuccess++;
                            break;
                        }
                    }
                }

                if (currentRound.BombState.PlantTimeSeconds.HasValue && seconds >= currentRound.BombState.PlantTimeSeconds.Value)
                {
                    currentRound.TargetPostPlantKills++;
                }

                var isBulletKill = !NonBulletWeapons.Contains(rawWeapon)
                    && !rawWeapon.Contains("knife", StringComparison.OrdinalIgnoreCase);

                if (isBulletKill)
                {
                    var killGroup = NormalizeWeaponGroup(rawWeapon);
                    var advWep = GetOrCreateAdvWeapon(killGroup);
                    advWep.Kills++;
                    if (e.Headshot) advWep.Headshots++;

                    // Tap/Burst (1-3 bullets) vs Spray (4+ bullets) in contiguous firing sequence before kill
                    var nowGt = demo.CurrentGameTime.Value;
                    var burstShots = 0;
                    var prevShotTime = nowGt;
                    for (var si = currentRound.TargetWeaponShots.Count - 1; si >= 0; si--)
                    {
                        var (sTime, sGroup) = currentRound.TargetWeaponShots[si];
                        if (!string.Equals(sGroup, killGroup, StringComparison.OrdinalIgnoreCase)) continue;
                        if (nowGt - sTime > 1.5f) break;
                        if (burstShots > 0 && prevShotTime - sTime > 0.45f) break;
                        burstShots++;
                        prevShotTime = sTime;
                    }
                    if (burstShots <= 3) advWep.TapBurstKills++;
                    else advWep.SprayKills++;

                    if (attackerOrigin is not null && victimOrigin is not null)
                    {
                        var ddx = attackerOrigin.Value.X - victimOrigin.Value.X;
                        var ddy = attackerOrigin.Value.Y - victimOrigin.Value.Y;
                        var ddz = attackerOrigin.Value.Z - victimOrigin.Value.Z;
                        var duelDist = Math.Sqrt((double)ddx * ddx + (double)ddy * ddy + (double)ddz * ddz);
                        var bucket = duelDist < 500.0 ? closeDuel : duelDist <= 1200.0 ? midDuel : longDuel;
                        bucket.Kills++;
                        if (e.Headshot) bucket.Headshots++;
                    }
                }

                if (isOpeningKillEvent)
                {
                    openKills++;
                    currentRound.IsOpenKill = true;
                }

                if (!currentRound.WeaponsUsed.Contains(displayWeapon))
                {
                    currentRound.WeaponsUsed.Add(displayWeapon);
                }

                if (!weaponAccumulator.TryGetValue(displayWeapon, out var wStat))
                {
                    wStat = new WeaponAccumulator(displayWeapon, rawWeapon);
                    weaponAccumulator[displayWeapon] = wStat;
                }
                wStat.Kills++;
                if (e.Headshot)
                {
                    wStat.Headshots++;
                }

                currentRound.FirstKillSeconds ??= seconds;
                if (!currentRound.FirstActionSeconds.HasValue)
                {
                    currentRound.FirstActionSeconds = seconds;
                    currentRound.FirstActionType = "Kill";
                }

                currentRound.Events.Add(new RoundEventItem
                {
                    Type = "Kill",
                    Seconds = seconds,
                    Weapon = displayWeapon,
                    Headshot = e.Headshot,
                    IsOpening = isOpeningKillEvent,
                    Opponent = victim?.PlayerName,
                });

                if (attackerOrigin is not null || victimOrigin is not null)
                {
                    radarEvents.Add(new RadarEvent
                    {
                        AttackerX = attackerOrigin is not null ? MathF.Round(attackerOrigin.Value.X, 1) : null,
                        AttackerY = attackerOrigin is not null ? MathF.Round(attackerOrigin.Value.Y, 1) : null,
                        AttackerZ = attackerOrigin is not null ? MathF.Round(attackerOrigin.Value.Z, 0) : null,
                        VictimX = victimOrigin is not null ? MathF.Round(victimOrigin.Value.X, 1) : null,
                        VictimY = victimOrigin is not null ? MathF.Round(victimOrigin.Value.Y, 1) : null,
                        VictimZ = victimOrigin is not null ? MathF.Round(victimOrigin.Value.Z, 0) : null,
                        IsPlayerKill = true,
                        IsEarlyDeath = false,
                        IsHeadshot = e.Headshot,
                        IsOpening = isOpeningKillEvent,
                        Weapon = displayWeapon,
                        RoundNumber = currentRound.RoundNumber,
                        RoundTimeSeconds = seconds,
                        Opponent = victim?.PlayerName,
                        PlayerSide = currentSideLabel,
                    });
                }
            }

            if (assister is not null
                && victim is not null
                && assister.SteamID == targetSteamId
                && victim.SteamID != targetSteamId
                && assister.CSTeamNum != victim.CSTeamNum)
            {
                totalAssists++;
                currentRound.Assists++;
                if (e.Assistedflash)
                {
                    flashAssists++;
                }
            }

            if (victim is not null && victim.SteamID == targetSteamId)
            {
                totalDeaths++;
                currentRound.Died = true;
                currentRound.DeathSeconds = seconds;
                var isEarlyDeath = !isPostRound && seconds < EarlyDeathThresholdSeconds;
                currentRound.IsEarlyDeath = isEarlyDeath;

                if (isOpeningKillEvent)
                {
                    openDeaths++;
                    currentRound.IsOpenDeath = true;
                }

                if (!currentRound.FirstActionSeconds.HasValue)
                {
                    currentRound.FirstActionSeconds = seconds;
                    currentRound.FirstActionType = "Death";
                }

                var killerName = attacker?.SteamID == targetSteamId ? "Self" : attacker?.PlayerName;

                if (isEnemyKill && attacker is not null)
                {
                    currentRound.TargetDeathForKast = (seconds, attacker.SteamID);
                }

                // Personal mistakes on death (grenade in hand, reloading, unused utility, dry early death)
                var victimPawn = e.PlayerPawn ?? victim.PlayerPawn;
                if (victimPawn is not null)
                {
                    // Advanced weapon deaths & duel distance deaths
                    var heldWepLabel = FindCarriedPrimaryRifleOrSniper(victimPawn)
                        ?? (victimPawn.ActiveWeapon is not null ? NormalizeActiveWeapon(victimPawn.ActiveWeapon) : null);
                    if (!string.IsNullOrWhiteSpace(heldWepLabel) && heldWepLabel != "Knife")
                    {
                        GetOrCreateAdvWeapon(NormalizeWeaponGroup(heldWepLabel)).Deaths++;
                    }

                    var isBulletDeath = isEnemyKill
                        && !NonBulletWeapons.Contains(rawWeapon)
                        && !rawWeapon.Contains("knife", StringComparison.OrdinalIgnoreCase);

                    if (isBulletDeath && attackerOrigin is not null && victimOrigin is not null)
                    {
                        var ddx = attackerOrigin.Value.X - victimOrigin.Value.X;
                        var ddy = attackerOrigin.Value.Y - victimOrigin.Value.Y;
                        var ddz = attackerOrigin.Value.Z - victimOrigin.Value.Z;
                        var duelDist = Math.Sqrt((double)ddx * ddx + (double)ddy * ddy + (double)ddz * ddz);
                        var bucket = duelDist < 500.0 ? closeDuel : duelDist <= 1200.0 ? midDuel : longDuel;
                        bucket.Deaths++;
                    }

                    // Post-Plant & Doomed Retake evaluation (only after C4 planted and before RoundEnd)
                    if (!isPostRound
                        && currentRound.BombState.PlantTimeSeconds is { } plantSec
                        && seconds >= plantSec
                        && currentRound.BombState.DefusedTimeSeconds is null
                        && currentRound.BombState.ExplodeTimeSeconds is null)
                    {
                        var aliveCtPre = 0;
                        var aliveTPre = 0;
                        foreach (var p in demo.Players)
                        {
                            if (p.SteamID < MinValidSteamId64) continue;
                            var pp = p.PlayerPawn;
                            var isAliveHere = p.SteamID == victim.SteamID || (pp is not null && pp.IsAlive && pp.Health > 0);
                            if (!isAliveHere) continue;
                            if (p.CSTeamNum == CSTeamNumber.CounterTerrorist) aliveCtPre++;
                            else if (p.CSTeamNum == CSTeamNumber.Terrorist) aliveTPre++;
                        }

                        var bombRemaining = Math.Max(0.0, 40.0 - (seconds - plantSec));
                        var vVel = victimPawn.Velocity;
                        var vSpeed = Math.Sqrt((double)vVel.X * vVel.X + (double)vVel.Y * vVel.Y);
                        var nowGtPostPlant = demo.CurrentGameTime.Value;
                        var forcedOutByUtility = currentRound.LastTargetUtilityDamageTakenGameTime.HasValue
                            && (nowGtPostPlant - currentRound.LastTargetUtilityDamageTakenGameTime.Value) <= PostPlantUtilDamageGraceSeconds;
                        var ctActivelyDefusing = currentRound.ActiveDefuseAttempt is not null;

                        // T Side: Unnecessary aggressive death in post-plant (moving when man-advantage OR <15s on C4)
                        // Fair exclusions: forced to move by Molotov/HE damage (last 2.5s) or stopping an active CT defuse
                        if (victim.CSTeamNum == CSTeamNumber.Terrorist
                            && vSpeed >= 90.0
                            && !forcedOutByUtility
                            && !ctActivelyDefusing
                            && (aliveTPre > aliveCtPre || bombRemaining < 15.0))
                        {
                            unnecessaryPostPlantDeaths++;
                        }

                        // CT Side: Failed Doomed Retake (1v4 or 1v5 with expensive gun & 0 post-plant kills)
                        // Excluded on half-end rounds (R12/R24/OT half-end) and opponent match points where saving has zero value
                        var isHalfEndOrMp = IsHalfEndOrMatchPointRound(currentRound.RoundNumber, GetOpponentWinsSoFar());
                        if (!isHalfEndOrMp
                            && victim.CSTeamNum == CSTeamNumber.CounterTerrorist
                            && aliveCtPre == 1
                            && aliveTPre >= 4
                            && currentRound.TargetPostPlantKills == 0)
                        {
                            var expensiveGun = FindCarriedPrimaryRifleOrSniper(victimPawn);
                            if (!string.IsNullOrWhiteSpace(expensiveGun))
                            {
                                failedDoomedRetakeCount++;
                                economyMistakes.Add(new EconomyMistakeItem
                                {
                                    Id = $"econ-retake-r{currentRound.RoundNumber}",
                                    Type = "FailedDoomedRetake",
                                    RoundNumber = currentRound.RoundNumber,
                                    TimeSeconds = seconds,
                                    Title = $"Злитий девайс ({expensiveGun}) у безнадійному 1v{aliveTPre}",
                                    Description = $"Після пленту ти пішов у ретейк 1v{aliveTPre} і загинув із {expensiveGun} без жодного фрагу (залишалось {bombRemaining:F1}с до вибуху) — краще було засейвити зброю на наступний раунд.",
                                    Severity = "high",
                                });
                            }
                        }
                    }
                }

                // STRICT RULE: Zero personal/team/deep mistakes after RoundEnd (post-round save/fun kills)
                if (!isPostRound)
                {
                    var vx = victimOrigin is not null ? MathF.Round(victimOrigin.Value.X, 1) : (float?)null;
                    var vy = victimOrigin is not null ? MathF.Round(victimOrigin.Value.Y, 1) : (float?)null;
                    var vz = victimOrigin is not null ? MathF.Round(victimOrigin.Value.Z, 0) : (float?)null;

                    if (victimPawn is not null)
                    {
                        var activeWep = victimPawn.ActiveWeapon;
                        if (activeWep is not null && IsGrenadeWeapon(activeWep))
                        {
                            diedWithGrenadeInHand++;
                            var nadeLabel = NormalizeActiveWeapon(activeWep);
                            personalMistakes.Add(new AnalysisIncident
                            {
                                Id = $"nade-hand-r{currentRound.RoundNumber}-{personalMistakes.Count + 1}",
                                Category = "GrenadeInHand",
                                Severity = "high",
                                RoundNumber = currentRound.RoundNumber,
                                TimeSeconds = seconds,
                                Title = $"Смерть із гранатою в руках ({nadeLabel})",
                                Description = $"Загинув від {killerName ?? "ворога"}, тримаючи {nadeLabel} замість зброї.",
                            });
                        }
                        else if (activeWep is not null && activeWep.InReload)
                        {
                            // Fair Reload check: use Clip1 captured at reload start (prevents CS2 mid-animation mag-snap false positives)
                            var currentClip = activeWep.Clip1;
                            var hasTrackedStart = currentRound.WasTargetInReload
                                && string.Equals(currentRound.TargetReloadWeaponClass, activeWep.ServerClass.Name, StringComparison.Ordinal)
                                && currentRound.TargetReloadStartClip1.HasValue;
                            var clipAtStart = hasTrackedStart
                                ? Math.Min(currentRound.TargetReloadStartClip1!.Value, currentClip)
                                : currentClip;
                            var magAlreadySnappedIn = hasTrackedStart && currentClip > currentRound.TargetReloadStartClip1!.Value;
                            var maxClip = GetWeaponMaxClip(activeWep);
                            var looksLikeFullMagSnap = !hasTrackedStart && maxClip > 0 && currentClip >= maxClip;

                            if (!looksLikeFullMagSnap
                                && clipAtStart >= PrematureReloadMinClip1
                                && !(magAlreadySnappedIn && clipAtStart < PrematureReloadMinClip1))
                            {
                                diedWhileReloading++;
                                var wepLabel = NormalizeActiveWeapon(activeWep);
                                personalMistakes.Add(new AnalysisIncident
                                {
                                    Id = $"reload-death-r{currentRound.RoundNumber}-{personalMistakes.Count + 1}",
                                    Category = "Reloading",
                                    Severity = "high",
                                    RoundNumber = currentRound.RoundNumber,
                                    TimeSeconds = seconds,
                                    Title = $"Передчасна перезарядка ({wepLabel}, {clipAtStart} патр.)",
                                    Description = $"Загинув від {killerName ?? "ворога"} під час перезарядки {wepLabel}, коли в обоймі ще залишалось {clipAtStart} патронів.",
                                });
                            }
                        }

                        // Count unused utility left in inventory on death
                        var unusedCount = 0;
                        var unusedValue = 0;
                        var hasCoreUtility = false;
                        var unusedNames = new List<string>();
                        foreach (var carried in victimPawn.Weapons)
                        {
                            var price = GetGrenadePrice(carried);
                            if (price > 0)
                            {
                                unusedCount++;
                                unusedValue += price;
                                var carriedLabel = NormalizeActiveWeapon(carried);
                                unusedNames.Add(carriedLabel);
                                if (price >= 200) // Flash ($200), Smoke/HE ($300), Molotov ($400), Incendiary ($500)
                                {
                                    hasCoreUtility = true;
                                }
                            }
                        }

                        if (unusedCount > 0)
                        {
                            diedWithUnusedUtilityCount += unusedCount;
                            unusedUtilityTotalValue += unusedValue;

                            var isEarlyUtilityDeath = seconds < 18.0;
                            var isLateUtilityDeath = seconds >= 30.0;
                            var shouldFlagUnusedUtility =
                                (isLateUtilityDeath && (hasCoreUtility || unusedValue >= 600))
                                || (!isEarlyUtilityDeath && !isLateUtilityDeath && unusedValue >= 600)
                                || (isEarlyUtilityDeath && unusedCount >= 3 && unusedValue >= 900);

                            if (shouldFlagUnusedUtility)
                            {
                                var utilSeverity = isLateUtilityDeath && (unusedValue >= 600 || unusedCount >= 3)
                                    ? "high"
                                    : "medium";
                                var utilTitle = isLateUtilityDeath
                                    ? $"Пізня смерть ({seconds:F0}с) із невикористаним utility (${unusedValue})"
                                    : $"Смерть із {unusedCount} невикористаними гранатами (${unusedValue})";
                                personalMistakes.Add(new AnalysisIncident
                                {
                                    Id = $"unused-util-r{currentRound.RoundNumber}-{personalMistakes.Count + 1}",
                                    Category = "UnusedUtility",
                                    Severity = utilSeverity,
                                    RoundNumber = currentRound.RoundNumber,
                                    TimeSeconds = seconds,
                                    Title = utilTitle,
                                    Description = $"На {seconds:F1}с раунду в інвентарі залишились: {string.Join(", ", unusedNames)}.",
                                });
                            }
                        }
                    }

                    // Smart DryEarlyDeath: only flag genuine solo dry peeks (<25s) without support, utility, trade, and outside Eco/Pistol
                    if (isEarlyDeath && isEnemyKill && attacker is not null)
                    {
                        var roundBuyType = currentRound.EconomyCaptured
                            ? currentRound.BuyType
                            : ClassifyBuyType(currentRound.RoundNumber, currentRound.TeamEquipmentValue);
                        var isEcoOrPistol = roundBuyType is "Eco" or "Pistol";

                        var hasTeammateNearbyForExecute = false;
                        if (!isEcoOrPistol && victimOrigin is not null)
                        {
                            foreach (var tm in demo.Players)
                            {
                                if (tm.SteamID == targetSteamId || tm.CSTeamNum != victim.CSTeamNum) continue;
                                var tmPawn = tm.PlayerPawn;
                                if (tmPawn is null || !tmPawn.IsAlive || tmPawn.Health <= 0) continue;
                                var dxTm = (double)tmPawn.Origin.X - victimOrigin.Value.X;
                                var dyTm = (double)tmPawn.Origin.Y - victimOrigin.Value.Y;
                                var dzTm = MathF.Abs(tmPawn.Origin.Z - victimOrigin.Value.Z);
                                if (dxTm * dxTm + dyTm * dyTm <= DryEarlyTeammateRadiusUnits * DryEarlyTeammateRadiusUnits
                                    && dzTm <= MaxSameFloorDeltaZ)
                                {
                                    hasTeammateNearbyForExecute = true;
                                    break;
                                }
                            }
                        }

                        var hasRecentSupportUtility = false;
                        if (!isEcoOrPistol && !hasTeammateNearbyForExecute)
                        {
                            if (victimOrigin is not null)
                            {
                                var utilRadSq = DryEarlyUtilityRadiusUnits * DryEarlyUtilityRadiusUnits;
                                foreach (var uEv in currentRound.TeamUtilityEvents)
                                {
                                    if (uEv.Team != victim.CSTeamNum) continue;
                                    var age = seconds - uEv.RoundSec;
                                    if (age < -0.25 || age > DryEarlyUtilityWindowSeconds) continue;
                                    var udx = (double)uEv.X - victimOrigin.Value.X;
                                    var udy = (double)uEv.Y - victimOrigin.Value.Y;
                                    var udz = MathF.Abs(uEv.Z - victimOrigin.Value.Z);
                                    if (udx * udx + udy * udy <= utilRadSq && udz <= MaxUtilitySameFloorDeltaZ)
                                    {
                                        hasRecentSupportUtility = true;
                                        break;
                                    }
                                }
                            }
                            else
                            {
                                hasRecentSupportUtility = currentRound.TargetUsedCoverUtility;
                            }
                        }

                        if (!isEcoOrPistol && !hasTeammateNearbyForExecute && !hasRecentSupportUtility)
                        {
                            // Defer until trade window (4.5s) expires — cleared if a teammate trades the killer
                            currentRound.PendingDryEarlyDeath = (
                                seconds,
                                attacker.SteamID,
                                killerName ?? "ворог",
                                displayWeapon,
                                vx,
                                vy,
                                vz);
                        }
                    }

                    // Team mistakes on target death: teamkill, died while team-flashed, or nearby teammate trade tracking
                    if (attacker is not null && attacker.SteamID != targetSteamId && attacker.CSTeamNum == victim.CSTeamNum)
                    {
                        teamKillsReceived++;
                        teamIncidents.Add(new AnalysisIncident
                        {
                            Id = $"teamkill-r{currentRound.RoundNumber}-{teamIncidents.Count + 1}",
                            Category = "TeamKill",
                            Severity = "high",
                            RoundNumber = currentRound.RoundNumber,
                            TimeSeconds = seconds,
                            Title = "Тімкіл від союзника",
                            Description = $"{attacker.PlayerName ?? "Тіммейт"} вбив тебе з {displayWeapon}.",
                        });
                    }
                    else if (isEnemyKill)
                    {
                        // Did target die while flashed by a teammate?
                        if (currentRound.LastTeamFlash is { } ltf && demo.CurrentGameTime.Value <= ltf.UntilGameTime)
                        {
                            diedWhileTeamFlashedCount++;
                            ltf.Incident.Severity = "high";
                            ltf.Incident.Title = "Тіммейт засліпив перед смертю";
                            ltf.Incident.Description = $"{ltf.FlasherName} засліпив тебе на {ltf.Duration:F1}с, і через мить тебе вбив {killerName ?? "ворог"} ({displayWeapon}).";
                        }

                        // --- DEEP PERSONAL MISTAKE DETECTORS ---
                        if (victimOrigin is not null)
                        {
                            targetDeathRecords.Add((currentSideLabel, currentRound.RoundNumber, seconds, victimOrigin.Value.X, victimOrigin.Value.Y, victimOrigin.Value.Z));
                        }

                        // 1. Backstab / Flank death (> 100° between victim Yaw and vector to attacker)
                        // Exclude deaths where the player simply turned away from a recent enemy flashbang (last 1.5s) or was under BlindEvent
                        if (victimPawn is not null && victimOrigin is not null && attackerOrigin is not null)
                        {
                            var dxAtt = (double)attackerOrigin.Value.X - victimOrigin.Value.X;
                            var dyAtt = (double)attackerOrigin.Value.Y - victimOrigin.Value.Y;
                            if (dxAtt * dxAtt + dyAtt * dyAtt > 16.0)
                            {
                                var angleToAttacker = Math.Atan2(dyAtt, dxAtt) * (180.0 / Math.PI);
                                var victimYaw = (double)victimPawn.EyeAngles.Yaw;
                                var deltaAngle = (((angleToAttacker - victimYaw) % 360.0) + 540.0) % 360.0 - 180.0;
                                var absAngle = Math.Abs(deltaAngle);
                                if (absAngle > BackstabAngleThresholdDegrees)
                                {
                                    var nowGt = demo.CurrentGameTime.Value;
                                    var wasBlindedByFlash =
                                        (currentRound.LastTargetEnemyBlindGameTime.HasValue
                                            && (nowGt - currentRound.LastTargetEnemyBlindGameTime.Value) <= BackstabFlashTurnWindowSeconds)
                                        || (blindUntilBySteamId.TryGetValue(targetSteamId, out var targetBlindUntil)
                                            && nowGt <= targetBlindUntil + 0.5f);

                                    var enemyFlashNearPlayer = false;
                                    if (!wasBlindedByFlash)
                                    {
                                        foreach (var (flashGt, fx, fy, fz) in currentRound.RecentEnemyFlashes)
                                        {
                                            if (nowGt < flashGt || (nowGt - flashGt) > BackstabFlashTurnWindowSeconds)
                                            {
                                                continue;
                                            }
                                            if (MathF.Abs(victimOrigin.Value.Z - fz) > MaxUtilitySameFloorDeltaZ)
                                            {
                                                continue;
                                            }
                                            var fdx = (double)fx - victimOrigin.Value.X;
                                            var fdy = (double)fy - victimOrigin.Value.Y;
                                            if (fdx * fdx + fdy * fdy <= BackstabFlashTurnMaxDistanceUnits * BackstabFlashTurnMaxDistanceUnits)
                                            {
                                                enemyFlashNearPlayer = true;
                                                break;
                                            }
                                        }
                                    }

                                    if (!wasBlindedByFlash && !enemyFlashNearPlayer)
                                    {
                                        backstabDeathsCount++;
                                        var roundedDeg = (int)Math.Round(absAngle);
                                        deepMistakeIncidents.Add(new DeepMistakeIncident
                                        {
                                            Id = $"backstab-r{currentRound.RoundNumber}-{deepMistakeIncidents.Count + 1}",
                                            RoundNumber = currentRound.RoundNumber,
                                            TimeSeconds = seconds,
                                            Category = "BackstabDeath",
                                            Severity = absAngle >= 135.0 ? "high" : "medium",
                                            Title = $"Смерть у спину / збоку ({roundedDeg}°)",
                                            Details = $"Смерть у спину, кут {roundedDeg}° — ворог {killerName ?? "опонент"} ({displayWeapon}) зайшов із флангу або ти відвернувся у невдалий таймінг.",
                                            X = vx,
                                            Y = vy,
                                            Z = vz,
                                        });
                                    }
                                }
                            }
                        }

                        // 2. Smart Greedy Overpeek: verify player actively swung toward enemy or re-peeked after >0.8s pause
                        // Exclude holding angle (<65u & avg speed <70 u/s) and retreating (distance grew or dot < 0.15)
                        if (currentRound.LastTargetKill is { } lastKill)
                        {
                            var sinceKill = Math.Round(seconds - lastKill.TimeSeconds, 1);
                            if (sinceKill >= 0.0 && sinceKill <= GreedyOverpeekWindowSeconds)
                            {
                                var isGenuineOverpeek = false;
                                var movementNote = string.Empty;

                                if (lastKill.KillX.HasValue
                                    && lastKill.KillY.HasValue
                                    && victimOrigin is not null
                                    && attackerOrigin is not null)
                                {
                                    var killX = (double)lastKill.KillX.Value;
                                    var killY = (double)lastKill.KillY.Value;
                                    var deathX = (double)victimOrigin.Value.X;
                                    var deathY = (double)victimOrigin.Value.Y;
                                    var killerX = (double)attackerOrigin.Value.X;
                                    var killerY = (double)attackerOrigin.Value.Y;

                                    var moveDx = deathX - killX;
                                    var moveDy = deathY - killY;
                                    var displacement = Math.Sqrt(moveDx * moveDx + moveDy * moveDy);

                                    var toKillerFromKillX = killerX - killX;
                                    var toKillerFromKillY = killerY - killY;
                                    var distAtKill = Math.Sqrt(toKillerFromKillX * toKillerFromKillX + toKillerFromKillY * toKillerFromKillY);

                                    var toKillerFromDeathX = killerX - deathX;
                                    var toKillerFromDeathY = killerY - deathY;
                                    var distAtDeath = Math.Sqrt(toKillerFromDeathX * toKillerFromDeathX + toKillerFromDeathY * toKillerFromDeathY);

                                    var dotTowardsKiller = (displacement > 1.0 && distAtKill > 1.0)
                                        ? (moveDx * toKillerFromKillX + moveDy * toKillerFromKillY) / (displacement * distAtKill)
                                        : 0.0;

                                    var currentSpeed = victimPawn is not null
                                        ? Math.Sqrt((double)victimPawn.Velocity.X * victimPawn.Velocity.X + (double)victimPawn.Velocity.Y * victimPawn.Velocity.Y)
                                        : 0.0;

                                    var velDotTowardsKiller = (victimPawn is not null && currentSpeed > 1.0 && distAtDeath > 1.0)
                                        ? ((double)victimPawn.Velocity.X * toKillerFromDeathX + (double)victimPawn.Velocity.Y * toKillerFromDeathY) / (currentSpeed * distAtDeath)
                                        : 0.0;

                                    var postKillSpeedSum = 0.0;
                                    var postKillSamples = 0;
                                    var hadPauseAfterKill = false;
                                    foreach (var sample in currentRound.TargetPositionHistory)
                                    {
                                        if (sample.GameTime < lastKill.GameTime) continue;
                                        postKillSpeedSum += sample.Speed;
                                        postKillSamples++;
                                        if ((sample.GameTime - lastKill.GameTime) >= 0.20f && sample.Speed < 65f)
                                        {
                                            hadPauseAfterKill = true;
                                        }
                                    }

                                    var avgSpeed = postKillSamples > 0
                                        ? postKillSpeedSum / postKillSamples
                                        : currentSpeed;

                                    var stoodStillHoldingAngle = displacement < OverpeekStandStillMaxDistUnits
                                        && avgSpeed < OverpeekStandStillMaxSpeed;
                                    var retreated = distAtDeath > distAtKill || dotTowardsKiller < OverpeekTowardKillerMinDot;

                                    var activeForwardPush = !stoodStillHoldingAngle
                                        && !retreated
                                        && displacement >= OverpeekActivePushMinDistUnits;

                                    var repeekAfterPause = !stoodStillHoldingAngle
                                        && !retreated
                                        && distAtDeath <= distAtKill
                                        && sinceKill > OverpeekRepeekMinPauseSeconds
                                        && hadPauseAfterKill
                                        && currentSpeed >= OverpeekRepeekMinSpeed
                                        && velDotTowardsKiller >= 0.45;

                                    if (activeForwardPush)
                                    {
                                        isGenuineOverpeek = true;
                                        movementNote = $"активний вихід уперед (+{(int)Math.Round(displacement)}u до ворога)";
                                    }
                                    else if (repeekAfterPause)
                                    {
                                        isGenuineOverpeek = true;
                                        movementNote = $"повторний пік після паузи ({(int)Math.Round(currentSpeed)} u/s)";
                                    }
                                }

                                if (isGenuineOverpeek)
                                {
                                    greedyOverpeeksCount++;
                                    var isCtSide = currentRound.PlayerSide == CSTeamNumber.CounterTerrorist;
                                    var hadAdvantage = lastKill.AliveTeam > lastKill.AliveEnemy;
                                    var ctxNote = isCtSide && hadAdvantage
                                        ? $"За CT у перевазі {lastKill.AliveTeam}v{lastKill.AliveEnemy} достатньо було відійти після фрагу."
                                        : isCtSide
                                            ? "За CT після першого фрагу варто було змінити позицію або відкотитися."
                                            : hadAdvantage
                                                ? $"Команда вже мала перевагу {lastKill.AliveTeam}v{lastKill.AliveEnemy} — повторний пік був зайвим."
                                                : "Після фрагу ти агресивно вийшов на другий контакт без підтримки.";

                                    deepMistakeIncidents.Add(new DeepMistakeIncident
                                    {
                                        Id = $"overpeek-r{currentRound.RoundNumber}-{deepMistakeIncidents.Count + 1}",
                                        RoundNumber = currentRound.RoundNumber,
                                        TimeSeconds = seconds,
                                        Category = "GreedyOverpeek",
                                        Severity = (isCtSide || hadAdvantage) ? "high" : "medium",
                                        Title = $"Жадібний перепік (+{sinceKill:F1}с після фрагу)",
                                        Details = $"Зробив фраг по {lastKill.VictimName}, але {movementNote} і загинув від {killerName ?? "ворога"} ({displayWeapon}). {ctxNote}",
                                        X = vx,
                                        Y = vy,
                                        Z = vz,
                                    });
                                }
                            }
                        }

                        // 3. Lost First-Shot Duel (dealt first damage to killer OR fired 5+ shots in last 3.5s, yet lost duel)
                        var killerSteamId = attacker!.SteamID;
                        var killerWeaponClean = rawWeapon.StartsWith("weapon_", StringComparison.OrdinalIgnoreCase)
                            ? rawWeapon["weapon_".Length..]
                            : rawWeapon;
                        if (!NonBulletWeapons.Contains(killerWeaponClean))
                        {
                            var windowStart = seconds - FirstShotDuelWindowSeconds;
                            var dmgDealtToKiller = 0;
                            double? firstDealtSec = null;
                            foreach (var (hitSec, vId, d) in currentRound.TargetBulletDamageDealt)
                            {
                                if (vId == killerSteamId && hitSec >= windowStart && hitSec <= seconds)
                                {
                                    dmgDealtToKiller += d;
                                    firstDealtSec ??= hitSec;
                                }
                            }

                            double? firstTakenSec = null;
                            foreach (var (_, hurtSec, aId) in currentRound.TargetBulletDamageTaken)
                            {
                                if (aId == killerSteamId && hurtSec >= windowStart && hurtSec <= seconds)
                                {
                                    firstTakenSec ??= hurtSec;
                                }
                            }

                            var shotsInDuel = currentRound.TargetGunFireTimes.Count(f => f.RoundSec >= windowStart && f.RoundSec <= seconds);
                            var dealtFirst = firstDealtSec.HasValue && (!firstTakenSec.HasValue || firstDealtSec.Value <= firstTakenSec.Value);
                            if (dealtFirst || shotsInDuel >= 5)
                            {
                                lostFirstShotDuelsCount++;
                                var details = dmgDealtToKiller > 0
                                    ? $"Наніс {dmgDealtToKiller} HP по {killerName ?? "ворогу"} ({shotsInDuel} пострілів), але не дотиснув спрей / доведення й програв дуель проти {displayWeapon}."
                                    : $"Зробив {shotsInDuel} пострілів у перестрілці з {killerName ?? "ворогом"}, але програв дуель проти {displayWeapon} без влучань.";

                                deepMistakeIncidents.Add(new DeepMistakeIncident
                                {
                                    Id = $"lost-duel-r{currentRound.RoundNumber}-{deepMistakeIncidents.Count + 1}",
                                    RoundNumber = currentRound.RoundNumber,
                                    TimeSeconds = seconds,
                                    Category = "LostFirstShotDuel",
                                    Severity = dmgDealtToKiller >= 70 ? "high" : "medium",
                                    Title = dmgDealtToKiller > 0
                                        ? $"Програна дуель: наніс {dmgDealtToKiller} HP"
                                        : $"Програна перестрілка ({shotsInDuel} пострілів)",
                                    Details = details,
                                    X = vx,
                                    Y = vy,
                                    Z = vz,
                                });
                            }
                        }

                        // 4. Anti-Eco Death (held primary rifle/AWP, died to pistol or close-range shotgun/SMG < 650u)
                        if (victimPawn is not null)
                        {
                            var primaryWeapon = FindCarriedPrimaryRifleOrSniper(victimPawn);
                            if (primaryWeapon is not null)
                            {
                                var isKillerPistol = PistolWeapons.Contains(killerWeaponClean);
                                var isKillerCloseEco = CloseRangeEcoWeapons.Contains(killerWeaponClean);
                                double? duelDist = (attackerOrigin is not null && victimOrigin is not null)
                                    ? Math.Sqrt(
                                        Math.Pow((double)attackerOrigin.Value.X - victimOrigin.Value.X, 2)
                                        + Math.Pow((double)attackerOrigin.Value.Y - victimOrigin.Value.Y, 2))
                                    : null;

                                if (isKillerPistol || (isKillerCloseEco && duelDist.HasValue && duelDist.Value < AntiEcoCloseRangeUnits))
                                {
                                    antiEcoDeathsCount++;
                                    var distText = duelDist.HasValue ? $" на дистанції ~{(int)Math.Round(duelDist.Value)} юнітів" : string.Empty;
                                    deepMistakeIncidents.Add(new DeepMistakeIncident
                                    {
                                        Id = $"antieco-r{currentRound.RoundNumber}-{deepMistakeIncidents.Count + 1}",
                                        RoundNumber = currentRound.RoundNumber,
                                        TimeSeconds = seconds,
                                        Category = "AntiEcoDeath",
                                        Severity = "high",
                                        Title = $"Смерть на анти-еко ({primaryWeapon} → {displayWeapon})",
                                        Details = $"Маючи {primaryWeapon}, віддав девайс ворогу {killerName ?? "опоненту"} із {displayWeapon}{distText}. Тримай дальню дистанцію проти еко-закупу.",
                                        X = vx,
                                        Y = vy,
                                        Z = vz,
                                    });
                                }
                            }
                        }

                        // Check if any living teammate was nearby (<= 750 units) to trade
                        if (victimOrigin is not null)
                        {
                            string? nearestName = null;
                            var nearestDist = double.MaxValue;
                            foreach (var teammate in demo.Players)
                            {
                                if (teammate.SteamID == targetSteamId || teammate.CSTeamNum != victim.CSTeamNum)
                                {
                                    continue;
                                }

                                var tmPawn = teammate.PlayerPawn;
                                if (tmPawn is null || !tmPawn.IsAlive || tmPawn.Health <= 0)
                                {
                                    continue;
                                }

                                var dxTm = (double)tmPawn.Origin.X - victimOrigin.Value.X;
                                var dyTm = (double)tmPawn.Origin.Y - victimOrigin.Value.Y;
                                var dzTm = MathF.Abs(tmPawn.Origin.Z - victimOrigin.Value.Z);
                                var dist = Math.Sqrt(dxTm * dxTm + dyTm * dyTm);
                                if (dist <= TeammateNearbyDistanceUnits && dzTm <= MaxSameFloorDeltaZ && dist < nearestDist)
                                {
                                    nearestDist = dist;
                                    nearestName = string.IsNullOrWhiteSpace(teammate.PlayerName)
                                        ? "Тіммейт"
                                        : teammate.PlayerName;
                                }
                            }

                            if (nearestName is not null)
                            {
                                currentRound.PendingUntradedDeath = (
                                    seconds,
                                    attacker!.SteamID,
                                    killerName ?? "ворога",
                                    nearestName,
                                    (int)Math.Round(nearestDist));
                            }
                        }
                    }
                }

                currentRound.Events.Add(new RoundEventItem
                {
                    Type = "Death",
                    Seconds = seconds,
                    Weapon = displayWeapon,
                    Headshot = e.Headshot,
                    IsOpening = isOpeningKillEvent,
                    Opponent = killerName,
                });

                if (victimOrigin is not null || attackerOrigin is not null)
                {
                    radarEvents.Add(new RadarEvent
                    {
                        AttackerX = attackerOrigin is not null ? MathF.Round(attackerOrigin.Value.X, 1) : null,
                        AttackerY = attackerOrigin is not null ? MathF.Round(attackerOrigin.Value.Y, 1) : null,
                        AttackerZ = attackerOrigin is not null ? MathF.Round(attackerOrigin.Value.Z, 0) : null,
                        VictimX = victimOrigin is not null ? MathF.Round(victimOrigin.Value.X, 1) : null,
                        VictimY = victimOrigin is not null ? MathF.Round(victimOrigin.Value.Y, 1) : null,
                        VictimZ = victimOrigin is not null ? MathF.Round(victimOrigin.Value.Z, 0) : null,
                        IsPlayerKill = false,
                        IsEarlyDeath = isEarlyDeath,
                        IsHeadshot = e.Headshot,
                        IsOpening = isOpeningKillEvent,
                        Weapon = displayWeapon,
                        RoundNumber = currentRound.RoundNumber,
                        RoundTimeSeconds = seconds,
                        Opponent = killerName,
                        PlayerSide = currentSideLabel,
                    });
                }
            }
        };

        demo.Source1GameEvents.RoundEnd += e =>
        {
            if (!IsLivePlay())
            {
                return;
            }

            currentRound ??= StartNewRound();
            currentRound.HasEnded = true;

            var winner = (CSTeamNumber)e.Winner;
            if (winner is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist)
            {
                currentRound.WinnerSide = winner;
            }

            CaptureReplaySnapshot(currentRound, force: true);
        };

        demo.Source1GameEvents.RoundOfficiallyEnded += _ =>
        {
            if (currentRound is not null && currentRound.HasEnded)
            {
                FinalizeCurrentRound();
            }
        };

        await using (var fileStream = new FileStream(
            normalizedPath,
            FileMode.Open,
            FileAccess.Read,
            FileShare.Read | FileShare.Delete,
            bufferSize: 1024 * 64,
            useAsync: true))
        {
            var reader = DemoFileReader.Create(demo, fileStream);
            await reader.StartReadingAsync(cancellationToken);
            while (await reader.MoveNextAsync(cancellationToken))
            {
                if (IsLivePlay() && !IsMatchPaused())
                {
                    if (currentRound is null && !demo.GameRules.WarmupPeriod && !demo.GameRules.FreezePeriod)
                    {
                        currentRound = StartNewRound();
                    }

                    if (currentRound is not null)
                    {
                        if (currentRound.PendingImpactsTick >= 0 && demo.CurrentDemoTick.Value > currentRound.PendingImpactsTick)
                        {
                            FlushPendingBulletImpacts(currentRound);
                        }
                        SampleTargetLookBuffer();
                        SampleActiveProjectiles(currentRound);
                        SampleActiveInfernos(currentRound);
                        CaptureReplaySnapshot(currentRound);
                    }
                }
            }
        }

        if (currentRound is not null && (currentRound.HasEnded || currentRound.Events.Count > 0 || currentRound.Damage > 0))
        {
            FinalizeCurrentRound();
        }

        if (!playerFound)
        {
            var target = FindTargetController();
            UpdatePlayerIdentity(target);
        }

        if (!playerFound)
        {
            throw new KeyNotFoundException(
                $"Гравця зі SteamID64 '{targetSteamId}' не знайдено у цьому демо-файлі.");
        }

        var roundsCount = completedRounds.Count;
        var kdRatio = totalDeaths > 0
            ? Math.Round((double)totalKills / totalDeaths, 2)
            : totalKills;
        var adr = roundsCount > 0
            ? Math.Round((double)totalDamage / roundsCount, 1)
            : 0.0;
        var hsPct = totalKills > 0
            ? Math.Round((double)totalHeadshots * 100.0 / totalKills, 1)
            : 0.0;
        var openTotal = openKills + openDeaths;
        var openWinrate = openTotal > 0
            ? Math.Round((double)openKills * 100.0 / openTotal, 1)
            : 0.0;

        var deathTimings = completedRounds
            .Where(r => r.Died && r.DeathSeconds.HasValue)
            .Select(r => r.DeathSeconds!.Value)
            .ToList();

        var earlyDeathsCount = completedRounds.Count(r => r.IsEarlyDeath);
        double? avgDeathTime = deathTimings.Count > 0
            ? Math.Round(deathTimings.Average(), 1)
            : null;

        var roundBreakdowns = new List<RoundBreakdown>(completedRounds.Count);
        var roundReplays = new List<RoundReplayData>(completedRounds.Count);

        foreach (var r in completedRounds)
        {
            var result = r.WinnerSide is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist
                         && r.PlayerSide is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist
                ? (r.WinnerSide == r.PlayerSide ? "Win" : "Loss")
                : "Unknown";

            var playerSideStr = FormatSide(r.PlayerSide);
            var winnerSideStr = FormatSide(r.WinnerSide);
            var buyType = r.EconomyCaptured ? r.BuyType : ClassifyBuyType(r.RoundNumber, r.TeamEquipmentValue);
            var enemyBuyType = r.EconomyCaptured ? r.EnemyBuyType : ClassifyBuyType(r.RoundNumber, r.EnemyEquipmentValue);

            roundBreakdowns.Add(new RoundBreakdown
            {
                RoundNumber = r.RoundNumber,
                PlayerSide = playerSideStr,
                Result = result,
                WinnerSide = winnerSideStr,
                Kills = r.Kills,
                Deaths = r.Died ? 1 : 0,
                Assists = r.Assists,
                Headshots = r.Headshots,
                Damage = r.Damage,
                Died = r.Died,
                Won = result == "Win",
                BuyType = buyType,
                EnemyBuyType = enemyBuyType,
                TeamEquipmentValue = r.TeamEquipmentValue,
                EnemyEquipmentValue = r.EnemyEquipmentValue,
                Weapons = r.WeaponsUsed,
                FirstActionSeconds = r.FirstActionSeconds,
                FirstActionType = r.FirstActionType,
                FirstKillSeconds = r.FirstKillSeconds,
                DeathSeconds = r.DeathSeconds,
                IsEarlyDeath = r.IsEarlyDeath,
                IsOpenKill = r.IsOpenKill,
                IsOpenDeath = r.IsOpenDeath,
                Events = r.Events,
            });

            var duration = r.DurationSeconds;
            if (r.ReplayKills.Count > 0)
            {
                duration = Math.Max(duration, r.ReplayKills.Max(k => k.TimeSeconds) + 2.0);
            }
            if (r.BombState.DefusedTimeSeconds.HasValue)
            {
                duration = Math.Max(duration, r.BombState.DefusedTimeSeconds.Value + 1.5);
            }
            if (r.BombState.ExplodeTimeSeconds.HasValue)
            {
                duration = Math.Max(duration, r.BombState.ExplodeTimeSeconds.Value + 1.5);
            }

            var hasBombInfo = r.BombState.PlantTimeSeconds.HasValue
                || r.BombState.DefuseAttempts.Count > 0
                || r.BombState.ExplodeTimeSeconds.HasValue
                || r.BombState.DefusedTimeSeconds.HasValue;

            roundReplays.Add(new RoundReplayData
            {
                RoundNumber = r.RoundNumber,
                DurationSeconds = Math.Round(Math.Max(duration, 10.0), 2),
                PlayerSide = playerSideStr,
                Result = result,
                WinnerSide = winnerSideStr,
                BuyType = buyType,
                EnemyBuyType = enemyBuyType,
                TeamEquipmentValue = r.TeamEquipmentValue,
                EnemyEquipmentValue = r.EnemyEquipmentValue,
                BombState = hasBombInfo ? r.BombState : null,
                Frames = r.Frames,
                Grenades = r.Grenades,
                Kills = r.ReplayKills,
                BlindEvents = r.BlindEvents,
                BulletTracers = r.BulletTracers,
                LoadoutFrames = r.LoadoutFrames,
            });
        }

        // Compute final score reliably across MR12 halves, MR3 overtimes, side swaps, pauses, and reconnects:
        // Per-round Win/Loss is anchored strictly to target SteamID's side vs RoundEnd winner for every round.
        var winsFromRounds = roundBreakdowns.Count(r => r.Result == "Win");
        var lossesFromRounds = roundBreakdowns.Count(r => r.Result == "Loss");
        var allRoundsResolved = roundBreakdowns.Count > 0 && (winsFromRounds + lossesFromRounds) == roundBreakdowns.Count;

        var finalSide = completedRounds.Count > 0 && completedRounds[^1].PlayerSide is CSTeamNumber.CounterTerrorist or CSTeamNumber.Terrorist
            ? completedRounds[^1].PlayerSide
            : lastKnownSide;

        var engineTeamScore = 0;
        var engineOppScore = 0;
        if (finalSide == CSTeamNumber.CounterTerrorist)
        {
            engineTeamScore = demo.TeamCounterTerrorist.Score;
            engineOppScore = demo.TeamTerrorist.Score;
        }
        else if (finalSide == CSTeamNumber.Terrorist)
        {
            engineTeamScore = demo.TeamTerrorist.Score;
            engineOppScore = demo.TeamCounterTerrorist.Score;
        }

        int teamScore;
        int opponentScore;
        if (allRoundsResolved)
        {
            teamScore = winsFromRounds;
            opponentScore = lossesFromRounds;
        }
        else if (engineTeamScore > 0 || engineOppScore > 0)
        {
            teamScore = engineTeamScore;
            opponentScore = engineOppScore;
        }
        else
        {
            teamScore = winsFromRounds;
            opponentScore = lossesFromRounds;
        }

        var topWeapons = weaponAccumulator.Values
            .OrderByDescending(w => w.Kills)
            .ThenByDescending(w => w.Headshots)
            .ThenBy(w => w.DisplayName)
            .Select(w => new WeaponStat
            {
                Weapon = w.DisplayName,
                RawWeapon = w.RawName,
                Kills = w.Kills,
                Headshots = w.Headshots,
                HeadshotPercentage = w.Kills > 0
                    ? Math.Round((double)w.Headshots * 100.0 / w.Kills, 1)
                    : 0.0,
                SharePercentage = totalKills > 0
                    ? Math.Round((double)w.Kills * 100.0 / totalKills, 1)
                    : 0.0,
            })
            .ToList();

        var multiKillBreakdown = new MultiKillBreakdown
        {
            TwoKills = completedRounds.Count(r => r.Kills == 2),
            ThreeKills = completedRounds.Count(r => r.Kills == 3),
            FourKills = completedRounds.Count(r => r.Kills == 4),
            FiveKills = completedRounds.Count(r => r.Kills >= 5),
        };
        multiKillBreakdown.Total = multiKillBreakdown.TwoKills
            + multiKillBreakdown.ThreeKills
            + multiKillBreakdown.FourKills
            + multiKillBreakdown.FiveKills;

        var counterStrafePct = totalTrackedShots > 0
            ? Math.Round((double)counterStrafedShots * 100.0 / totalTrackedShots, 1)
            : 0.0;

        var clutchesAttempted = clutchDetails.Count;
        var clutchesWon = clutchDetails.Count(c => c.Won);

        var safeRounds = Math.Max(roundsCount, 1);
        var dryEarlyRate = (double)dryEarlyDeathCount / safeRounds;
        var survivalRate = (double)completedRounds.Count(r => !r.Died) / safeRounds;
        var utilDmgPerRound = (double)utilityDamage / safeRounds;
        var flashesPerRound = (double)enemiesFlashed / safeRounds;

        var aimScore = (int)Math.Clamp(
            Math.Round(18.0 + hsPct * 0.42 + counterStrafePct * 0.42 + Math.Min(kdRatio, 2.2) * 14.0),
            10, 99);
        var positioningScore = (int)Math.Clamp(
            Math.Round(78.0 + (survivalRate - 0.30) * 45.0 - dryEarlyRate * 110.0 - greedyOverpeeksCount * 4.5 - diedWithGrenadeInHand * 6.0 - diedWhileReloading * 5.0 + (openWinrate - 50.0) * 0.2),
            10, 99);
        var utilityScore = (int)Math.Clamp(
            Math.Round(34.0 + utilDmgPerRound * 2.1 + flashesPerRound * 22.0 + flashAssists * 5.0 - selfFlashCount * 5.0 - Math.Min(diedWithUnusedUtilityCount, 15) * 1.2),
            10, 99);
        var impactScore = (int)Math.Clamp(
            Math.Round(22.0 + adr * 0.48 + multiKillBreakdown.Total * 4.5 + clutchesWon * 8.0 + openKills * 2.5 + tradeKills * 2.5),
            10, 99);

        // 5. Predictable Positions clustering (3+ deaths in same ~450u zone per half/side)
        var predictableZones = DetectPredictableZones(targetDeathRecords, deepMistakeIncidents);

        // Merge classic personal mistakes into unified deep mistake feed too (strictly avoiding duplicate IDs)
        var existingDeepIds = deepMistakeIncidents.Select(d => d.Id).ToHashSet(StringComparer.Ordinal);
        foreach (var pm in personalMistakes)
        {
            if (existingDeepIds.Add(pm.Id))
            {
                deepMistakeIncidents.Add(new DeepMistakeIncident
                {
                    Id = pm.Id,
                    RoundNumber = pm.RoundNumber,
                    TimeSeconds = pm.TimeSeconds,
                    Category = pm.Category,
                    Severity = pm.Severity,
                    Title = pm.Title,
                    Details = pm.Description,
                });
            }
        }

        var avgTimeToDamageMs = engagementTtdSamplesMs.Count > 0
            ? Math.Round(engagementTtdSamplesMs.Average(), 0)
            : 0.0;

        var deepMistakeAnalysis = new DeepMistakeAnalysis
        {
            BackstabDeathsCount = backstabDeathsCount,
            GreedyOverpeeksCount = greedyOverpeeksCount,
            LostFirstShotDuelsCount = lostFirstShotDuelsCount,
            AntiEcoDeathsCount = antiEcoDeathsCount,
            PredictablePositionsCount = predictableZones.Count,
            AvgTimeToDamageMs = avgTimeToDamageMs,
            EngagementCount = engagementTtdSamplesMs.Count,
            PredictableZones = predictableZones,
            Incidents = deepMistakeIncidents
                .OrderBy(i => i.RoundNumber)
                .ThenBy(i => i.TimeSeconds)
                .ToList(),
        };

        var personalAnalysis = new PersonalAnalysis
        {
            CounterStrafeAccuracyPercent = counterStrafePct,
            TotalTrackedShots = totalTrackedShots,
            CounterStrafedShots = counterStrafedShots,
            RunningShots = runningShots,
            DiedWithGrenadeInHand = diedWithGrenadeInHand,
            DiedWhileReloading = diedWhileReloading,
            DiedWithUnusedUtilityCount = diedWithUnusedUtilityCount,
            UnusedUtilityTotalValue = unusedUtilityTotalValue,
            SelfFlashCount = selfFlashCount,
            DryEarlyDeathCount = dryEarlyDeathCount,
            MultiKillRounds = multiKillBreakdown,
            ClutchesAttempted = clutchesAttempted,
            ClutchesWon = clutchesWon,
            ClutchDetails = clutchDetails,
            SkillProfile = new SkillProfile
            {
                AimScore = aimScore,
                PositioningScore = positioningScore,
                UtilityScore = utilityScore,
                ImpactScore = impactScore,
            },
            PersonalMistakes = personalMistakes
                .OrderBy(m => m.RoundNumber)
                .ThenBy(m => m.TimeSeconds)
                .ToList(),
            DeepMistakeAnalysis = deepMistakeAnalysis,
        };

        deepMistakeAnalysis.TrainingPlan = BuildTrainingPlan(personalAnalysis, deepMistakeAnalysis);

        var teamAnalysis = new TeamAnalysis
        {
            UntradedDeathsNearTeammate = untradedDeathsNearTeammate,
            TeamFlashedCount = teamFlashedCount,
            TeamFlashedTotalSeconds = Math.Round(teamFlashedTotalSeconds, 1),
            DiedWhileTeamFlashedCount = diedWhileTeamFlashedCount,
            ThrownAdvantageRoundsCount = thrownAdvantageRoundsCount,
            TeamDamageReceived = teamDamageReceived,
            TeamKillsReceived = teamKillsReceived,
            TeamIncidents = teamIncidents
                .OrderBy(i => i.RoundNumber)
                .ThenBy(i => i.TimeSeconds)
                .ToList(),
        };

        var matchVerdict = BuildMatchVerdict(personalAnalysis, teamAnalysis, adr, openKills, openDeaths);

        var heatmapPoints = new List<HeatmapPoint>(radarEvents.Count);
        foreach (var ev in radarEvents)
        {
            if (ev.IsPlayerKill && ev.AttackerX.HasValue && ev.AttackerY.HasValue)
            {
                heatmapPoints.Add(new HeatmapPoint
                {
                    X = ev.AttackerX.Value,
                    Y = ev.AttackerY.Value,
                    Z = ev.AttackerZ,
                    Type = "kill",
                    Side = ev.PlayerSide,
                    RoundNumber = ev.RoundNumber,
                });
            }
            else if (!ev.IsPlayerKill && ev.VictimX.HasValue && ev.VictimY.HasValue)
            {
                heatmapPoints.Add(new HeatmapPoint
                {
                    X = ev.VictimX.Value,
                    Y = ev.VictimY.Value,
                    Z = ev.VictimZ,
                    Type = "death",
                    Side = ev.PlayerSide,
                    RoundNumber = ev.RoundNumber,
                });
            }
        }

        // Assemble strictly additive AdvancedAnalytics (Mechanics, Game Sense, Economy Habits)
        var weaponGroupOrder = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase)
        {
            ["AK-47"] = 0,
            ["M4A4 / M4A1-S"] = 1,
            ["AWP"] = 2,
            ["Desert Eagle"] = 3,
            ["Стартові пістолети"] = 4,
            ["Інше"] = 5,
        };

        var weaponStatsList = advWeaponStats.Values
            .Where(w => w.Kills > 0 || w.Deaths > 0 || w.Damage > 0)
            .OrderBy(w => weaponGroupOrder.TryGetValue(w.WeaponGroup, out var ord) ? ord : 99)
            .ThenByDescending(w => w.Kills)
            .Select(w => new AdvancedWeaponStat
            {
                WeaponGroup = w.WeaponGroup,
                Kills = w.Kills,
                Deaths = w.Deaths,
                Damage = w.Damage,
                HsPercent = w.Kills > 0 ? Math.Round((double)w.Headshots * 100.0 / w.Kills, 1) : 0.0,
                CounterStrafePercent = w.TrackedShots > 0
                    ? Math.Round((double)w.CounterStrafedShots * 100.0 / w.TrackedShots, 1)
                    : 0.0,
                TapBurstKills = w.TapBurstKills,
                SprayKills = w.SprayKills,
            })
            .ToList();

        var ctSideStats = BuildSideStatBlock("CT", completedRounds, CSTeamNumber.CounterTerrorist, deepMistakeIncidents);
        var tSideStats = BuildSideStatBlock("T", completedRounds, CSTeamNumber.Terrorist, deepMistakeIncidents);

        var kastRounds = completedRounds.Count(r => r.Kills > 0 || r.Assists > 0 || !r.Died || r.TargetWasTraded);
        var kastPercent = roundsCount > 0 ? Math.Round((double)kastRounds * 100.0 / roundsCount, 1) : 0.0;
        var tradeEff = teammateTradeAttempts > 0
            ? Math.Round((double)teammateTradesSuccess * 100.0 / teammateTradeAttempts, 1)
            : 0.0;

        var postPlantRoundsAlive = completedRounds.Count(r =>
            r.PlayerSide == CSTeamNumber.Terrorist && r.BombState.PlantTimeSeconds.HasValue && r.TargetAliveAtPlant);
        var postPlantWins = completedRounds.Count(r =>
            r.PlayerSide == CSTeamNumber.Terrorist && r.BombState.PlantTimeSeconds.HasValue && r.TargetAliveAtPlant && r.WinnerSide == CSTeamNumber.Terrorist);
        var retakeAttempts = completedRounds.Count(r =>
            r.PlayerSide == CSTeamNumber.CounterTerrorist && r.BombState.PlantTimeSeconds.HasValue && r.TargetAliveAtPlant);
        var retakeWins = completedRounds.Count(r =>
            r.PlayerSide == CSTeamNumber.CounterTerrorist && r.BombState.PlantTimeSeconds.HasValue && r.TargetAliveAtPlant && r.WinnerSide == CSTeamNumber.CounterTerrorist);

        var advancedAnalytics = new AdvancedAnalytics
        {
            MechanicsBreakdown = new MechanicsBreakdown
            {
                AvgPreAimDegrees = preAimAngleSamples.Count > 0
                    ? Math.Round(preAimAngleSamples.Average(), 1)
                    : 0.0,
                MedianPreAimDegrees = preAimAngleSamples.Count > 0
                    ? Math.Round(ComputeMedian(preAimAngleSamples), 1)
                    : 0.0,
                MedianPreAimYawDegrees = preAimYawSamples.Count > 0
                    ? Math.Round(ComputeMedian(preAimYawSamples), 1)
                    : 0.0,
                MedianPreAimPitchDegrees = preAimPitchSamples.Count > 0
                    ? Math.Round(ComputeMedian(preAimPitchSamples), 1)
                    : 0.0,
                PreAimSamples = preAimAngleSamples.Count,
                WeaponStats = weaponStatsList,
                DuelDistances = new DuelDistancesBreakdown
                {
                    Close = closeDuel.ToModel(),
                    Mid = midDuel.ToModel(),
                    Long = longDuel.ToModel(),
                },
            },
            GameSenseAnalytics = new GameSenseAnalytics
            {
                SideComparison = new SideComparisonStats
                {
                    Ct = ctSideStats,
                    T = tSideStats,
                    Summary = BuildSideComparisonSummary(ctSideStats, tSideStats),
                },
                KastPercent = kastPercent,
                KastRounds = kastRounds,
                TotalRounds = roundsCount,
                TeammateTradeEfficiency = tradeEff,
                TeammateTradeAttempts = teammateTradeAttempts,
                TeammateTradesSuccess = teammateTradesSuccess,
                PostPlantRetake = new PostPlantRetakeStats
                {
                    PostPlantRoundsAlive = postPlantRoundsAlive,
                    PostPlantWins = postPlantWins,
                    PostPlantWinRatePercent = postPlantRoundsAlive > 0
                        ? Math.Round((double)postPlantWins * 100.0 / postPlantRoundsAlive, 1)
                        : 0.0,
                    UnnecessaryPostPlantDeaths = unnecessaryPostPlantDeaths,
                    RetakeAttempts = retakeAttempts,
                    RetakeWins = retakeWins,
                    RetakeWinRatePercent = retakeAttempts > 0
                        ? Math.Round((double)retakeWins * 100.0 / retakeAttempts, 1)
                        : 0.0,
                    KitPurchaseRatePercent = ctFullBuyRounds > 0
                        ? Math.Round((double)ctFullBuyWithKit * 100.0 / ctFullBuyRounds, 1)
                        : 0.0,
                    CtFullBuyRounds = ctFullBuyRounds,
                    CtFullBuyWithKit = ctFullBuyWithKit,
                },
            },
            EconomyHabits = new EconomyHabits
            {
                SoloForceBuyCount = soloForceBuyCount,
                NoKitWithExcessMoneyCount = noKitWithExcessMoneyCount,
                FailedDoomedRetakeCount = failedDoomedRetakeCount,
                EconomyMistakes = economyMistakes
                    .OrderBy(m => m.RoundNumber)
                    .ThenBy(m => m.TimeSeconds)
                    .ToList(),
            },
        };

        var medianPreAimDeg = advancedAnalytics.MechanicsBreakdown.MedianPreAimDegrees > 0
            ? advancedAnalytics.MechanicsBreakdown.MedianPreAimDegrees
            : advancedAnalytics.MechanicsBreakdown.AvgPreAimDegrees;
        var preAimSamplesCount = advancedAnalytics.MechanicsBreakdown.PreAimSamples;
        var survivedRoundsCount = completedRounds.Count(r => !r.Died);
        var survivalPct = roundsCount > 0 ? Math.Round((double)survivedRoundsCount * 100.0 / roundsCount, 1) : 0.0;

        personalAnalysis.SkillProfile.Breakdown = new SkillProfileBreakdown
        {
            Aim = new List<SkillMetricBreakdownItem>
            {
                new() { Label = "HS%", Value = $"{hsPct:F1}%", Tone = hsPct >= 50 ? "good" : hsPct >= 35 ? "warning" : "danger" },
                new() { Label = "Counter-Strafe%", Value = $"{counterStrafePct:F1}%", Tone = counterStrafePct >= 80 ? "good" : counterStrafePct >= 65 ? "warning" : "danger" },
                new() { Label = "ADR", Value = $"{adr:F1}", Tone = adr >= 85 ? "good" : adr >= 68 ? "warning" : "danger" },
                new() { Label = "Pre-Aim° (мед.)", Value = preAimSamplesCount > 0 ? $"{medianPreAimDeg:F1}°" : "—", Tone = preAimSamplesCount == 0 ? "neutral" : medianPreAimDeg < 6.0 ? "good" : medianPreAimDeg <= 11.0 ? "warning" : "danger" },
            },
            Positioning = new List<SkillMetricBreakdownItem>
            {
                new() { Label = "Виживаність%", Value = $"{survivalPct:F1}%", Tone = survivalPct >= 38 ? "good" : survivalPct >= 26 ? "warning" : "danger" },
                new() { Label = "Соло ранні смерті", Value = dryEarlyDeathCount.ToString(), Tone = dryEarlyDeathCount == 0 ? "good" : dryEarlyDeathCount <= 2 ? "warning" : "danger" },
                new() { Label = "Перепіки", Value = greedyOverpeeksCount.ToString(), Tone = greedyOverpeeksCount == 0 ? "good" : greedyOverpeeksCount <= 2 ? "warning" : "danger" },
                new() { Label = "Смерті з гранатою", Value = diedWithGrenadeInHand.ToString(), Tone = diedWithGrenadeInHand == 0 ? "good" : diedWithGrenadeInHand == 1 ? "warning" : "danger" },
            },
            Utility = new List<SkillMetricBreakdownItem>
            {
                new() { Label = "Урон гранатами", Value = $"{utilityDamage} HP", Tone = utilityDamage >= 180 ? "good" : utilityDamage >= 80 ? "warning" : "danger" },
                new() { Label = "Засліплено ворогів", Value = enemiesFlashed.ToString(), Tone = enemiesFlashed >= 8 ? "good" : enemiesFlashed >= 3 ? "warning" : "danger" },
                new() { Label = "Втрачено гранат", Value = $"{diedWithUnusedUtilityCount} шт.", Tone = diedWithUnusedUtilityCount <= 4 ? "good" : diedWithUnusedUtilityCount <= 8 ? "warning" : "danger" },
                new() { Label = "Самофлеші", Value = selfFlashCount.ToString(), Tone = selfFlashCount == 0 ? "good" : selfFlashCount <= 1 ? "warning" : "danger" },
            },
            Impact = new List<SkillMetricBreakdownItem>
            {
                new() { Label = "Open Duels", Value = $"+{openKills} / -{openDeaths}", Tone = openKills >= openDeaths ? "good" : "danger" },
                new() { Label = "Мультікіли", Value = multiKillBreakdown.Total.ToString(), Tone = multiKillBreakdown.Total >= 4 ? "good" : multiKillBreakdown.Total >= 2 ? "warning" : "danger" },
                new() { Label = "Клатчі", Value = $"{clutchesWon}/{clutchesAttempted}", Tone = clutchesWon > 0 ? "good" : clutchesAttempted == 0 ? "neutral" : "warning" },
                new() { Label = "K/D", Value = $"{kdRatio:F2}", Tone = kdRatio >= 1.15 ? "good" : kdRatio >= 0.95 ? "warning" : "danger" },
            },
            Kast = new List<SkillMetricBreakdownItem>
            {
                new() { Label = "Раундів із K/A/S/T", Value = $"{kastRounds} / {roundsCount}", Tone = kastPercent >= 72 ? "good" : kastPercent >= 60 ? "warning" : "danger" },
                new() { Label = "KAST%", Value = $"{kastPercent:F1}%", Tone = kastPercent >= 72 ? "good" : kastPercent >= 60 ? "warning" : "danger" },
                new() { Label = "Вижив у раундах", Value = $"{survivedRoundsCount} / {roundsCount}", Tone = survivalPct >= 35 ? "good" : "neutral" },
                new() { Label = "Розмінні фраги", Value = tradeKills.ToString(), Tone = tradeKills >= 3 ? "good" : "neutral" },
            },
        };

        // Build full 10-player match Scoreboard with simplified HLTV 2.0-style Rating
        var targetFinalTeamStr = FormatSide(finalSide);
        var oppFinalTeamStr = finalSide == CSTeamNumber.CounterTerrorist
            ? "T"
            : finalSide == CSTeamNumber.Terrorist
                ? "CT"
                : "Unknown";

        var scoreboardRows = new List<ScoreboardPlayerRow>();
        foreach (var sb in scoreboardBySteamId.Values)
        {
            var isTarget = sb.SteamId == targetSteamId;
            if (!isTarget && sb.RoundsPlayed == 0 && sb.Kills == 0 && sb.Deaths == 0 && sb.TotalDamage == 0)
            {
                continue;
            }

            var pRounds = isTarget ? Math.Max(roundsCount, 1) : Math.Max(sb.RoundsPlayed > 0 ? sb.RoundsPlayed : roundsCount, 1);
            var pKills = isTarget ? totalKills : sb.Kills;
            var pDeaths = isTarget ? totalDeaths : sb.Deaths;
            var pAssists = isTarget ? totalAssists : sb.Assists;
            var pDamage = isTarget ? totalDamage : sb.TotalDamage;
            var pHs = isTarget ? totalHeadshots : sb.Headshots;
            var pKastRounds = isTarget ? kastRounds : sb.KastRounds;

            var pKd = pDeaths > 0 ? Math.Round((double)pKills / pDeaths, 2) : pKills;
            var pAdr = Math.Round((double)pDamage / pRounds, 1);
            var pHsPct = pKills > 0 ? Math.Round((double)pHs * 100.0 / pKills, 1) : 0.0;
            var pKastPct = Math.Round(Math.Clamp((double)pKastRounds * 100.0 / pRounds, 0.0, 100.0), 1);

            var kpr = (double)pKills / pRounds;
            var dpr = (double)pDeaths / pRounds;
            var apr = (double)pAssists / pRounds;
            var impactVal = 2.13 * kpr + 0.42 * apr - 0.41;
            var rawRating = 0.0073 * pKastPct + 0.3591 * kpr - 0.5329 * dpr + 0.2372 * impactVal + 0.0032 * pAdr + 0.1587;
            var pRating = Math.Round(Math.Clamp(rawRating, 0.10, 3.00), 2);

            var teamGroup = isTarget || sb.SameTeamRounds >= sb.OppTeamRounds ? 0 : 1;
            var teamStr = teamGroup == 0
                ? (targetFinalTeamStr is "CT" or "T" ? targetFinalTeamStr : FormatSide(sb.LastTeam))
                : (oppFinalTeamStr is "CT" or "T" ? oppFinalTeamStr : FormatSide(sb.LastTeam));

            scoreboardRows.Add(new ScoreboardPlayerRow
            {
                SteamId = sb.SteamId.ToString(),
                Name = isTarget && !string.IsNullOrWhiteSpace(playerName) ? playerName : sb.Name,
                Team = teamStr,
                TeamGroup = teamGroup,
                Kills = pKills,
                Deaths = pDeaths,
                Assists = pAssists,
                KdRatio = pKd,
                Adr = pAdr,
                HsPercent = pHsPct,
                KastPercent = pKastPct,
                Rating = pRating,
            });
        }

        var orderedScoreboard = scoreboardRows
            .GroupBy(r => r.TeamGroup)
            .OrderBy(g => g.Key)
            .SelectMany(g => g
                .OrderByDescending(r => r.Rating)
                .ThenByDescending(r => r.Kills)
                .ThenByDescending(r => r.Adr)
                .Take(5))
            .ToList();

        return new DemoAnalysisResponse
        {
            FilePath = string.IsNullOrWhiteSpace(displayFileName) ? normalizedPath : displayFileName,
            SteamId = targetSteamId.ToString(),
            PlayerName = string.IsNullOrWhiteSpace(playerName) ? targetSteamId.ToString() : playerName,
            MapName = demo.FileHeader?.MapName ?? "Unknown",
            TotalRounds = roundsCount,
            TeamScore = teamScore,
            OpponentScore = opponentScore,
            Summary = new PlayerSummaryStats
            {
                Kills = totalKills,
                Deaths = totalDeaths,
                Assists = totalAssists,
                KdRatio = kdRatio,
                TotalDamage = totalDamage,
                Adr = adr,
                Headshots = totalHeadshots,
                HeadshotPercentage = hsPct,
                OpenKills = openKills,
                OpenDeaths = openDeaths,
                OpenDuelsWinrate = openWinrate,
                EarlyDeathsCount = earlyDeathsCount,
                AvgDeathTimeSeconds = avgDeathTime,
                EnemiesFlashed = enemiesFlashed,
                FlashAssists = flashAssists,
                UtilityDamage = utilityDamage,
                TradeKills = tradeKills,
            },
            Scoreboard = orderedScoreboard,
            TopWeapons = topWeapons,
            Rounds = roundBreakdowns,
            RadarEvents = radarEvents,
            HeatmapPoints = heatmapPoints,
            RoundReplays = roundReplays,
            PersonalAnalysis = personalAnalysis,
            TeamAnalysis = teamAnalysis,
            MatchVerdict = matchVerdict,
            AdvancedAnalytics = advancedAnalytics,
        };
    }

    private static string NormalizeWeaponGroup(string rawOrDisplayWeapon)
    {
        var w = (rawOrDisplayWeapon ?? string.Empty).Trim().ToLowerInvariant();
        if (w.StartsWith("weapon_", StringComparison.Ordinal))
        {
            w = w["weapon_".Length..];
        }

        if (w is "ak47" or "ak-47") return "AK-47";
        if (w is "m4a1" or "m4a4" or "m4a1_silencer" or "m4a1silencer" or "m4a1-s") return "M4A4 / M4A1-S";
        if (w is "awp") return "AWP";
        if (w is "deagle" or "desert eagle") return "Desert Eagle";
        if (w is "usp_silencer" or "uspsilencer" or "usp-s" or "hkp2000" or "p2000" or "glock" or "glock-18")
        {
            return "Стартові пістолети";
        }
        return "Інше";
    }

    private static SideStatBlock BuildSideStatBlock(
        string sideLabel,
        List<RoundAccumulator> allRounds,
        CSTeamNumber teamSide,
        List<DeepMistakeIncident> deepIncidents)
    {
        var sideRounds = allRounds.Where(r => r.PlayerSide == teamSide).ToList();
        var count = sideRounds.Count;
        if (count == 0)
        {
            return new SideStatBlock { Side = sideLabel };
        }

        var kills = sideRounds.Sum(r => r.Kills);
        var deaths = sideRounds.Count(r => r.Died);
        var headshots = sideRounds.Sum(r => r.Headshots);
        var damage = sideRounds.Sum(r => r.Damage);
        var openK = sideRounds.Count(r => r.IsOpenKill);
        var openD = sideRounds.Count(r => r.IsOpenDeath);
        var survived = sideRounds.Count(r => !r.Died);
        var roundNums = sideRounds.Select(r => r.RoundNumber).ToHashSet();
        var mistakes = deepIncidents.Count(i => roundNums.Contains(i.RoundNumber));

        return new SideStatBlock
        {
            Side = sideLabel,
            RoundsPlayed = count,
            Kills = kills,
            Deaths = deaths,
            Kd = deaths > 0 ? Math.Round((double)kills / deaths, 2) : kills,
            Adr = Math.Round((double)damage / count, 1),
            HsPercent = kills > 0 ? Math.Round((double)headshots * 100.0 / kills, 1) : 0.0,
            OpenDuelWinRate = (openK + openD) > 0 ? Math.Round((double)openK * 100.0 / (openK + openD), 1) : 0.0,
            SurvivalRatePercent = Math.Round((double)survived * 100.0 / count, 1),
            MistakesCount = mistakes,
        };
    }

    private static string BuildSideComparisonSummary(SideStatBlock ct, SideStatBlock t)
    {
        if (ct.RoundsPlayed == 0 && t.RoundsPlayed == 0)
        {
            return "Недостатньо раундів для порівняння сторін.";
        }
        if (ct.RoundsPlayed == 0) return $"Матч зіграно лише за сторону T (K/D {t.Kd:F2}, ADR {t.Adr:F1}).";
        if (t.RoundsPlayed == 0) return $"Матч зіграно лише за сторону CT (K/D {ct.Kd:F2}, ADR {ct.Adr:F1}).";

        var ctScore = ct.Kd * 45.0 + ct.Adr * 0.55 - ct.MistakesCount * 4.0;
        var tScore = t.Kd * 45.0 + t.Adr * 0.55 - t.MistakesCount * 4.0;
        if (Math.Abs(ctScore - tScore) < 6.0)
        {
            return $"Рівна стабільна гра за обидві сторони: CT ({ct.Kd:F2} K/D, {ct.Adr:F1} ADR) ≈ T ({t.Kd:F2} K/D, {t.Adr:F1} ADR).";
        }
        if (ctScore > tScore)
        {
            return $"Сильніша сторона — CT (K/D {ct.Kd:F2}, ADR {ct.Adr:F1} проти T K/D {t.Kd:F2}, ADR {t.Adr:F1}). За T варто підтягнути перші виходи та виживаність ({t.SurvivalRatePercent:F0}%).";
        }
        return $"Сильніша сторона — T (K/D {t.Kd:F2}, ADR {t.Adr:F1} проти CT K/D {ct.Kd:F2}, ADR {ct.Adr:F1}). За CT варто попрацювати над утриманням позицій і зменшенням помилок ({ct.MistakesCount}).";
    }

    private static string ClassifyBuyType(int roundNumber, int teamEquipmentValue)
    {
        if (roundNumber == 1 || (roundNumber == 13 && teamEquipmentValue < 6500))
        {
            return "Pistol";
        }
        if (teamEquipmentValue < 10_000)
        {
            return "Eco";
        }
        if (teamEquipmentValue < 20_000)
        {
            return "Force";
        }
        return "FullBuy";
    }

    private static string FormatSide(CSTeamNumber side) => side switch
    {
        CSTeamNumber.CounterTerrorist => "CT",
        CSTeamNumber.Terrorist => "T",
        _ => "Unknown",
    };

    private static string NormalizeActiveWeapon(CCSWeaponBase? weapon)
    {
        var className = weapon?.ServerClass.Name;
        if (string.IsNullOrWhiteSpace(className))
        {
            return string.Empty;
        }

        var cleaned = className;
        if (cleaned.StartsWith("CWeapon", StringComparison.OrdinalIgnoreCase))
        {
            cleaned = cleaned["CWeapon".Length..];
        }
        else if (cleaned.StartsWith("C", StringComparison.Ordinal) && cleaned.Length > 1 && char.IsUpper(cleaned[1]))
        {
            cleaned = cleaned[1..];
        }

        if (cleaned.Equals("AK47", StringComparison.OrdinalIgnoreCase)) return "AK-47";
        if (cleaned.Equals("DEagle", StringComparison.OrdinalIgnoreCase)) return "Desert Eagle";
        if (cleaned.Equals("Knife", StringComparison.OrdinalIgnoreCase)) return "Knife";

        return NormalizeWeaponName(cleaned);
    }

    private static string NormalizeWeaponName(string rawWeapon)
    {
        var cleaned = rawWeapon.Trim();
        if (cleaned.StartsWith("weapon_", StringComparison.OrdinalIgnoreCase))
        {
            cleaned = cleaned["weapon_".Length..];
        }

        if (WeaponDisplayNames.TryGetValue(cleaned, out var known))
        {
            return known;
        }

        if (cleaned.Contains("knife", StringComparison.OrdinalIgnoreCase)
            || cleaned.Contains("bayonet", StringComparison.OrdinalIgnoreCase))
        {
            return "Knife";
        }

        return cleaned.Replace('_', ' ').ToUpperInvariant();
    }

    private sealed class WeaponAccumulator(string displayName, string rawName)
    {
        public string DisplayName { get; } = displayName;
        public string RawName { get; } = rawName;
        public int Kills { get; set; }
        public int Headshots { get; set; }
    }

    private sealed class ScoreboardAccumulator(ulong steamId)
    {
        public ulong SteamId { get; } = steamId;
        public string Name { get; set; } = steamId.ToString();
        public CSTeamNumber LastTeam { get; set; } = CSTeamNumber.Unassigned;
        public int Kills { get; set; }
        public int Deaths { get; set; }
        public int Assists { get; set; }
        public int Headshots { get; set; }
        public int TotalDamage { get; set; }
        public int RoundsPlayed { get; set; }
        public int KastRounds { get; set; }
        public int SameTeamRounds { get; set; }
        public int OppTeamRounds { get; set; }
    }

    private sealed class TrackedProjectile
    {
        public int EntityId { get; init; }
        public required CBaseCSGrenadeProjectile Projectile { get; init; }
        public string Type { get; init; } = string.Empty;
        public double ThrowTimeSeconds { get; init; }
        public ulong ThrowerSteamId { get; set; }
        public string ThrowerName { get; set; } = "Unknown";
        public string ThrowerTeam { get; set; } = "Unknown";
        public int LastSampleTick { get; set; }
        public int LastBounceCount { get; set; }
        public bool Linked { get; set; }
        public List<GrenadeTrajectoryPoint> Trajectory { get; } = new();
        public List<GrenadeBouncePoint> Bounces { get; } = new();
    }

    private sealed class TrackedInferno
    {
        public int EntityId { get; init; }
        public CInferno? Entity { get; set; }
        public required RoundGrenadeEvent Grenade { get; init; }
        public float LastSampleGameTime { get; set; }
        public bool Completed { get; set; }
        public Dictionary<int, FireCellInfo> CellsByIndex { get; } = new();
        public HashSet<int> IgnoredIndices { get; } = new();
    }

    private sealed class PendingShooterImpacts
    {
        public ulong ShooterId { get; init; }
        public float GameTime { get; init; }
        public double TimeSeconds { get; init; }
        public string ShooterSteamId { get; init; } = string.Empty;
        public string Team { get; init; } = "Unknown";
        public string Weapon { get; init; } = string.Empty;
        public float StartX { get; init; }
        public float StartY { get; init; }
        public float StartZ { get; init; }
        public bool IsShotgun { get; init; }
        public bool IsRapidFire { get; init; }
        public List<(float X, float Y, float Z)> Impacts { get; } = new();
    }

    private sealed class RoundAccumulator
    {
        public int RoundNumber { get; set; }
        public CSTeamNumber PlayerSide { get; set; } = CSTeamNumber.Unassigned;
        public CSTeamNumber WinnerSide { get; set; } = CSTeamNumber.Unassigned;
        public float RoundStartGameTime { get; set; }
        public float? FreezeEndGameTime { get; set; }
        public float? LastSnapshotGameTime { get; set; }
        public int LastSnapshotTick { get; set; } = -1;
        public double DurationSeconds { get; set; }
        public bool HasEnded { get; set; }
        public bool Finalized { get; set; }
        public bool FirstKillOccurred { get; set; }
        public int Kills { get; set; }
        public int Assists { get; set; }
        public int Headshots { get; set; }
        public int Damage { get; set; }
        public bool Died { get; set; }
        public bool EconomyCaptured { get; set; }
        public int TeamEquipmentValue { get; set; }
        public int EnemyEquipmentValue { get; set; }
        public string BuyType { get; set; } = "FullBuy";
        public string EnemyBuyType { get; set; } = "FullBuy";
        public RoundBombState BombState { get; } = new();
        public BombDefuseAttempt? ActiveDefuseAttempt { get; set; }
        public double? FirstActionSeconds { get; set; }
        public string? FirstActionType { get; set; }
        public double? FirstKillSeconds { get; set; }
        public double? DeathSeconds { get; set; }
        public bool IsEarlyDeath { get; set; }
        public bool IsOpenKill { get; set; }
        public bool IsOpenDeath { get; set; }
        public List<string> WeaponsUsed { get; } = new();
        public List<RoundEventItem> Events { get; } = new();
        public List<ReplayFrame> Frames { get; } = new();
        public List<RoundGrenadeEvent> Grenades { get; } = new();
        public List<RoundReplayKill> ReplayKills { get; } = new();
        public List<RoundBlindEvent> BlindEvents { get; } = new();
        public List<BulletTracerEvent> BulletTracers { get; } = new();
        public List<LoadoutKeyframe> LoadoutFrames { get; } = new();
        public Dictionary<ulong, string> LastLoadoutSignatureBySteamId { get; } = new();
        public Dictionary<ulong, int> LastLoadoutFrameIndexBySteamId { get; } = new();
        public Dictionary<ulong, (string Team, string Name, bool IsAlive)> LastLoadoutMetaBySteamId { get; } = new();
        public Dictionary<ulong, int> LastMoneyBySteamId { get; } = new();
        public Dictionary<int, TrackedInferno> ActiveInfernos { get; } = new();
        public Dictionary<ulong, (float GameTime, float X, float Y, float Z, string Weapon, string Team, bool IsShotgun, bool IsRapidFire)> LastShotByPlayer { get; } = new();
        public Dictionary<ulong, float> LastRapidTracerGameTimeByShooter { get; } = new();
        public int PendingImpactsTick { get; set; } = -1;
        public Dictionary<ulong, PendingShooterImpacts> PendingTickImpacts { get; } = new();
        public List<(float GameTime, float X, float Y, float Z)> RecentEnemyFlashes { get; } = new();
        public float? LastTargetEnemyBlindGameTime { get; set; }
        public List<(double TimeSeconds, ulong VictimSteamId, CSTeamNumber VictimTeam, ulong AttackerSteamId)> RecentDeaths { get; } = new();
        public Dictionary<int, RoundGrenadeEvent> SmokesByEntityId { get; } = new();
        public Dictionary<int, RoundGrenadeEvent> InfernosByEntityId { get; } = new();
        public Dictionary<int, (RoundGrenadeEvent Inferno, float ClosedGameTime)> RecentlyDeletedInfernosByEntityId { get; } = new();
        public Dictionary<int, RoundGrenadeEvent> FlashesByEntityId { get; } = new();
        public Dictionary<ulong, RoundGrenadeEvent> LastHeByThrower { get; } = new();
        public Dictionary<int, TrackedProjectile> ActiveProjectiles { get; } = new();
        public List<TrackedProjectile> FinishedProjectiles { get; } = new();
        public bool TargetUsedCoverUtility { get; set; }
        public int ClutchEnemiesRemaining { get; set; }
        public double ClutchStartSeconds { get; set; }
        public int BestAdvantageDiff { get; set; }
        public string? BestAdvantageLabel { get; set; }
        public double BestAdvantageSeconds { get; set; }
        public (double DeathSeconds, ulong KillerSteamId, string KillerName, string TeammateName, int DistanceUnits)? PendingUntradedDeath { get; set; }
        public (double DeathSeconds, ulong KillerSteamId, string KillerName, string DisplayWeapon, float? X, float? Y, float? Z)? PendingDryEarlyDeath { get; set; }
        public (float UntilGameTime, string FlasherName, float Duration, AnalysisIncident Incident)? LastTeamFlash { get; set; }
        public (double TimeSeconds, float GameTime, string VictimName, int AliveTeam, int AliveEnemy, float? KillX, float? KillY)? LastTargetKill { get; set; }
        public List<(double RoundSec, CSTeamNumber Team, float X, float Y, float Z)> TeamUtilityEvents { get; } = new();
        public List<(float GameTime, float X, float Y, float Speed)> TargetPositionHistory { get; } = new();
        public float? LastTargetBulletFireGameTime { get; set; }
        public float? LastTargetUtilityDamageTakenGameTime { get; set; }
        public int KnifeKillsCount { get; set; }
        public bool HasNonKnifeKill { get; set; }
        public bool HasNonKnifeWeaponFire { get; set; }
        public int TotalCashSpentAllPlayers { get; set; }
        public bool WasTargetInReload { get; set; }
        public int? TargetReloadStartClip1 { get; set; }
        public string? TargetReloadWeaponClass { get; set; }
        public Dictionary<ulong, CSTeamNumber> RoundPlayerSides { get; } = new();
        public HashSet<ulong> RoundKillsBy { get; } = new();
        public HashSet<ulong> RoundAssistsBy { get; } = new();
        public HashSet<ulong> RoundDied { get; } = new();
        public HashSet<ulong> RoundTraded { get; } = new();
        public Dictionary<ulong, (double DeathSeconds, ulong KillerSteamId, CSTeamNumber VictimTeam)> RoundDeathsForKast { get; } = new();
        public List<(float GameTime, double RoundSec)> TargetGunFireTimes { get; } = new();
        public List<(float GameTime, string WeaponGroup)> TargetWeaponShots { get; } = new();
        public List<(double RoundSec, ulong VictimSteamId, int Damage)> TargetBulletDamageDealt { get; } = new();
        public List<(float GameTime, double RoundSec, ulong AttackerSteamId)> TargetBulletDamageTaken { get; } = new();
        public Dictionary<ulong, float> LastEngagementByEnemy { get; } = new();
        public (double DeathSeconds, ulong KillerSteamId)? TargetDeathForKast { get; set; }
        public bool TargetWasTraded { get; set; }
        public List<PendingTradeOpportunity> PendingMyTradeOpportunities { get; } = new();
        public bool TargetAliveAtPlant { get; set; }
        public int TargetPostPlantKills { get; set; }
        public bool CountedCtFullBuy { get; set; }
        public bool TargetHadKitOnFullBuy { get; set; }
        public int? NoKitExcessMoneyAmount { get; set; }
        public int CtKitCountAtBuy { get; set; }
        public bool TargetDidSoloForce { get; set; }
        public int SoloForceSpent { get; set; }
        public int SoloForceEcoTeammates { get; set; }
    }

    private sealed class AdvancedWeaponAccumulator(string weaponGroup)
    {
        public string WeaponGroup { get; } = weaponGroup;
        public int Kills { get; set; }
        public int Deaths { get; set; }
        public int Headshots { get; set; }
        public int Damage { get; set; }
        public int TrackedShots { get; set; }
        public int CounterStrafedShots { get; set; }
        public int TapBurstKills { get; set; }
        public int SprayKills { get; set; }
    }

    private sealed class DuelDistanceAccumulator(string label)
    {
        public string Label { get; } = label;
        public int Kills { get; set; }
        public int Deaths { get; set; }
        public int Headshots { get; set; }

        public void Reset()
        {
            Kills = 0;
            Deaths = 0;
            Headshots = 0;
        }

        public DuelDistanceBucket ToModel()
        {
            var total = Kills + Deaths;
            return new DuelDistanceBucket
            {
                Label = Label,
                Kills = Kills,
                Deaths = Deaths,
                WinRatePercent = total > 0 ? Math.Round((double)Kills * 100.0 / total, 1) : 0.0,
                HsPercent = Kills > 0 ? Math.Round((double)Headshots * 100.0 / Kills, 1) : 0.0,
            };
        }
    }

    private sealed class PendingTradeOpportunity
    {
        public ulong KillerSteamId { get; init; }
        public double DeathSeconds { get; init; }
        public bool Traded { get; set; }
    }

    private static string? FindCarriedPrimaryRifleOrSniper(CCSPlayerPawn pawn)
    {
        if (pawn.ActiveWeapon is not null && IsPrimaryRifleOrSniper(pawn.ActiveWeapon))
        {
            return NormalizeActiveWeapon(pawn.ActiveWeapon);
        }

        foreach (var w in pawn.Weapons)
        {
            if (IsPrimaryRifleOrSniper(w))
            {
                return NormalizeActiveWeapon(w);
            }
        }

        return null;
    }

    private static bool IsPrimaryRifleOrSniper(CCSWeaponBase weapon)
    {
        var className = weapon.ServerClass.Name;
        if (string.IsNullOrWhiteSpace(className)) return false;

        var cleaned = className;
        if (cleaned.StartsWith("CWeapon", StringComparison.OrdinalIgnoreCase))
        {
            cleaned = cleaned["CWeapon".Length..];
        }
        else if (cleaned.StartsWith("C", StringComparison.Ordinal) && cleaned.Length > 1 && char.IsUpper(cleaned[1]))
        {
            cleaned = cleaned[1..];
        }

        if (cleaned.Equals("M4A1Silencer", StringComparison.OrdinalIgnoreCase)) return true;
        return RifleAndSniperWeapons.Contains(cleaned);
    }

    private static List<PredictableZoneCluster> DetectPredictableZones(
        List<(string Side, int RoundNumber, double TimeSeconds, float X, float Y, float Z)> deathRecords,
        List<DeepMistakeIncident> incidents)
    {
        var clustersResult = new List<PredictableZoneCluster>();

        foreach (var side in new[] { "CT", "T" })
        {
            var sideDeaths = deathRecords.Where(d => d.Side == side).ToList();
            var rawClusters = new List<List<(string Side, int RoundNumber, double TimeSeconds, float X, float Y, float Z)>>();

            foreach (var d in sideDeaths)
            {
                List<(string Side, int RoundNumber, double TimeSeconds, float X, float Y, float Z)>? matched = null;
                var bestDist = double.MaxValue;

                foreach (var cluster in rawClusters)
                {
                    var cx = cluster.Average(p => (double)p.X);
                    var cy = cluster.Average(p => (double)p.Y);
                    var cz = (float)cluster.Average(p => (double)p.Z);
                    var dist = Math.Sqrt(Math.Pow(d.X - cx, 2) + Math.Pow(d.Y - cy, 2));
                    if (dist <= PredictableClusterRadiusUnits
                        && MathF.Abs(d.Z - cz) <= MaxSameFloorDeltaZ
                        && dist < bestDist)
                    {
                        bestDist = dist;
                        matched = cluster;
                    }
                }

                if (matched is not null)
                {
                    matched.Add(d);
                }
                else
                {
                    rawClusters.Add(new List<(string, int, double, float, float, float)> { d });
                }
            }

            foreach (var cluster in rawClusters.Where(c => c.Count >= 3).OrderByDescending(c => c.Count))
            {
                var cx = MathF.Round((float)cluster.Average(p => p.X), 1);
                var cy = MathF.Round((float)cluster.Average(p => p.Y), 1);
                var cz = MathF.Round((float)cluster.Average(p => p.Z), 0);
                var rounds = cluster.Select(p => p.RoundNumber).Distinct().OrderBy(r => r).ToList();
                var lastPoint = cluster[^1];
                var summary = $"За {side} ти загинув {cluster.Count} рази в одній зоні (раунди {string.Join(", ", rounds.Select(r => $"R{r}"))}) — суперники легко читали твою позицію.";

                clustersResult.Add(new PredictableZoneCluster
                {
                    Side = side,
                    DeathCount = cluster.Count,
                    RoundNumbers = rounds,
                    CenterX = cx,
                    CenterY = cy,
                    Summary = summary,
                });

                incidents.Add(new DeepMistakeIncident
                {
                    Id = $"predictable-{side.ToLowerInvariant()}-{clustersResult.Count}",
                    RoundNumber = lastPoint.RoundNumber,
                    TimeSeconds = lastPoint.TimeSeconds,
                    Category = "PredictablePosition",
                    Severity = "high",
                    Title = $"Передбачувана позиція за {side} ({cluster.Count} смерті в зоні)",
                    Details = summary,
                    X = cx,
                    Y = cy,
                    Z = cz,
                });
            }
        }

        return clustersResult;
    }

    private static List<string> BuildTrainingPlan(PersonalAnalysis personal, DeepMistakeAnalysis deep)
    {
        var weightedTips = new List<(int Priority, string Tip)>();

        if (deep.LostFirstShotDuelsCount > 0)
        {
            weightedTips.Add((deep.LostFirstShotDuelsCount * 3,
                $"Контроль спрею та доведення ({deep.LostFirstShotDuelsCount} програних перестрілок, де ти стріляв першим): 15 хв на Recoil Master (AK-47 / M4) + Deathmatch із фокусом на перші 5–7 куль."));
        }

        if (deep.BackstabDeathsCount > 0)
        {
            weightedTips.Add((deep.BackstabDeathsCount * 3,
                $"Мінімапа та таймінги флангів ({deep.BackstabDeathsCount} смертей у спину >100°): привчи себе перевіряти радар після кожного контакту й не відвертатися від відкритого кута без інфи."));
        }

        if (deep.GreedyOverpeeksCount > 0)
        {
            weightedTips.Add((deep.GreedyOverpeeksCount * 3,
                $"Дисципліна «1 фраг і відхід» ({deep.GreedyOverpeeksCount} жадібних перепіків <3с): після першого кілу за CT або в перевазі одразу міняй кут або відкочуйся під тіммейта."));
        }

        if (deep.AntiEcoDeathsCount > 0)
        {
            weightedTips.Add((deep.AntiEcoDeathsCount * 3,
                $"Анти-еко позиціонування ({deep.AntiEcoDeathsCount} відданих девайсів пістолетам/SMG): проти еко тримай дальні лінії, не підходь впритул до смоків і кидай молік/HE перед контактом."));
        }

        if (deep.PredictablePositionsCount > 0)
        {
            weightedTips.Add((deep.PredictablePositionsCount * 4,
                $"Варіативність позицій ({deep.PredictablePositionsCount} «прочитаних» зон із 3+ смертями): чергуй 2–3 різні позиції на пленті (оф-енгл, пасивна гра, агресія під флешку)."));
        }

        if (personal.TotalTrackedShots >= 15 && personal.CounterStrafeAccuracyPercent < 75.0)
        {
            weightedTips.Add((4,
                $"Контр-стрейф ({personal.CounterStrafeAccuracyPercent:F1}%, {personal.RunningShots} пострілів на бігу): 10 хв розминки A-D-постріл на Aim Botz або Refrag Prefire до повної зупинки перед першою кулею."));
        }

        if (personal.DiedWithGrenadeInHand > 0 || personal.DiedWhileReloading > 0 || personal.DryEarlyDeathCount >= 2)
        {
            weightedTips.Add((3,
                $"Таймінг гранат і перезарядки (граната в руках: {personal.DiedWithGrenadeInHand}, перезарядка: {personal.DiedWhileReloading}, сухі <25с: {personal.DryEarlyDeathCount}): діставай гранати лише за стіною й не перезаряджайся з 12+ патронами в магазині."));
        }

        if (deep.AvgTimeToDamageMs >= 420)
        {
            weightedTips.Add((2,
                $"Прискорення першого контакту (Avg TTD {deep.AvgTimeToDamageMs:F0} мс): попрацюй над розміщенням прицілу на рівні голови (Crosshair Placement) на Prefire-картах, щоб збити TTD нижче 350 мс."));
        }

        var selected = weightedTips
            .OrderByDescending(x => x.Priority)
            .Select(x => x.Tip)
            .Take(5)
            .ToList();

        while (selected.Count < 3)
        {
            if (selected.Count == 0)
                selected.Add("Сильний матч без явних системних провалів — закріплюй форму через 15 хв DM + розбір 2–3 ключових клатч-раундів на 2D-радарі.");
            else if (selected.Count == 1)
                selected.Add("Потренуй поп-флешки для виходу на перші дуелі на цій карті, щоб підвищити Open Duels Winrate та зменшити ризик сухих контактів.");
            else
                selected.Add("Переглянь на 2D-радарі раунди, де ти виживав до кінця, — зверни увагу на таймінги ротацій та розмінів із тіммейтами.");
        }

        return selected;
    }

    private static double GetCounterStrafeMaxSpeed(string rawWeapon, bool isScoped)
    {
        var w = (rawWeapon ?? string.Empty).Trim().ToLowerInvariant();
        if (w.StartsWith("weapon_", StringComparison.Ordinal))
        {
            w = w["weapon_".Length..];
        }

        // CS2 ~34% of active weapon MaxSpeed (scoped vs unscoped accounted for)
        return w switch
        {
            "ak47" => 73.0,
            "m4a1" or "m4a1_silencer" or "m4a1silencer" => 76.5,
            "galilar" => 73.0,
            "famas" => 74.8,
            "aug" => isScoped ? 51.0 : 74.8,
            "sg556" => isScoped ? 51.0 : 71.4,
            "awp" => isScoped ? 34.0 : 68.0,
            "ssg08" => 78.2,
            "g3sg1" or "scar20" => isScoped ? 40.8 : 73.1,
            "deagle" or "revolver" => 78.0,
            "usp_silencer" or "uspsilencer" or "hkp2000" or "glock" or "p250" or "fiveseven" or "tec9" or "cz75a" or "elite" => 82.0,
            _ => PistolWeapons.Contains(w) ? 82.0 : 75.0,
        };
    }

    private static double ComputeMedian(List<double> values)
    {
        if (values.Count == 0) return 0.0;
        var sorted = values.OrderBy(v => v).ToList();
        var mid = sorted.Count / 2;
        return sorted.Count % 2 == 1
            ? sorted[mid]
            : (sorted[mid - 1] + sorted[mid]) / 2.0;
    }

    private static bool IsHalfEndOrMatchPointRound(int roundNumber, int oppWinsSoFar)
    {
        // Last round of regulation halves (R12, R24) or MR3 overtime half-ends (R27, R30, R33...)
        if (roundNumber == 12 || roundNumber == 24) return true;
        if (roundNumber >= 25 && (roundNumber - 24) % 3 == 0) return true;

        // Opponent match point in MR12 regulation (opponent at 12 wins)
        if (roundNumber <= 24 && oppWinsSoFar >= 12) return true;

        // Opponent match point in MR3 overtime blocks (R25-30 win target 16, R31-36 win target 19, etc.)
        if (roundNumber >= 25)
        {
            var otBlockIndex = (roundNumber - 25) / 6;
            var otWinTarget = 16 + otBlockIndex * 3;
            if (oppWinsSoFar >= otWinTarget - 1) return true;
        }

        return false;
    }

    private static int GetWeaponMaxClip(CCSWeaponBase weapon)
    {
        var label = NormalizeActiveWeapon(weapon);
        return label switch
        {
            "AK-47" or "M4A4" or "AUG" or "SG 553" or "MP9" or "MAC-10" or "MP7" or "MP5-SD" or "Dual Berettas" => 30,
            "M4A1-S" or "Glock-18" or "Five-SeveN" or "G3SG1" or "SCAR-20" => 20,
            "FAMAS" or "UMP-45" => 25,
            "Galil AR" => 35,
            "AWP" or "MAG-7" => 5,
            "SSG 08" => 10,
            "Desert Eagle" or "XM1014" or "Sawed-Off" => 7,
            "R8 Revolver" or "Nova" => 8,
            "USP-S" or "CZ75-Auto" => 12,
            "P2000" or "P250" => 13,
            "Tec-9" => 18,
            "P90" => 50,
            "PP-Bizon" => 64,
            "M249" => 100,
            "Negev" => 150,
            _ => 0,
        };
    }

    private static bool IsGrenadeWeapon(CCSWeaponBase weapon)
    {
        var name = weapon.ServerClass.Name;
        return name.Contains("SmokeGrenade", StringComparison.OrdinalIgnoreCase)
            || name.Contains("Flashbang", StringComparison.OrdinalIgnoreCase)
            || name.Contains("HEGrenade", StringComparison.OrdinalIgnoreCase)
            || name.Contains("Molotov", StringComparison.OrdinalIgnoreCase)
            || name.Contains("Incendiary", StringComparison.OrdinalIgnoreCase)
            || name.Contains("Decoy", StringComparison.OrdinalIgnoreCase);
    }

    private static int GetGrenadePrice(CCSWeaponBase weapon)
    {
        var name = weapon.ServerClass.Name;
        if (name.Contains("SmokeGrenade", StringComparison.OrdinalIgnoreCase)) return 300;
        if (name.Contains("Flashbang", StringComparison.OrdinalIgnoreCase)) return 200;
        if (name.Contains("HEGrenade", StringComparison.OrdinalIgnoreCase)) return 300;
        if (name.Contains("Incendiary", StringComparison.OrdinalIgnoreCase)) return 500;
        if (name.Contains("Molotov", StringComparison.OrdinalIgnoreCase)) return 400;
        if (name.Contains("Decoy", StringComparison.OrdinalIgnoreCase)) return 50;
        return 0;
    }

    private static MatchVerdict BuildMatchVerdict(
        PersonalAnalysis personal,
        TeamAnalysis team,
        double adr,
        int openKills,
        int openDeaths)
    {
        var personalTips = new List<string>();
        var teamIssues = new List<string>();

        if (personal.TotalTrackedShots >= 15 && personal.CounterStrafeAccuracyPercent < 72.0)
        {
            personalTips.Add($"Підтягни контр-стрейф: лише {personal.CounterStrafeAccuracyPercent:F1}% пострілів зроблено на зупинці ({personal.RunningShots} пострілів на бігу).");
        }

        if (personal.DryEarlyDeathCount >= 2)
        {
            personalTips.Add($"Забагато ранніх «сухих» смертей до 25с ({personal.DryEarlyDeathCount} разів) — виходь на перші дуелі під флешку або смок.");
        }

        if (personal.DiedWithGrenadeInHand > 0 || personal.DiedWhileReloading > 0)
        {
            personalTips.Add($"Таймінг рук підвів: {personal.DiedWithGrenadeInHand} смертей із гранатою в руках і {personal.DiedWhileReloading} — під час перезарядки.");
        }

        if (personal.UnusedUtilityTotalValue >= 1800)
        {
            personalTips.Add($"Ти помер із невикористаними гранатами на ${personal.UnusedUtilityTotalValue} ({personal.DiedWithUnusedUtilityCount} шт.) — активніше витрачай utility на захисті/заходах.");
        }

        if (personalTips.Count == 0)
        {
            personalTips.Add($"Солідний індивідуальний перформанс: {adr:F1} ADR, {personal.CounterStrafeAccuracyPercent:F1}% контр-стрейфу та {personal.MultiKillRounds.Total} мультікіл-раундів.");
        }

        if (team.UntradedDeathsNearTeammate > 0)
        {
            teamIssues.Add($"Команда не розміняла тебе {team.UntradedDeathsNearTeammate} раз(и), хоча живий тіммейт був у межах 750 юнітів.");
        }

        if (team.ThrownAdvantageRoundsCount > 0)
        {
            teamIssues.Add($"Злито {team.ThrownAdvantageRoundsCount} раунд(и) із чисельною перевагою (5v3 / 4v2 / після Open Kill) — команді бракує дисципліни в пост-пленті та розмінах.");
        }

        if (team.TeamFlashedCount >= 2 || team.DiedWhileTeamFlashedCount > 0)
        {
            var fatalNote = team.DiedWhileTeamFlashedCount > 0
                ? $" (із них {team.DiedWhileTeamFlashedCount} призвели до твоєї смерті)"
                : string.Empty;
            teamIssues.Add($"Тіммейти засліпили тебе {team.TeamFlashedCount} раз(и) на {team.TeamFlashedTotalSeconds:F1}с{fatalNote}.");
        }

        if (team.TeamDamageReceived >= 40 || team.TeamKillsReceived > 0)
        {
            teamIssues.Add($"Отримано {team.TeamDamageReceived} HP френдлі-фаєру від своїх{(team.TeamKillsReceived > 0 ? $" та {team.TeamKillsReceived} тімкіл" : string.Empty)}.");
        }

        if (teamIssues.Count == 0)
        {
            teamIssues.Add(openKills >= openDeaths
                ? "Команда грала доволі злагоджено: критичних провалів із розмінами, тім-флешами чи зливами переваги не зафіксовано."
                : "Серйозних тім-фейлів не виявлено, але команді варто краще підтримувати твої перші виходи флешками.");
        }

        return new MatchVerdict
        {
            PersonalImprovements = personalTips.Take(3).ToList(),
            TeamShortcomings = teamIssues.Take(3).ToList(),
        };
    }

    private static List<FireCellInfo> BuildFallbackFireCells(float centerX, float centerY, float centerZ, double detonateSec, double endSec)
    {
        var cells = new List<FireCellInfo>(7);
        var clampedEnd = Math.Round(Math.Max(endSec, detonateSec + 1.5), 2);
        var rz = MathF.Round(centerZ, 0);

        cells.Add(new FireCellInfo
        {
            X = MathF.Round(centerX, 1),
            Y = MathF.Round(centerY, 1),
            Z = rz,
            IgniteTimeSeconds = Math.Round(detonateSec, 2),
            ExtinguishTimeSeconds = clampedEnd,
        });

        // Deterministic organic spread seed from detonation coords
        var seedAngle = ((Math.Abs(centerX * 13.7 + centerY * 7.3)) % 6.28318);
        var ringOffsets = new (double Delay, float Dist, double AngleOffset)[]
        {
            (0.22, 34f, 0.0),
            (0.42, 42f, 1.05),
            (0.64, 48f, 2.15),
            (0.86, 54f, 3.22),
            (1.08, 46f, 4.30),
            (1.30, 58f, 5.32),
        };

        foreach (var (delay, dist, angleOff) in ringOffsets)
        {
            var ignite = Math.Round(detonateSec + delay, 2);
            if (ignite >= clampedEnd - 0.15)
            {
                break;
            }
            var angle = seedAngle + angleOff;
            cells.Add(new FireCellInfo
            {
                X = MathF.Round(centerX + (float)(Math.Cos(angle) * dist), 1),
                Y = MathF.Round(centerY + (float)(Math.Sin(angle) * dist), 1),
                Z = rz,
                IgniteTimeSeconds = ignite,
                ExtinguishTimeSeconds = clampedEnd,
            });
        }

        return cells;
    }

    private static (string Name, string Category) ClassifyWeaponItem(CCSWeaponBase? weapon)
    {
        if (weapon is null)
        {
            return (string.Empty, string.Empty);
        }

        if (weapon is CC4)
        {
            return ("C4", "c4");
        }

        // Source 2 EconItem disambiguation for weapons that may share a base ServerClass
        var defIndex = weapon.EconItem?.ItemDefinitionIndex ?? 0;
        switch (defIndex)
        {
            case 60: return ("M4A1-S", "primary");
            case 61: return ("USP-S", "secondary");
            case 63: return ("CZ75", "secondary");
            case 64: return ("R8", "secondary");
            case 23: return ("MP5-SD", "primary");
            case 31: return ("Zeus", "taser");
        }

        var className = weapon.ServerClass.Name;
        if (string.IsNullOrWhiteSpace(className))
        {
            return (string.Empty, string.Empty);
        }

        if (className.Contains("C4", StringComparison.OrdinalIgnoreCase))
        {
            return ("C4", "c4");
        }

        if (className.Contains("Knife", StringComparison.OrdinalIgnoreCase)
            || className.Contains("Bayonet", StringComparison.OrdinalIgnoreCase))
        {
            return ("Knife", "knife");
        }

        if (className.Contains("SmokeGrenade", StringComparison.OrdinalIgnoreCase))
        {
            return ("Smoke", "grenade");
        }
        if (className.Contains("Flashbang", StringComparison.OrdinalIgnoreCase))
        {
            return ("Flash", "grenade");
        }
        if (className.Contains("HEGrenade", StringComparison.OrdinalIgnoreCase))
        {
            return ("HE", "grenade");
        }
        if (className.Contains("Incendiary", StringComparison.OrdinalIgnoreCase)
            || className.Contains("IncGrenade", StringComparison.OrdinalIgnoreCase))
        {
            return ("Incendiary", "grenade");
        }
        if (className.Contains("Molotov", StringComparison.OrdinalIgnoreCase))
        {
            return ("Molotov", "grenade");
        }
        if (className.Contains("Decoy", StringComparison.OrdinalIgnoreCase))
        {
            return ("Decoy", "grenade");
        }

        var cleaned = className;
        if (cleaned.StartsWith("CWeapon", StringComparison.OrdinalIgnoreCase))
        {
            cleaned = cleaned["CWeapon".Length..];
        }
        else if (cleaned.StartsWith("C", StringComparison.Ordinal) && cleaned.Length > 1 && char.IsUpper(cleaned[1]))
        {
            cleaned = cleaned[1..];
        }

        if (cleaned.Equals("Taser", StringComparison.OrdinalIgnoreCase))
        {
            return ("Zeus", "taser");
        }

        if (cleaned.Equals("DEagle", StringComparison.OrdinalIgnoreCase))
        {
            return ("Deagle", "secondary");
        }

        if (PistolWeapons.Contains(cleaned))
        {
            var pistolDisplay = NormalizeWeaponName(cleaned);
            var shortPistol = pistolDisplay switch
            {
                "Desert Eagle" => "Deagle",
                "Dual Berettas" => "Dualies",
                "R8 Revolver" => "R8",
                "CZ75-Auto" => "CZ75",
                _ => pistolDisplay,
            };
            return (shortPistol, "secondary");
        }

        var display = NormalizeActiveWeapon(weapon);
        var shortPrimary = display switch
        {
            "Desert Eagle" => "Deagle",
            "Galil AR" => "Galil",
            _ => display,
        };
        return (shortPrimary, "primary");
    }

    private static bool IsRapidFireWeaponName(string weaponDisplayName) => weaponDisplayName switch
    {
        "MP9" or "MAC-10" or "MP7" or "MP5-SD" or "UMP-45" or "P90" or "PP-Bizon" or "M249" or "Negev" => true,
        _ => false,
    };
}
