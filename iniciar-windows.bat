@echo off
rem Sirve esta carpeta en http://localhost:8765 y la abre en el navegador.
cd /d "%~dp0"
set PUERTO=8765
start "" "http://localhost:%PUERTO%/inicio.html"
echo MPK Studio en http://localhost:%PUERTO%  (cierra esta ventana para detenerlo)
py -3 -m http.server %PUERTO% --bind 127.0.0.1 2>nul || python -m http.server %PUERTO% --bind 127.0.0.1
