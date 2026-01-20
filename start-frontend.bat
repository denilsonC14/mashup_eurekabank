@echo off
echo ========================================
echo   EUREKA BANK - Iniciando Frontend
echo ========================================
echo.

cd /d "%~dp0eureka-bank-frontend"

echo Verificando Node.js...
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Node.js no esta instalado o no esta en el PATH
    echo Por favor instale Node.js desde https://nodejs.org
    pause
    exit /b 1
)

echo.
echo Verificando dependencias...
if not exist "node_modules" (
    echo Instalando dependencias de npm...
    call npm install
)

echo.
echo Iniciando servidor de desarrollo Next.js...
echo Frontend disponible en: http://localhost:3000
echo Presione Ctrl+C para detener el servidor
echo.

npm run dev

pause
