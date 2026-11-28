# CS2DemoPulse Project Rules

## Build & Run Workflow
- After completing any code changes to the frontend (`frontend/`) or backend (`backend/`), ALWAYS run `build_and_run.bat` from the repository root (`d:\vibecoding\cs\build_and_run.bat`) so the running `CS2DemoPulse.Api.exe` process is cleanly restarted with the latest frontend SPA bundle and self-contained backend binary.
- When running `npm` commands from PowerShell on Windows where PowerShell script execution may be restricted, invoke `npm.cmd` (or run via `cmd /c build_and_run.bat`).
