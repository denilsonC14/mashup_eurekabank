@echo off
echo ========================================
echo   EUREKA BANK - Iniciando Backend
echo ========================================
echo.

cd /d "%~dp0eureka-bank-soap"

echo Verificando Maven...
where mvn >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Maven no esta instalado o no esta en el PATH
    echo Por favor instale Maven y agregelo al PATH del sistema
    pause
    exit /b 1
)

echo.
echo Compilando e iniciando servidor SOAP...
echo Presione Ctrl+C para detener el servidor
echo.

mvn clean jetty:run

pause
