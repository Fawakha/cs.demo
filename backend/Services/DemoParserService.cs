using CS2DemoPulse.Api.Models;
using DemoFile;
using DemoFile.Game.Cs;

namespace CS2DemoPulse.Api.Services;

public sealed class DemoParserService
{
    private const double EarlyDeathThresholdSeconds = 25.0;
    private const ulong MinValidSteamId64 = 76561197960265728UL;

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
            // 1. Inspect PlayerInfos string table (contains explicit Fakeplayer & Ishltv flags)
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

            // 2. Enrich with CCSPlayerController entities (provides live CT/T team assignment)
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

    private static readonly Dictionary<string, string> WeaponDisplayNames = new(StringComparer.OrdinalIgnoreCase)
    {
        ["ak47"] = "AK-47",
        ["m4a1"] = "M4A4",
        ["m4a1_silencer"] = "M4A1-S",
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
        ["incgrenade"] = "Incendiary",
        ["flashbang"] = "Flashbang",
        ["smokegrenade"] = "Smoke Grenade",
        ["decoy"] = "Decoy",
        ["taser"] = "Zeus x27",
        ["c4"] = "C4",
        ["world"] = "World",
        ["worldspawn"] = "World",
    };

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

        var weaponAccumulator = new Dictionary<string, WeaponAccumulator>(StringComparer.OrdinalIgnoreCase);
        var completedRounds = new List<RoundAccumulator>();
        var radarEvents = new List<RadarEvent>();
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
            weaponAccumulator.Clear();
            completedRounds.Clear();
            radarEvents.Clear();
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
            return Math.Round(Math.Max(0.0, elapsed), 1);
        }

        void FinalizeCurrentRound()
        {
            if (currentRound is null || currentRound.Finalized)
            {
                return;
            }

            // Fill side if it wasn't available yet at RoundStart
            if (currentRound.PlayerSide is CSTeamNumber.Unassigned or CSTeamNumber.Spectator)
            {
                var target = FindTargetController();
                UpdatePlayerIdentity(target);
                if (lastKnownSide is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist)
                {
                    currentRound.PlayerSide = lastKnownSide;
                }
            }

            // Fallback winner from GameRules if RoundEnd didn't populate it
            if (currentRound.WinnerSide is CSTeamNumber.Unassigned or CSTeamNumber.Spectator)
            {
                var rulesWinner = (CSTeamNumber)demo.GameRules.RoundEndWinnerTeam;
                if (rulesWinner is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist)
                {
                    currentRound.WinnerSide = rulesWinner;
                }
            }

            currentRound.Finalized = true;
            completedRounds.Add(currentRound);
            currentRound = null;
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

            currentRound = round;
            return round;
        }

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

            // Avoid duplicating Round 1 when RoundAnnounceMatchStart already opened it with no events yet
            if (currentRound is not null && !currentRound.HasEnded && currentRound.Events.Count == 0 && currentRound.Damage == 0 && completedRounds.Count == 0)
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

            if (attacker.SteamID != targetSteamId || victim.SteamID == targetSteamId)
            {
                return;
            }

            if (attacker.CSTeamNum == victim.CSTeamNum)
            {
                return;
            }

            var dmg = Math.Clamp(e.DmgHealth, 0, 100);
            if (dmg <= 0)
            {
                return;
            }

            currentRound ??= StartNewRound();
            totalDamage += dmg;
            currentRound.Damage += dmg;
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

            var seconds = GetSecondsSinceFreezeEnd(currentRound);
            var rawWeapon = string.IsNullOrWhiteSpace(e.Weapon) ? "unknown" : e.Weapon;
            var displayWeapon = NormalizeWeaponName(rawWeapon);

            var attackerOrigin = e.AttackerPawn?.Origin ?? attacker?.PlayerPawn?.Origin;
            var victimOrigin = e.PlayerPawn?.Origin ?? victim?.PlayerPawn?.Origin;
            var currentSideLabel = FormatSide(
                currentRound.PlayerSide is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist
                    ? currentRound.PlayerSide
                    : lastKnownSide);

            // Target got a kill
            if (isEnemyKill && attacker!.SteamID == targetSteamId)
            {
                totalKills++;
                currentRound.Kills++;

                if (e.Headshot)
                {
                    totalHeadshots++;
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

            // Target got an assist
            if (assister is not null
                && victim is not null
                && assister.SteamID == targetSteamId
                && victim.SteamID != targetSteamId
                && assister.CSTeamNum != victim.CSTeamNum)
            {
                totalAssists++;
                currentRound.Assists++;
            }

            // Target died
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
            await reader.ReadAllAsync(cancellationToken);
        }

        // Finalize last round if match ended directly after RoundEnd without RoundOfficiallyEnded
        if (currentRound is not null && (currentRound.HasEnded || currentRound.Events.Count > 0 || currentRound.Damage > 0))
        {
            FinalizeCurrentRound();
        }

        // Final check for player identity if they never interacted with events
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

        var roundBreakdowns = completedRounds
            .Select(r =>
            {
                var result = r.WinnerSide is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist
                             && r.PlayerSide is CSTeamNumber.Terrorist or CSTeamNumber.CounterTerrorist
                    ? (r.WinnerSide == r.PlayerSide ? "Win" : "Loss")
                    : "Unknown";

                return new RoundBreakdown
                {
                    RoundNumber = r.RoundNumber,
                    PlayerSide = FormatSide(r.PlayerSide),
                    Result = result,
                    WinnerSide = FormatSide(r.WinnerSide),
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
                };
            })
            .ToList();

        // Compute match score from the perspective of the target player's team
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

        // Fallback if team entities report 0:0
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
            },
            TopWeapons = topWeapons,
            Rounds = roundBreakdowns,
            RadarEvents = radarEvents,
        };
    }

    private static string FormatSide(CSTeamNumber side) => side switch
    {
        CSTeamNumber.CounterTerrorist => "CT",
        CSTeamNumber.Terrorist => "T",
        _ => "Unknown",
    };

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

    private sealed class RoundAccumulator
    {
        public int RoundNumber { get; set; }
        public CSTeamNumber PlayerSide { get; set; } = CSTeamNumber.Unassigned;
        public CSTeamNumber WinnerSide { get; set; } = CSTeamNumber.Unassigned;
        public float RoundStartGameTime { get; set; }
        public float? FreezeEndGameTime { get; set; }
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
    }
}
