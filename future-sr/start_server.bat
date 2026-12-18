@echo off
REM Windows용 서버 실행 스크립트

echo Installing dependencies...
pip install -r requirements.txt

echo.
echo Setting PYTHONPATH...
set PYTHONPATH=%CD%

echo.
echo Starting Future-SR API server...
python run_server.py

pause
