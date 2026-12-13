@echo off
REM CrackMe Lab - tek komutla build (Windows)
cd /d "%~dp0"
node build.mjs
exit /b %ERRORLEVEL%
