using System.Diagnostics;
using System.Reflection;
using CS2DemoPulse.Api.Services;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.StaticFiles;

const long maxUploadSizeBytes = 1L * 1024 * 1024 * 1024; // 1 GB
const string defaultUrl = "http://localhost:5055";

var builder = WebApplication.CreateBuilder(args);

if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("ASPNETCORE_URLS"))
    && !args.Any(a => a.StartsWith("--urls", StringComparison.OrdinalIgnoreCase)))
{
    builder.WebHost.UseUrls(defaultUrl);
}

builder.WebHost.ConfigureKestrel(options =>
{
    options.Limits.MaxRequestBodySize = maxUploadSizeBytes;
});

builder.Services.Configure<FormOptions>(options =>
{
    options.MultipartBodyLengthLimit = maxUploadSizeBytes;
    options.ValueLengthLimit = int.MaxValue;
    options.MultipartHeadersLengthLimit = int.MaxValue;
});

builder.Services.AddSingleton<DemoParserService>();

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
    // Fallback to SPA assets embedded directly inside the single-file CS2DemoPulse.exe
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

static IResult? ValidateUploadedDemo(IFormFile? demoFile, long maxBytes, out string originalFileName)
{
    originalFileName = string.Empty;

    if (demoFile is null || demoFile.Length == 0)
    {
        return Results.BadRequest(new { error = "Оберіть .dem файл для аналізу." });
    }

    if (demoFile.Length > maxBytes)
    {
        return Results.BadRequest(new { error = "Розмір файлу перевищує максимально дозволений ліміт 1 ГБ." });
    }

    originalFileName = Path.GetFileName(demoFile.FileName);
    if (string.IsNullOrWhiteSpace(originalFileName)
        || !originalFileName.EndsWith(".dem", StringComparison.OrdinalIgnoreCase))
    {
        return Results.BadRequest(new { error = "Підтримуються лише файли з розширенням .dem." });
    }

    return null;
}

static async Task SaveTempFileAsync(IFormFile demoFile, string tempFilePath, CancellationToken cancellationToken)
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

static void SafeDeleteTempFile(string tempFilePath)
{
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

app.MapGet("/api/health", () => Results.Ok(new
{
    status = "ok",
    service = "CS2DemoPulse.Api",
    parser = "DemoFile.Game.Cs",
    maxUploadSizeBytes,
}));

app.MapPost("/api/demo/players", async (
    [FromForm] IFormFile? demoFile,
    DemoParserService parserService,
    CancellationToken cancellationToken) =>
{
    var validationError = ValidateUploadedDemo(demoFile, maxUploadSizeBytes, out var originalFileName);
    if (validationError is not null)
    {
        return validationError;
    }

    var tempFilePath = Path.GetTempFileName();
    try
    {
        await SaveTempFileAsync(demoFile!, tempFilePath, cancellationToken);

        var result = await parserService.GetPlayersAsync(
            tempFilePath,
            cancellationToken,
            displayFileName: originalFileName,
            validateExtension: false);

        return Results.Ok(result);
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
            title: "Не вдалося зчитати список гравців із .dem файлу.",
            detail: ex.Message,
            statusCode: StatusCodes.Status500InternalServerError);
    }
    finally
    {
        SafeDeleteTempFile(tempFilePath);
    }
})
.WithMetadata(new RequestSizeLimitAttribute(maxUploadSizeBytes))
.DisableAntiforgery();

app.MapPost("/api/demo/analyze", async (
    [FromForm] IFormFile? demoFile,
    [FromForm] string? steamId,
    DemoParserService parserService,
    CancellationToken cancellationToken) =>
{
    var validationError = ValidateUploadedDemo(demoFile, maxUploadSizeBytes, out var originalFileName);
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

    var tempFilePath = Path.GetTempFileName();
    try
    {
        await SaveTempFileAsync(demoFile!, tempFilePath, cancellationToken);

        var result = await parserService.AnalyzeAsync(
            tempFilePath,
            targetSteamId,
            cancellationToken,
            displayFileName: originalFileName,
            validateExtension: false);

        return Results.Ok(result);
    }
    catch (KeyNotFoundException ex)
    {
        return Results.NotFound(new { error = ex.Message });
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
            title: "Не вдалося розпарсити .dem файл.",
            detail: ex.Message,
            statusCode: StatusCodes.Status500InternalServerError);
    }
    finally
    {
        SafeDeleteTempFile(tempFilePath);
    }
})
.WithMetadata(new RequestSizeLimitAttribute(maxUploadSizeBytes))
.DisableAntiforgery();

if (hasPhysicalWwwroot)
{
    app.MapFallbackToFile("index.html");
}

if (app.Environment.IsProduction()
    && !string.Equals(Environment.GetEnvironmentVariable("DOTNET_RUNNING_IN_CONTAINER"), "true", StringComparison.OrdinalIgnoreCase)
    && !string.Equals(Environment.GetEnvironmentVariable("CS2DEMOPULSE_NO_BROWSER"), "true", StringComparison.OrdinalIgnoreCase))
{
    app.Lifetime.ApplicationStarted.Register(() =>
    {
        try
        {
            Process.Start(new ProcessStartInfo(defaultUrl)
            {
                UseShellExecute = true,
            });
        }
        catch (Exception ex)
        {
            app.Logger.LogWarning(ex, "Не вдалося автоматично відкрити браузер на {Url}", defaultUrl);
        }
    });
}

app.Run();
