@echo off
setlocal EnableExtensions EnableDelayedExpansion
cd /d "%~dp0" || exit /b 1
where git >nul 2>nul || (echo Git for Windows is required. & exit /b 1)

set "originSeen="
for /f "delims=" %%U in ('git remote get-url origin 2^>nul') do (
  set "originSeen=1"
  set "remoteUrl=%%U"
  call :checkUrl || exit /b 1
)
if not defined originSeen (echo Could not read the GitHub origin. & exit /b 1)
set "pushSeen="
for /f "delims=" %%U in ('git remote get-url --push --all origin 2^>nul') do (
  set "pushSeen=1"
  set "remoteUrl=%%U"
  call :checkUrl || exit /b 1
)
if not defined pushSeen (echo Could not read the GitHub push URL. & exit /b 1)

set "branch="
for /f "delims=" %%B in ('git symbolic-ref --quiet --short HEAD') do set "branch=%%B"
if not "!branch!"=="main" (echo Switch to main before running push.cmd. & exit /b 1)
git fetch origin main || exit /b 1
git merge-base --is-ancestor FETCH_HEAD HEAD
if errorlevel 1 (echo Remote main has updates. Integrate them locally before pushing. & exit /b 1)
git add -A || exit /b 1
git diff --cached --quiet
if errorlevel 2 exit /b 1
if errorlevel 1 (
  git commit -m "Update Learn DeTLeng" || exit /b 1
)
git push origin HEAD:main || exit /b 1
echo Learn DeTLeng pushed to GitHub.
exit /b 0

:checkUrl
if "!remoteUrl:~-1!"=="/" set "remoteUrl=!remoteUrl:~0,-1!"
if /i "!remoteUrl:~-4!"==".git" set "remoteUrl=!remoteUrl:~0,-4!"
if /i "!remoteUrl!"=="https://github.com/Navid-Ishaq/learn-detleng" exit /b 0
if /i "!remoteUrl!"=="git@github.com:Navid-Ishaq/learn-detleng" exit /b 0
if /i "!remoteUrl!"=="ssh://git@github.com/Navid-Ishaq/learn-detleng" exit /b 0
echo This checkout points to a different GitHub repository.
exit /b 1
