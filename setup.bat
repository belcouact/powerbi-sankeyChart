@echo off
echo Creating Sankey Diagram custom visual...
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed!
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo Node.js found. Installing dependencies...
call npm install

echo.
echo Dependencies installed successfully!
echo.
echo Next steps:
echo 1. Start development server: npm start
echo 2. Open Power BI Desktop and enable custom visual debugging
echo 3. Import the visual from http://localhost:8080/assets
echo.
echo To package for production: npm run package
echo.
pause
