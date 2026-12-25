@echo off
title CardioAI Launcher
echo ===================================================================
echo       CardioAI — AI-Powered ECG Intelligence Platform Launcher     
echo ===================================================================
echo.
echo Select an option to run:
echo   [1] Full-Stack Platform (FastAPI Backend + React Frontend) [Recommended]
echo   [2] React Frontend Only (http://localhost:5173)
echo   [3] FastAPI Backend Only (http://localhost:8000)
echo   [4] Streamlit Standalone AI Classifier (http://localhost:8501)
echo   [5] Launch All Services (Backend + Frontend + Streamlit)
echo.
set /p choice="Enter choice (1-5): "

if "%choice%"=="1" goto run_fullstack
if "%choice%"=="2" goto run_frontend
if "%choice%"=="3" goto run_backend
if "%choice%"=="4" goto run_streamlit
if "%choice%"=="5" goto run_all
echo Invalid choice.
pause
exit

:run_fullstack
echo.
echo Starting FastAPI Backend (Port 8000)...
start "CardioAI - FastAPI Backend" cmd /k "cd /d ^"%~dp0cardioai\backend^" && .\venv\Scripts\uvicorn.exe main:app --reload --port 8000"
timeout /t 2 /nobreak >nul
echo Starting React Vite Frontend (Port 5173)...
start "CardioAI - React Frontend" cmd /k "cd /d ^"%~dp0cardioai\frontend^" && npm run dev"
timeout /t 3 /nobreak >nul
echo Opening CardioAI Web Dashboard...
start http://localhost:5173
echo.
echo ===================================================================
echo CardioAI is running!
echo - Web Dashboard:  http://localhost:5173
echo - API Docs (UI):  http://localhost:8000/docs
echo Demo login:       demo@cardioai.dev / demo1234
echo ===================================================================
goto end

:run_frontend
echo.
echo Starting React Frontend...
cd /d "%~dp0cardioai\frontend"
npm run dev
goto end

:run_backend
echo.
echo Starting FastAPI Backend...
cd /d "%~dp0cardioai\backend"
start http://localhost:8000/docs
.\venv\Scripts\uvicorn.exe main:app --reload --port 8000
goto end

:run_streamlit
echo.
echo Starting Streamlit App (AI Classifier)...
cd /d "%~dp0"
"cardioai\backend\venv\Scripts\streamlit.exe" run "ECG_Arrhythmia\ECG-Arrythmia-Detection\app\app.py"
goto end

:run_all
echo.
echo Starting FastAPI Backend (Port 8000)...
start "CardioAI - FastAPI Backend" cmd /k "cd /d ^"%~dp0cardioai\backend^" && .\venv\Scripts\uvicorn.exe main:app --reload --port 8000"
timeout /t 2 /nobreak >nul
echo Starting React Vite Frontend (Port 5173)...
start "CardioAI - React Frontend" cmd /k "cd /d ^"%~dp0cardioai\frontend^" && npm run dev"
timeout /t 2 /nobreak >nul
echo Starting Streamlit Classifier (Port 8501)...
start "CardioAI - Streamlit Classifier" cmd /k "cd /d ^"%~dp0^" && cardioai\backend\venv\Scripts\streamlit.exe run ECG_Arrhythmia\ECG-Arrythmia-Detection\app\app.py"
timeout /t 3 /nobreak >nul
echo Opening CardioAI in browser...
start http://localhost:5173
echo.
echo ===================================================================
echo All CardioAI services launched!
echo - Web Dashboard:  http://localhost:5173
echo - API Docs (UI):  http://localhost:8000/docs
echo - Streamlit Tool: http://localhost:8501
echo ===================================================================
goto end

:end
