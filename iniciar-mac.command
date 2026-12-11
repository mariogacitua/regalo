#!/bin/bash
# Sirve esta carpeta en http://localhost:8765 y la abre en Chrome.
cd "$(dirname "$0")"
PUERTO=8765
( sleep 1; open -a "Google Chrome" "http://localhost:$PUERTO/inicio.html" 2>/dev/null || open -a "Microsoft Edge" "http://localhost:$PUERTO/inicio.html" ) &
echo "MPK Studio en http://localhost:$PUERTO  (cierra esta ventana para detenerlo)"
python3 -m http.server $PUERTO --bind 127.0.0.1
