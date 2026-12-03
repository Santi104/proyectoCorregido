@echo off
REM Corre la prueba de carga con 10, 50, 100 y 300 usuarios.
REM Ajuste esta ruta a donde descomprimió JMeter:
set JMETER=C:\apache-jmeter-5.6.3\bin\jmeter.bat
cd /d "%~dp0"
if not exist resultados mkdir resultados
for %%U in (10 50 100 300) do (
  echo ==== Carga con %%U usuarios ====
  if exist resultados\carga_%%U.jtl del resultados\carga_%%U.jtl
  if exist resultados\reporte_%%U rmdir /s /q resultados\reporte_%%U
  call "%JMETER%" -n -t saludguard_carga.jmx -Jusuarios=%%U -l resultados\carga_%%U.jtl -e -o resultados\reporte_%%U
)
echo Listo. Revise la carpeta resultados.
pause
