using System.Diagnostics;
using System.Reflection;
using System.Security.Cryptography;
using CS2DemoPulse.Api.Models;
using CS2DemoPulse.Api.Services;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.StaticFiles;
using SharpCompress.Compressors;
using SharpCompress.Compressors.BZip2;
using ZstdSharp;
#if WINDOWS_TRAY
using System.Drawing;
using WinForms = System.Windows.Forms;
#endif

namespace CS2DemoPulse.Api;

internal static class Program
{
    private const long MaxUploadSizeBytes = 1L * 1024 * 1024 * 1024; // 1 GB
    private const long MaxDecompressedSizeBytes = 2L * 1024 * 1024 * 1024; // 2 GB safety cap for archives
    private const string DefaultUrl = "http://localhost:5055";
    private const string SingleInstanceMutexName = @"Global\CS2DemoPulse_SingleInstance";

    private enum DemoArchiveKind
    {
        RawDem,
        Zstd,
        BZip2,
    }

#if WINDOWS_TRAY
    [STAThread]
#endif
    public static int Main(string[] args)
    {
#if WINDOWS_TRAY
        using var singleInstanceMutex = new Mutex(true, SingleInstanceMutexName, out var createdNew);
        if (!createdNew)
        {
            OpenBrowser(DefaultUrl);
            return 0;
        }
#endif

        var processStartUtc = DateTime.UtcNow;
#if WINDOWS_TRAY
        DemoSessionCacheService.CleanupOrphanedTempFiles(processStartUtc);
#else
        DemoSessionCacheService.CleanupOrphanedTempFiles(processStartUtc, TimeSpan.FromMinutes(30));
#endif

        var app = BuildWebApplication(args);

#if WINDOWS_TRAY
        return RunWithSystemTray(app);
#else
        if (app.Environment.IsProduction() && ShouldAutoOpenBrowser())
        {
            app.Lifetime.ApplicationStarted.Register(() => OpenBrowser(DefaultUrl, app.Logger));
        }

        app.Run();
        return 0;
#endif
    }

    private static WebApplication BuildWebApplication(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);

        if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("ASPNETCORE_URLS"))
            && !args.Any(a => a.StartsWith("--urls", StringComparison.OrdinalIgnoreCase)))
        {
            builder.WebHost.UseUrls(DefaultUrl);
        }

        builder.WebHost.ConfigureKestrel(options =>
        {
            options.Limits.MaxRequestBodySize = MaxUploadSizeBytes;
        });

        builder.Services.Configure<FormOptions>(options =>
        {
            options.MultipartBodyLengthLimit = MaxUploadSizeBytes;
            options.ValueLengthLimit = int.MaxValue;
            options.MultipartHeadersLengthLimit = int.MaxValue;
        });

        builder.Services.AddSingleton<DemoParserService>();
        builder.Services.AddSingleton<DemoSessionCacheService>();
        builder.Services.AddSingleton<MatchHistoryService>();

        builder.Services.AddCors(options =>
        {
            options.AddPolicy("FrontendDev", policy =>
            {
                policy
                    .WithOrigins(
                        "http://localhost:5173",
                        "http://127.0.0.1:5173",
                        "http://localhost:4173",
                        "http://127.0.0.1:4173",
                        "http://localhost:3000")
                    .AllowAnyHeader()
                    .AllowAnyMethod();
            });
        });

        var app = builder.Build();

        app.Lifetime.ApplicationStopping.Register(() =>
        {
            var cache = app.Services.GetService<DemoSessionCacheService>();
            cache?.Clear();
        });

        app.UseCors("FrontendDev");

        var physicalWwwroot = Path.Combine(app.Environment.ContentRootPath, "wwwroot");
        var hasPhysicalWwwroot = Directory.Exists(physicalWwwroot)
            && File.Exists(Path.Combine(physicalWwwroot, "index.html"));

        if (hasPhysicalWwwroot)
        {
            app.UseDefaultFiles();
            app.UseStaticFiles();
        }
        else
        {
            var assembly = Assembly.GetExecutingAssembly();
            var resourceMap = assembly
                .GetManifestResourceNames()
                .Where(n => n.StartsWith("wwwroot/", StringComparison.OrdinalIgnoreCase))
                .ToDictionary(
                    n => "/" + n["wwwroot/".Length..].Replace('\\', '/'),
                    n => n,
                    StringComparer.OrdinalIgnoreCase);

            var contentTypeProvider = new FileExtensionContentTypeProvider();

            app.Use(async (context, next) =>
            {
                if (HttpMethods.IsGet(context.Request.Method) || HttpMethods.IsHead(context.Request.Method))
                {
                    var reqPath = context.Request.Path.Value ?? "/";
                    if (!reqPath.StartsWith("/api/", StringComparison.OrdinalIgnoreCase))
                    {
                        var lookupPath = reqPath == "/" ? "/index.html" : reqPath;
                        if (!resourceMap.TryGetValue(lookupPath, out var resourceName)
                            && !Path.HasExtension(lookupPath))
                        {
                            resourceMap.TryGetValue("/index.html", out resourceName);
                            lookupPath = "/index.html";
                        }

                        if (resourceName is not null)
                        {
                            await using var stream = assembly.GetManifestResourceStream(resourceName);
                            if (stream is not null)
                            {
                                if (!contentTypeProvider.TryGetContentType(lookupPath, out var contentType))
                                {
                                    contentType = "application/octet-stream";
                                }

                                context.Response.ContentType = contentType;
                                if (HttpMethods.IsGet(context.Request.Method))
                                {
                                    await stream.CopyToAsync(context.Response.Body, context.RequestAborted);
                                }
                                return;
                            }
                        }
                    }
                }

                await next();
            });
        }

        app.MapGet("/api/health", () => Results.Ok(new
        {
            status = "ok",
            service = "CS2DemoPulse.Api",
            parser = "DemoFile.Game.Cs",
            maxUploadSizeBytes = MaxUploadSizeBytes,
        }));

        app.MapPost("/api/demo/players", async (
            [FromForm] IFormFile? demoFile,
            DemoParserService parserService,
            CancellationToken cancellationToken) =>
        {
            var validationError = ValidateUploadedDemo(demoFile, MaxUploadSizeBytes, out var originalFileName, out var archiveKind);
            if (validationError is not null)
            {
                return validationError;
            }

            string? archiveTempPath = null;
            string? demTempPath = null;
            try
            {
                (demTempPath, archiveTempPath, _) = await PrepareDemoFileAsync(demoFile!, archiveKind, cancellationToken);

                var result = await parserService.GetPlayersAsync(
                    demTempPath,
                    cancellationToken,
                    displayFileName: originalFileName,
                    validateExtension: false);

                return Results.Ok(result);
            }
            catch (InvalidDataException ex)
            {
                return Results.BadRequest(new { error = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return Results.BadRequest(new { error = ex.Message });
            }
            catch (OperationCanceledException)
            {
                return Results.StatusCode(StatusCodes.Status499ClientClosedRequest);
            }
            catch (Exception ex)
            {
                return Results.Problem(
                    title: "Не вдалося зчитати список гравців із демо-файлу.",
                    detail: ex.Message,
                    statusCode: StatusCodes.Status500InternalServerError);
            }
            finally
            {
                SafeDeleteTempFile(archiveTempPath);
                SafeDeleteTempFile(demTempPath);
            }
        })
        .WithMetadata(new RequestSizeLimitAttribute(MaxUploadSizeBytes))
        .DisableAntiforgery();

        app.MapPost("/api/demo/analyze", async (
            [FromForm] IFormFile? demoFile,
            [FromForm] string? steamId,
            DemoParserService parserService,
            DemoSessionCacheService sessionCache,
            MatchHistoryService historyService,
            CancellationToken cancellationToken) =>
        {
            var validationError = ValidateUploadedDemo(demoFile, MaxUploadSizeBytes, out var originalFileName, out var archiveKind);
            if (validationError is not null)
            {
                return validationError;
            }

            if (string.IsNullOrWhiteSpace(steamId)
                || !ulong.TryParse(steamId.Trim(), out var targetSteamId))
            {
                return Results.BadRequest(new
                {
                    error = "Некоректний формат SteamID64. Очікується 17-значне число (наприклад, 76561198084219504)."
                });
            }

            string? archiveTempPath = null;
            string? demTempPath = null;
            var keepDemInSessionCache = false;
            var uploadSequence = sessionCache.BeginUploadSequence();
            try
            {
                string sha256;
                (demTempPath, archiveTempPath, sha256) = await PrepareDemoFileAsync(demoFile!, archiveKind, cancellationToken);

                // Delete compressed archive as soon as extraction finishes
                SafeDeleteTempFile(archiveTempPath);
                archiveTempPath = null;

                var result = await parserService.AnalyzeAsync(
                    demTempPath,
                    targetSteamId,
                    cancellationToken,
                    displayFileName: originalFileName,
                    validateExtension: false);

                // Cache extracted .dem for instant player switching in Scoreboard without re-uploading
                var storedSessionId = sessionCache.StoreSession(demTempPath, originalFileName, sha256, uploadSequence);
                result.SessionId = storedSessionId;
                keepDemInSessionCache = !string.IsNullOrEmpty(storedSessionId);

                // Record lightweight match summary into local progress history (skip 0-round warmup/knife-only demos)
                if (result.TotalRounds > 0)
                {
                    try
                    {
                        await historyService.RecordAnalysisAsync(result, sha256, originalFileName, cancellationToken);
                    }
                    catch
                    {
                        // Do not fail demo analysis if local history storage is temporarily unavailable
                    }
                }

                return Results.Ok(result);
            }
            catch (KeyNotFoundException ex)
            {
                return Results.NotFound(new { error = ex.Message });
            }
            catch (InvalidDataException ex)
            {
                return Results.BadRequest(new { error = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return Results.BadRequest(new { error = ex.Message });
            }
            catch (OperationCanceledException)
            {
                return Results.StatusCode(StatusCodes.Status499ClientClosedRequest);
            }
            catch (Exception ex)
            {
                return Results.Problem(
                    title: "Не вдалося розпарсити демо-файл.",
                    detail: ex.Message,
                    statusCode: StatusCodes.Status500InternalServerError);
            }
            finally
            {
                SafeDeleteTempFile(archiveTempPath);
                if (!keepDemInSessionCache)
                {
                    SafeDeleteTempFile(demTempPath);
                }
            }
        })
        .WithMetadata(new RequestSizeLimitAttribute(MaxUploadSizeBytes))
        .DisableAntiforgery();

        app.MapPost("/api/demo/switch-player", async (
            [FromBody] SwitchPlayerRequest? request,
            DemoParserService parserService,
            DemoSessionCacheService sessionCache,
            CancellationToken cancellationToken) =>
        {
            if (request is null || string.IsNullOrWhiteSpace(request.SessionId))
            {
                return Results.BadRequest(new { error = "Відсутній ідентифікатор сесії демки." });
            }

            if (string.IsNullOrWhiteSpace(request.SteamId)
                || !ulong.TryParse(request.SteamId.Trim(), out var targetSteamId))
            {
                return Results.BadRequest(new { error = "Некоректний SteamID64 гравця." });
            }

            if (!sessionCache.TryAcquireSession(request.SessionId.Trim(), out var lease) || lease is null)
            {
                return Results.NotFound(new
                {
                    error = "Кеш цієї демки вже очищено або сервер було перезапущено. Завантажте файл повторно."
                });
            }

            try
            {
                using (lease)
                {
                    var session = lease.Session;
                    var result = await parserService.AnalyzeAsync(
                        session.DemFilePath,
                        targetSteamId,
                        cancellationToken,
                        displayFileName: session.DisplayFileName,
                        validateExtension: false);

                    result.SessionId = session.SessionId;
                    return Results.Ok(result);
                }
            }
            catch (KeyNotFoundException ex)
            {
                return Results.NotFound(new { error = ex.Message });
            }
            catch (OperationCanceledException)
            {
                return Results.StatusCode(StatusCodes.Status499ClientClosedRequest);
            }
            catch (Exception ex)
            {
                return Results.Problem(
                    title: "Не вдалося перемкнути аналіз на обраного гравця.",
                    detail: ex.Message,
                    statusCode: StatusCodes.Status500InternalServerError);
            }
        });

        app.MapGet("/api/history", async (
            MatchHistoryService historyService,
            CancellationToken cancellationToken) =>
        {
            var entries = await historyService.GetAllAsync(cancellationToken);
            return Results.Ok(entries);
        });

        app.MapDelete("/api/history/{id}", async (
            string id,
            MatchHistoryService historyService,
            CancellationToken cancellationToken) =>
        {
            var deleted = await historyService.DeleteAsync(id, cancellationToken);
            return deleted
                ? Results.Ok(new { deleted = true, id })
                : Results.NotFound(new { error = "Запис історії не знайдено." });
        });

        if (hasPhysicalWwwroot)
        {
            app.MapFallbackToFile("index.html");
        }

        return app;
    }

#if WINDOWS_TRAY
    private static int RunWithSystemTray(WebApplication app)
    {
        WinForms.Application.EnableVisualStyles();
        WinForms.Application.SetCompatibleTextRenderingDefault(false);
        WinForms.Application.SetHighDpiMode(WinForms.HighDpiMode.SystemAware);

        app.StartAsync().GetAwaiter().GetResult();

        var url = app.Urls.FirstOrDefault() ?? DefaultUrl;
        if (ShouldAutoOpenBrowser())
        {
            OpenBrowser(url, app.Logger);
        }

        using var trayIcon = LoadTrayIcon();
        using var contextMenu = new WinForms.ContextMenuStrip();

        var openItem = new WinForms.ToolStripMenuItem("Відкрити CS2DemoPulse");
        openItem.Click += (_, _) => OpenBrowser(url, app.Logger);

        var exitItem = new WinForms.ToolStripMenuItem("Вихід");
        exitItem.Click += (_, _) => WinForms.Application.ExitThread();

        contextMenu.Items.Add(openItem);
        contextMenu.Items.Add(new WinForms.ToolStripSeparator());
        contextMenu.Items.Add(exitItem);

        using var notifyIcon = new WinForms.NotifyIcon
        {
            Icon = trayIcon,
            Text = "CS2DemoPulse — Локальний аналізатор CS2",
            ContextMenuStrip = contextMenu,
            Visible = true,
        };

        notifyIcon.DoubleClick += (_, _) => OpenBrowser(url, app.Logger);

        try
        {
            WinForms.Application.Run();
        }
        finally
        {
            notifyIcon.Visible = false;
            try
            {
                app.StopAsync(TimeSpan.FromSeconds(5)).GetAwaiter().GetResult();
            }
            catch
            {
                // Ignore shutdown exceptions
            }
            app.DisposeAsync().AsTask().GetAwaiter().GetResult();
        }

        return 0;
    }

    private static Icon LoadTrayIcon()
    {
        try
        {
            var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("app.ico");
            if (stream is not null)
            {
                using (stream)
                {
                    return new Icon(stream);
                }
            }
        }
        catch
        {
            // Fall through to executable icon / default icon
        }

        try
        {
            var exePath = Environment.ProcessPath;
            if (!string.IsNullOrWhiteSpace(exePath))
            {
                var extracted = Icon.ExtractAssociatedIcon(exePath);
                if (extracted is not null)
                {
                    return extracted;
                }
            }
        }
        catch
        {
            // Fall through to default icon
        }

        return (Icon)SystemIcons.Application.Clone();
    }
#endif

    private static bool ShouldAutoOpenBrowser() =>
        !string.Equals(Environment.GetEnvironmentVariable("DOTNET_RUNNING_IN_CONTAINER"), "true", StringComparison.OrdinalIgnoreCase)
        && !string.Equals(Environment.GetEnvironmentVariable("CS2DEMOPULSE_NO_BROWSER"), "true", StringComparison.OrdinalIgnoreCase);

    private static void OpenBrowser(string url, ILogger? logger = null)
    {
        try
        {
            Process.Start(new ProcessStartInfo(url)
            {
                UseShellExecute = true,
            });
        }
        catch (Exception ex)
        {
            logger?.LogWarning(ex, "Не вдалося автоматично відкрити браузер на {Url}", url);
        }
    }

    private static IResult? ValidateUploadedDemo(
        IFormFile? demoFile,
        long maxBytes,
        out string originalFileName,
        out DemoArchiveKind archiveKind)
    {
        originalFileName = string.Empty;
        archiveKind = DemoArchiveKind.RawDem;

        if (demoFile is null || demoFile.Length == 0)
        {
            return Results.BadRequest(new { error = "Оберіть файл .dem, .dem.zst або .dem.bz2 для аналізу." });
        }

        if (demoFile.Length > maxBytes)
        {
            return Results.BadRequest(new { error = "Розмір файлу перевищує максимально дозволений ліміт 1 ГБ." });
        }

        originalFileName = Path.GetFileName(demoFile.FileName);
        if (string.IsNullOrWhiteSpace(originalFileName))
        {
            return Results.BadRequest(new { error = "Підтримуються файли .dem, .dem.zst (FACEIT) та .dem.bz2 (Valve)." });
        }

        if (originalFileName.EndsWith(".dem.zst", StringComparison.OrdinalIgnoreCase))
        {
            archiveKind = DemoArchiveKind.Zstd;
            return null;
        }

        if (originalFileName.EndsWith(".dem.bz2", StringComparison.OrdinalIgnoreCase))
        {
            archiveKind = DemoArchiveKind.BZip2;
            return null;
        }

        if (originalFileName.EndsWith(".dem", StringComparison.OrdinalIgnoreCase))
        {
            archiveKind = DemoArchiveKind.RawDem;
            return null;
        }

        return Results.BadRequest(new { error = "Підтримуються лише файли .dem, .dem.zst (FACEIT) та .dem.bz2 (Valve)." });
    }

    private static async Task<(string DemPath, string? ArchivePath, string Sha256Hex)> PrepareDemoFileAsync(
        IFormFile demoFile,
        DemoArchiveKind archiveKind,
        CancellationToken cancellationToken)
    {
        var tempDir = Path.GetTempPath();
        var demPath = Path.Combine(tempDir, $"cs2dp_{Guid.NewGuid():N}.dem");

        if (archiveKind == DemoArchiveKind.RawDem)
        {
            try
            {
                await using var uploadStream = demoFile.OpenReadStream();
                var hash = await CopyWithHashAndLimitAsync(uploadStream, demPath, MaxDecompressedSizeBytes, cancellationToken);
                return (demPath, null, hash);
            }
            catch
            {
                SafeDeleteTempFile(demPath);
                throw;
            }
        }

        var archiveExt = archiveKind == DemoArchiveKind.Zstd ? ".zst" : ".bz2";
        var archivePath = Path.Combine(tempDir, $"cs2dp_{Guid.NewGuid():N}{archiveExt}");
        try
        {
            await SaveTempFileAsync(demoFile, archivePath, cancellationToken);

            await using var archiveFs = new FileStream(
                archivePath,
                FileMode.Open,
                FileAccess.Read,
                FileShare.Read,
                bufferSize: 1024 * 64,
                useAsync: true);

            string sha256;
            if (archiveKind == DemoArchiveKind.Zstd)
            {
                await using var zstdStream = new DecompressionStream(archiveFs);
                sha256 = await CopyWithHashAndLimitAsync(zstdStream, demPath, MaxDecompressedSizeBytes, cancellationToken);
            }
            else
            {
                await using var bz2Stream = await BZip2Stream.CreateAsync(
                    archiveFs,
                    CompressionMode.Decompress,
                    decompressConcatenated: true,
                    leaveOpen: false,
                    cancellationToken: cancellationToken);
                sha256 = await CopyWithHashAndLimitAsync(bz2Stream, demPath, MaxDecompressedSizeBytes, cancellationToken);
            }

            return (demPath, archivePath, sha256);
        }
        catch
        {
            SafeDeleteTempFile(archivePath);
            SafeDeleteTempFile(demPath);
            throw;
        }
    }

    private static async Task<string> CopyWithHashAndLimitAsync(
        Stream source,
        string destinationPath,
        long maxBytes,
        CancellationToken cancellationToken)
    {
        using var hasher = IncrementalHash.CreateHash(HashAlgorithmName.SHA256);
        await using var outStream = new FileStream(
            destinationPath,
            FileMode.Create,
            FileAccess.Write,
            FileShare.None,
            bufferSize: 1024 * 64,
            useAsync: true);

        var buffer = new byte[1024 * 64];
        long totalWritten = 0;
        int bytesRead;
        while ((bytesRead = await source.ReadAsync(buffer.AsMemory(0, buffer.Length), cancellationToken)) > 0)
        {
            totalWritten += bytesRead;
            if (totalWritten > maxBytes)
            {
                throw new InvalidDataException("Розпакований .dem файл перевищує безпечний ліміт 2 ГБ.");
            }

            hasher.AppendData(buffer, 0, bytesRead);
            await outStream.WriteAsync(buffer.AsMemory(0, bytesRead), cancellationToken);
        }

        if (totalWritten == 0)
        {
            throw new InvalidDataException("Файл архіву порожній або пошкоджений.");
        }

        await outStream.FlushAsync(cancellationToken);
        return Convert.ToHexString(hasher.GetHashAndReset()).ToLowerInvariant();
    }

    private static async Task SaveTempFileAsync(IFormFile demoFile, string tempFilePath, CancellationToken cancellationToken)
    {
        await using var tempStream = new FileStream(
            tempFilePath,
            FileMode.Create,
            FileAccess.Write,
            FileShare.None,
            bufferSize: 1024 * 64,
            useAsync: true);
        await demoFile.CopyToAsync(tempStream, cancellationToken);
    }

    private static void SafeDeleteTempFile(string? tempFilePath)
    {
        if (string.IsNullOrWhiteSpace(tempFilePath))
        {
            return;
        }

        try
        {
            if (File.Exists(tempFilePath))
            {
                File.Delete(tempFilePath);
            }
        }
        catch
        {
            // Ignore cleanup errors for temporary file
        }
    }
}
