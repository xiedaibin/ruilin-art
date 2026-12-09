@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Ruiling 的小画馆 - 一键发布新画作
python tools\publish_art.py
echo.
pause
