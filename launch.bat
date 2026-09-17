@echo off
setlocal
pushd "%~dp0"
if errorlevel 1 (
  >&2 echo Failed to enter the scoreboard directory.
  endlocal
  exit /b 1
)

node scripts\orchestrator.js %*
set "EXIT_CODE=%ERRORLEVEL%"

popd
endlocal & exit /b %EXIT_CODE%
