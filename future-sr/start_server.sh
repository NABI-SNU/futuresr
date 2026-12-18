#!/bin/bash
# Linux/Mac용 서버 실행 스크립트

echo "Installing dependencies..."
pip install -r requirements.txt

echo ""
echo "Setting PYTHONPATH..."
export PYTHONPATH=$PWD

echo ""
echo "Starting Future-SR API server..."
python run_server.py
