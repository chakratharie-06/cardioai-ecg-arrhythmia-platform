@echo off
echo ===================================================
echo               CardioAI Prototype Launcher          
echo ===================================================
echo.
echo Select an option to run:
echo [1] Run Frontend (React + Vite Web App - Mock Mode)
echo [2] Run Streamlit AI Classifier (ECG Model Interface)
echo [3] Run Both
echo.
set /p choice="Enter choice (1, 2, or 3): "

if "%choice%"=="1" goto run_frontend
if "%choice%"=="2" goto run_streamlit
if "%choice%"=="3" goto run_both
echo Invalid choice.
pause
exit

:run_frontend
echo Starting Frontend (React + Vite)...
cd /d "%~dp0cardioai\frontend"
npm run dev
goto end

:run_streamlit
echo Starting Streamlit App (AI Classifier)...
cd /d "%~dp0"
".venv313\Scripts\streamlit.exe" run "ECG_Arrhythmia\ECG-Arrythmia-Detection\app\app.py"
goto end

:run_both
echo Starting Frontend in a new window...
start cmd /k "cd /d ^"%~dp0cardioai\frontend^" && npm run dev"
echo Starting Streamlit App...
cd /d "%~dp0"
".venv313\Scripts\streamlit.exe" run "ECG_Arrhythmia\ECG-Arrythmia-Detection\app\app.py"
goto end

:end
