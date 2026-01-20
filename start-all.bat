@echo off
echo ========================================
echo   EUREKA BANK - Iniciando Sistema
echo ========================================
echo.
echo Este script abrira dos ventanas:
echo   1. Backend (SOAP + WebSocket)
echo   2. Frontend (Next.js)
echo.
echo Espere a que el backend inicie completamente
echo antes de usar el frontend.
echo.

start "Eureka Bank - Backend" cmd /k "%~dp0start-backend.bat"

echo Esperando 10 segundos para que el backend inicie...
timeout /t 10 /nobreak

start "Eureka Bank - Frontend" cmd /k "%~dp0start-frontend.bat"

echo.
echo Sistema iniciado!
echo.
echo URLs:
echo   Frontend:  http://localhost:3000
echo   SOAP WSDL: http://localhost:8080/eureka-bank/services/BankService?wsdl
echo.
pause
