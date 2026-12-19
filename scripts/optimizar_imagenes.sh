#!/bin/zsh
# Copia los 13 mockups a assets/mockups/ y los deja en JPG optimizado (máx. 900 px, calidad 80).
# Uso: zsh scripts/optimizar_imagenes.sh   (desde la carpeta del proyecto)
set -e
ORIGEN="/Users/aaaa/Documents/David_001/005_Carnavales/03_Imagenes_Cuyes/Final_03/02_Mockups"
DESTINO="$(cd "$(dirname "$0")/.." && pwd)/assets/mockups"
MAX=900
mkdir -p "$DESTINO"

ARCHIVOS=(
  01_A2_set_bolsillo_espalda_piramide_NEGRA.jpg
  02_A8_set_bolsillo_espalda_circulo_COMPUTADOR_NEGRA.jpg
  04_C1_creacion_adan_durero_NEGRA.jpg
  06_C7_creacion_adan_querubines_ESPALDA_NEGRA.jpg
  07_D7_this_is_fine_acuarela_HUESO.jpg
  08_D9_this_is_fine_NEGRA.jpg
  09_126_el_grito_NEGRA.jpg
  10_86B_ah_chichay_NEGRA.jpg
  11_91_galeras_cafe_NEGRA.jpg
  12_136_paramo_frailejones_HUESO.jpg
  13_82_arbustos_frailejon_HUESO.jpg
  14_97B_stencil_2x3_6_cuyes_ESPALDA_NEGRA.jpg
  15_95B_psicodelico_juepuchica_ESPALDA_NEGRA.jpg
)

for f in $ARCHIVOS; do
  src="$ORIGEN/$f"; out="$DESTINO/$f"
  [[ -f "$src" ]] || { echo "⚠️  Falta: $f"; continue; }
  ancho=$(sips -g pixelWidth "$src" | awk '/pixelWidth/{print $2}')
  if (( ancho > MAX )); then
    sips -s format jpeg -s formatOptions 80 -Z $MAX "$src" --out "$out" >/dev/null
  else
    sips -s format jpeg -s formatOptions 80 "$src" --out "$out" >/dev/null
  fi
  echo "✓ $f  ($(( $(stat -f%z "$out") / 1024 )) KB)"
done
echo "Listo → $DESTINO"
