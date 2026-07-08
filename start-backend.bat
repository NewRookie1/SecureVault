@echo off
cd /d "%~dp0backend"
echo Installing Python dependencies...
pip install -r requirements.txt
echo Starting FastAPI backend server...
python main.py --host 0.0.0.0 --port 8000
pause
