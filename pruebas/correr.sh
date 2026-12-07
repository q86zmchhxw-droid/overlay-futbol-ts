#!/bin/bash
# Corre todas las pruebas contra esta carpeta (compila primero). Uso: bash pruebas/correr.sh [prueba ...]
cd "$(dirname "$0")/.."; R=$(pwd)
node herramientas/compilar.mjs || exit 1
cp logos/quillota.png /tmp/test_logo.png   # imagen de prueba para las subidas (test_tanda, test_tanda_video, test_etapas)
pkill -f "http.server 876" 2>/dev/null; pkill -f "rangeserver.py" 2>/dev/null; sleep 1
setsid nohup python3 "$R/pruebas/rangeserver.py" "$R" 8766 </dev/null >/dev/null 2>&1 &
setsid nohup python3 "$R/pruebas/rangeserver.py" "$R" 8767 </dev/null >/dev/null 2>&1 &
disown -a
sleep 2
T=${@:-test_all test_ui test_bug test_extra test_champ test_labels test_holo test_lineup test_p3d test_pens test_persist test_players test_swap test_tanda test_tanda_perfiles test_tanda_video test_tanda_tiempo test_tanda_orden test_musica_int test_dos_servidores test_tanda_videos test_tanda_fixes test_prepartido test_tanda_revision test_ajustes3 test_once test_latencia test_ts test_etapas test_red4g test_svelte test_logos test_disenos test_seguridad}
cd pruebas; tot=0; fal=0
for t in $T; do
  [ -f $t.py ] || continue
  timeout 900 python3 $t.py > /tmp/ts_$t.txt 2>&1
  ok=$(grep -cE "^(OK|✅)" /tmp/ts_$t.txt); bad=$(grep -cE "^(FALLA|❌)" /tmp/ts_$t.txt); tb=$(grep -c Traceback /tmp/ts_$t.txt)
  tot=$((tot+ok)); fal=$((fal+bad+tb)); echo "$t ok=$ok falla=$bad tb=$tb"
done
echo "TOTAL ok=$tot fallas=$fal"
