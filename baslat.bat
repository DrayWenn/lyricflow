@echo off
title LyricFlow Gelistirici Sunucusu
cd /d "%~dp0"
echo ==============================================
echo LyricFlow (Dikte & Dinleme Pratik Uygulamasi)
echo ==============================================
echo.
echo Sunucu baslatiliyor...
echo Tarayicinda acilacak adres: http://localhost:5173
echo.
call npm run dev
pause

