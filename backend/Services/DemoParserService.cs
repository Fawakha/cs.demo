using CS2DemoPulse.Api.Models;
using DemoFile;
using DemoFile.Game.Cs;

namespace CS2DemoPulse.Api.Services;

public sealed class DemoParserService
{
    private const double EarlyDeathThresholdSeconds = 25.0;
    private const double TradeWindowSeconds = 4.0;
    private const float SnapshotIntervalSeconds = 0.25f;
    private const int GrenadeSampleTickInterval = 4;
    private const float MinBlindDurationSeconds = 0.4f;
    private const ulong MinValidSteamId64 = 76561197960265728UL;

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
            FileShare.Read,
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

        var weaponAccumulator = new Dictionary<string, WeaponAccumulator>(StringComparer.OrdinalIgnoreCase);
        var completedRounds = new List<RoundAccumulator>();
        var radarEvents = new List<RadarEvent>();
        var blindUntilBySteamId = new Dictionary<ulong, float>();
        var pendingMolotovThrowers = new Queue<(float GameTime, ulong SteamId, string Name, string Team)>();
        RoundAccumulator? currentRound = null;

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
            weaponAccumulator.Clear();
            completedRounds.Clear();
            radarEvents.Clear();
            blindUntilBySteamId.Clear();
            pendingMolotovThrowers.Clear();
            currentRound = null;
        }

        CCSPlayerController? FindTargetController()
        {
            foreach (var p in demo.PlayersIncludingDisconnected)
            {
                if (p.SteamID == targetSteamId)
                {
                    return p;
                }
            }
            return null;
        }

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

        void AppendTrajectoryPoint(TrackedProjectile tracked, double timeSec, float x, float y, bool force = false)
        {
            var rx = MathF.Round(x, 1);
            var ry = MathF.Round(y, 1);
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
                    });
                    AppendTrajectoryPoint(tracked, sec, pos.X, pos.Y, force: true);
                    tracked.LastSampleTick = tick;
                    continue;
                }

                if (tick - tracked.LastSampleTick >= GrenadeSampleTickInterval)
                {
                    AppendTrajectoryPoint(tracked, sec, pos.X, pos.Y);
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

        void AttachTrajectoryToGrenade(RoundGrenadeEvent grenade, TrackedProjectile? tracked, double detSeconds, float detX, float detY)
        {
            if (tracked is not null)
            {
                grenade.ThrowTimeSeconds = Math.Round(tracked.ThrowTimeSeconds, 2);
                grenade.Trajectory.AddRange(tracked.Trajectory);
                grenade.Bounces.AddRange(tracked.Bounces);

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
            }
        }

        void CaptureReplaySnapshot(RoundAccumulator round, bool force = false)
        {
            if (round.Finalized || !round.FreezeEndGameTime.HasValue)
            {
                return;
            }

            var now = demo.CurrentGameTime.Value;
            if (!force && round.LastSnapshotGameTime.HasValue && (now - round.LastSnapshotGameTime.Value) < SnapshotIntervalSeconds)
            {
                return;
            }

            var timeSec = Math.Round(Math.Max(0.0, now - round.FreezeEndGameTime.Value), 2);
            var players = new List<ReplayPlayerState>(10);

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

                var origin = pawn.Origin;
                var isFlashed = blindUntilBySteamId.TryGetValue(controller.SteamID, out var blindUntil)
                    && now < blindUntil;

                players.Add(new ReplayPlayerState
                {
                    SteamId = controller.SteamID.ToString(),
                    Name = string.IsNullOrWhiteSpace(controller.PlayerName)
                        ? controller.SteamID.ToString()
                        : controller.PlayerName,
                    Team = FormatSide(controller.CSTeamNum),
                    X = MathF.Round(origin.X, 0),
                    Y = MathF.Round(origin.Y, 0),
                    Yaw = MathF.Round(pawn.EyeAngles.Yaw, 1),
                    Hp = pawn.Health,
                    IsAlive = true,
                    ActiveWeapon = NormalizeActiveWeapon(pawn.ActiveWeapon),
                    IsFlashed = isFlashed,
                });
            }

            round.Frames.Add(new ReplayFrame
            {
                TimeSeconds = timeSec,
                Players = players,
            });
            round.LastSnapshotGameTime = now;
            if (timeSec > round.DurationSeconds)
            {
                round.DurationSeconds = timeSec;
            }
        }

        void FinalizeCurrentRound()
        {
            if (currentRound is null || currentRound.Finalized)
            {
                return;
            }

            CaptureReplaySnapshot(currentRound, force: true);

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
                if (g.EndTimeSeconds <= g.DetonateTimeSeconds)
                {
                    g.EndTimeSeconds = g.Type switch
                    {
                        "Smoke" => Math.Round(Math.Min(g.DetonateTimeSeconds + 20.0, roundEndCap + 2.0), 1),
                        "Molotov" => Math.Round(Math.Min(g.DetonateTimeSeconds + 7.0, roundEndCap + 2.0), 1),
                        "Flash" => Math.Round(g.DetonateTimeSeconds + 1.5, 1),
                        _ => Math.Round(g.DetonateTimeSeconds + 1.0, 1),
                    };
                }
                g.StartSeconds = g.DetonateTimeSeconds;
                g.EndSeconds = g.EndTimeSeconds;
            }

            currentRound.Finalized = true;
            completedRounds.Add(currentRound);
            currentRound = null;
            blindUntilBySteamId.Clear();
            pendingMolotovThrowers.Clear();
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
                AppendTrajectoryPoint(tracked, sec, pos.X, pos.Y, force: true);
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
                    AppendTrajectoryPoint(tracked, GetSecondsSinceFreezeEnd(currentRound), pos.X, pos.Y);
                }
                currentRound.FinishedProjectiles.Add(tracked);
            }
        };

        demo.Source1GameEvents.RoundAnnounceMatchStart += _ =>
        {
            matchLive = true;
            ResetMatchState();
            StartNewRound();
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
                && currentRound.Events.Count == 0
                && currentRound.Damage == 0
                && completedRounds.Count == 0)
            {
                currentRound.RoundStartGameTime = demo.CurrentGameTime.Value;
                if (lastKnownSide is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist)
                {
                    currentRound.PlayerSide = lastKnownSide;
                }
                return;
            }

            if (currentRound is not null)
            {
                FinalizeCurrentRound();
            }

            StartNewRound();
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

            CaptureReplaySnapshot(currentRound, force: true);
        };

        demo.Source1GameEvents.GrenadeThrown += e =>
        {
            if (!IsLivePlay() || e.Player is null)
            {
                return;
            }

            if (e.Weapon.Contains("molotov", StringComparison.OrdinalIgnoreCase)
                || e.Weapon.Contains("incgrenade", StringComparison.OrdinalIgnoreCase))
            {
                pendingMolotovThrowers.Enqueue((
                    demo.CurrentGameTime.Value,
                    e.Player.SteamID,
                    e.Player.PlayerName ?? e.Player.SteamID.ToString(),
                    FormatSide(e.Player.CSTeamNum)));
            }
        };

        demo.Source1GameEvents.SmokegrenadeDetonate += e =>
        {
            if (!IsLivePlay())
            {
                return;
            }

            currentRound ??= StartNewRound();
            var seconds = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 1);
            var thrower = e.Player;
            var throwerId = thrower?.SteamID ?? 0UL;
            var endSec = Math.Round(seconds + 20.0, 1);

            var grenade = new RoundGrenadeEvent
            {
                Id = $"r{currentRound.RoundNumber}-g{currentRound.Grenades.Count + 1}",
                Type = "Smoke",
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

            var tracked = MatchProjectileForDetonation(currentRound, e.Entityid, "Smoke", throwerId, e.X, e.Y, seconds);
            AttachTrajectoryToGrenade(grenade, tracked, seconds, e.X, e.Y);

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
                var seconds = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 1);
                if (seconds > smoke.DetonateTimeSeconds)
                {
                    smoke.EndTimeSeconds = seconds;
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
            var seconds = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 1);
            var now = demo.CurrentGameTime.Value;

            ulong throwerId = 0UL;
            var throwerName = "Unknown";
            var throwerTeam = "Unknown";

            if (e.Entityid > 0)
            {
                var infernoEntity = demo.GetEntityByIndex<CInferno>(new CEntityIndex((uint)e.Entityid));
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

            while (pendingMolotovThrowers.Count > 0 && (now - pendingMolotovThrowers.Peek().GameTime) > 7.5f)
            {
                pendingMolotovThrowers.Dequeue();
            }

            if (throwerId == 0UL && pendingMolotovThrowers.Count > 0)
            {
                var pending = pendingMolotovThrowers.Dequeue();
                throwerId = pending.SteamId;
                throwerName = pending.Name;
                throwerTeam = pending.Team;
            }

            var endSec = Math.Round(seconds + 7.0, 1);
            var grenade = new RoundGrenadeEvent
            {
                Id = $"r{currentRound.RoundNumber}-g{currentRound.Grenades.Count + 1}",
                Type = "Molotov",
                X = MathF.Round(e.X, 1),
                Y = MathF.Round(e.Y, 1),
                DetonateTimeSeconds = seconds,
                EndTimeSeconds = endSec,
                StartSeconds = seconds,
                EndSeconds = endSec,
                ThrowerSteamId = throwerId > 0 ? throwerId.ToString() : string.Empty,
                ThrowerName = throwerName,
                ThrowerTeam = throwerTeam,
                IsTargetPlayer = throwerId == targetSteamId,
            };

            var tracked = MatchProjectileForDetonation(currentRound, 0, "Molotov", throwerId, e.X, e.Y, seconds);
            AttachTrajectoryToGrenade(grenade, tracked, seconds, e.X, e.Y);

            currentRound.Grenades.Add(grenade);
            currentRound.InfernosByEntityId[e.Entityid] = grenade;
        };

        void EndInferno(int entityId)
        {
            if (!IsLivePlay() || currentRound is null)
            {
                return;
            }

            if (currentRound.InfernosByEntityId.TryGetValue(entityId, out var inferno))
            {
                var seconds = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 1);
                if (seconds > inferno.DetonateTimeSeconds)
                {
                    inferno.EndTimeSeconds = seconds;
                    inferno.EndSeconds = seconds;
                }
            }
        }

        demo.Source1GameEvents.InfernoExpire += e => EndInferno(e.Entityid);
        demo.Source1GameEvents.InfernoExtinguish += e => EndInferno(e.Entityid);

        demo.Source1GameEvents.FlashbangDetonate += e =>
        {
            if (!IsLivePlay())
            {
                return;
            }

            currentRound ??= StartNewRound();
            var seconds = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 1);
            var thrower = e.Player;
            var throwerId = thrower?.SteamID ?? 0UL;
            var endSec = Math.Round(seconds + 1.5, 1);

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
            AttachTrajectoryToGrenade(grenade, tracked, seconds, e.X, e.Y);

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
            if (victim is null || e.BlindDuration <= 0f)
            {
                return;
            }

            var blindUntil = demo.CurrentGameTime.Value + e.BlindDuration;
            if (!blindUntilBySteamId.TryGetValue(victim.SteamID, out var existing) || blindUntil > existing)
            {
                blindUntilBySteamId[victim.SteamID] = blindUntil;
            }

            if (attacker is null
                || attacker.SteamID == victim.SteamID
                || attacker.CSTeamNum == victim.CSTeamNum
                || e.BlindDuration < MinBlindDurationSeconds)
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
                    Duration = Math.Round(e.BlindDuration, 2),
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
            var seconds = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 1);
            var thrower = e.Player;
            var throwerId = thrower?.SteamID ?? 0UL;
            var endSec = Math.Round(seconds + 1.0, 1);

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
            AttachTrajectoryToGrenade(grenade, tracked, seconds, e.X, e.Y);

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

            if (attacker.SteamID == victim.SteamID || attacker.CSTeamNum == victim.CSTeamNum)
            {
                return;
            }

            var dmg = Math.Clamp(e.DmgHealth, 0, 100);
            if (dmg <= 0)
            {
                return;
            }

            currentRound ??= StartNewRound();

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

            if (attacker.SteamID == targetSteamId)
            {
                totalDamage += dmg;
                currentRound.Damage += dmg;
                if (isHe || isMolotov)
                {
                    utilityDamage += dmg;
                }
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

            var seconds = Math.Round(GetSecondsSinceFreezeEnd(currentRound), 1);
            var rawWeapon = string.IsNullOrWhiteSpace(e.Weapon) ? "unknown" : e.Weapon;
            var displayWeapon = NormalizeWeaponName(rawWeapon);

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

            if (victim is not null)
            {
                currentRound.ReplayKills.Add(new RoundReplayKill
                {
                    TimeSeconds = seconds,
                    AttackerSteamId = attacker?.SteamID.ToString() ?? string.Empty,
                    AttackerName = attacker?.PlayerName ?? "World",
                    AttackerTeam = attacker is not null ? FormatSide(attacker.CSTeamNum) : "Unknown",
                    AttackerX = attackerOrigin is not null ? MathF.Round(attackerOrigin.Value.X, 1) : null,
                    AttackerY = attackerOrigin is not null ? MathF.Round(attackerOrigin.Value.Y, 1) : null,
                    VictimSteamId = victim.SteamID.ToString(),
                    VictimName = victim.PlayerName ?? victim.SteamID.ToString(),
                    VictimTeam = FormatSide(victim.CSTeamNum),
                    VictimX = victimOrigin is not null ? MathF.Round(victimOrigin.Value.X, 1) : null,
                    VictimY = victimOrigin is not null ? MathF.Round(victimOrigin.Value.Y, 1) : null,
                    Weapon = displayWeapon,
                    IsHeadshot = e.Headshot,
                    IsTrade = isTradeKill,
                    IsFlashAssisted = e.Assistedflash,
                });
            }

            if (isEnemyKill && attacker!.SteamID == targetSteamId)
            {
                totalKills++;
                currentRound.Kills++;

                if (e.Headshot)
                {
                    totalHeadshots++;
                }

                if (isTradeKill)
                {
                    tradeKills++;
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
                        VictimX = victimOrigin is not null ? MathF.Round(victimOrigin.Value.X, 1) : null,
                        VictimY = victimOrigin is not null ? MathF.Round(victimOrigin.Value.Y, 1) : null,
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
                var isEarlyDeath = seconds < EarlyDeathThresholdSeconds;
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
                        VictimX = victimOrigin is not null ? MathF.Round(victimOrigin.Value.X, 1) : null,
                        VictimY = victimOrigin is not null ? MathF.Round(victimOrigin.Value.Y, 1) : null,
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
            FileShare.Read,
            bufferSize: 1024 * 64,
            useAsync: true))
        {
            var reader = DemoFileReader.Create(demo, fileStream);
            await reader.StartReadingAsync(cancellationToken);
            while (await reader.MoveNextAsync(cancellationToken))
            {
                if (currentRound is not null && IsLivePlay())
                {
                    SampleActiveProjectiles(currentRound);
                    CaptureReplaySnapshot(currentRound);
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

            roundBreakdowns.Add(new RoundBreakdown
            {
                RoundNumber = r.RoundNumber,
                PlayerSide = playerSideStr,
                Result = result,
                WinnerSide = winnerSideStr,
                Kills = r.Kills,
                Assists = r.Assists,
                Damage = r.Damage,
                Died = r.Died,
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

            roundReplays.Add(new RoundReplayData
            {
                RoundNumber = r.RoundNumber,
                DurationSeconds = Math.Round(Math.Max(duration, 10.0), 1),
                PlayerSide = playerSideStr,
                Result = result,
                WinnerSide = winnerSideStr,
                Frames = r.Frames,
                Grenades = r.Grenades,
                Kills = r.ReplayKills,
            });
        }

        int teamScore;
        int opponentScore;
        if (lastKnownSide == CSTeamNumber.CounterTerrorist)
        {
            teamScore = demo.TeamCounterTerrorist.Score;
            opponentScore = demo.TeamTerrorist.Score;
        }
        else if (lastKnownSide == CSTeamNumber.Terrorist)
        {
            teamScore = demo.TeamTerrorist.Score;
            opponentScore = demo.TeamCounterTerrorist.Score;
        }
        else
        {
            teamScore = roundBreakdowns.Count(r => r.Result == "Win");
            opponentScore = roundBreakdowns.Count(r => r.Result == "Loss");
        }

        if (teamScore == 0 && opponentScore == 0 && roundBreakdowns.Count > 0)
        {
            teamScore = roundBreakdowns.Count(r => r.Result == "Win");
            opponentScore = roundBreakdowns.Count(r => r.Result == "Loss");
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
            TopWeapons = topWeapons,
            Rounds = roundBreakdowns,
            RadarEvents = radarEvents,
            RoundReplays = roundReplays,
        };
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

    private sealed class RoundAccumulator
    {
        public int RoundNumber { get; set; }
        public CSTeamNumber PlayerSide { get; set; } = CSTeamNumber.Unassigned;
        public CSTeamNumber WinnerSide { get; set; } = CSTeamNumber.Unassigned;
        public float RoundStartGameTime { get; set; }
        public float? FreezeEndGameTime { get; set; }
        public float? LastSnapshotGameTime { get; set; }
        public double DurationSeconds { get; set; }
        public bool HasEnded { get; set; }
        public bool Finalized { get; set; }
        public bool FirstKillOccurred { get; set; }
        public int Kills { get; set; }
        public int Assists { get; set; }
        public int Damage { get; set; }
        public bool Died { get; set; }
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
        public List<(double TimeSeconds, ulong VictimSteamId, CSTeamNumber VictimTeam, ulong AttackerSteamId)> RecentDeaths { get; } = new();
        public Dictionary<int, RoundGrenadeEvent> SmokesByEntityId { get; } = new();
        public Dictionary<int, RoundGrenadeEvent> InfernosByEntityId { get; } = new();
        public Dictionary<int, RoundGrenadeEvent> FlashesByEntityId { get; } = new();
        public Dictionary<ulong, RoundGrenadeEvent> LastHeByThrower { get; } = new();
        public Dictionary<int, TrackedProjectile> ActiveProjectiles { get; } = new();
        public List<TrackedProjectile> FinishedProjectiles { get; } = new();
    }
}
