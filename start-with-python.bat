@echo off
echo Starting chat application with Python backend...

echo.
echo 1. Make sure you have Python installed and the required packages
echo    pip install -r backend/requirements.txt
echo.

echo 2. Starting Python backend in background...
start "Python Backend" cmd /k "cd backend && python app.py"

echo.
echo 3. Starting Next.js frontend...
npm run dev

echo.
echo Application started!
echo Frontend: http://localhost:3000
echo Python Backend: http://localhost:5000