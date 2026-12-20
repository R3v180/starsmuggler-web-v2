#!/bin/bash
B="https://raw.githubusercontent.com/R3v180/StarSmuggler-Web/18037f164bfdef3d0a467f3dfa500fd2dfc09cc0"
G="/home/z/my-project/game_assets"
mkdir -p "$G/cielo" "$G/ui/fuentes" "$G/vfx"

dl() { curl -s -o "$G/$2/$3" "$B/assets/$1/$3?token=$4" & }

# cielo
dl cielo cielo cielo_banda_espacial.png A5Q2TY3QXKT2TNHYIWNOGWTLE4KS5AA
dl cielo cielo cielo_estrellas_simple.png A5Q2TY7QSRQBKVKDT6YAENTLE4KS5AA
dl cielo cielo cielo_nebulosa_peligroso.png A5Q2TYZK7NSFCHLUY5QPGELLE4KS5AA
dl cielo cielo cielo_nebulosa_seguro.png A5Q2TYZUJFCJUL6KWANWPVLLE4KS5AA
# fuentes
dl ui/fuentes ui/fuentes kenney_future.ttf A5Q2TYY27UPUG3WQUU4MAALLE4KTBAA
dl ui/fuentes ui/fuentes kenney_future_narrow.ttf A5Q2TYYJ6ZM6Q7OU2YZVZMDLE4KTBAA
# vfx
dl vfx/texturas vfx particula_anillo_onda_01.png A5Q2TY4AV7KCC3IFHIU7E3LLE4KS7AA
dl vfx/texturas vfx particula_anillo_onda_02.png A5Q2TY7TPKTDXOWEPVNO3SLLE4KS7AA
dl vfx/texturas vfx particula_chispa_01.png A5Q2TYZAIEANP3BBHYLOFXTLE4KS7AA
dl vfx/texturas vfx particula_chispa_02.png A5Q2TY6FW2FMKGG4HGV7TJDLE4KS7AA
dl vfx/texturas vfx particula_circulo_suave_01.png A5Q2TY6JLO6TEQ6X7XLXBJTLE4KS7AA
dl vfx/texturas vfx particula_destello_01.png A5Q2TY76UAA46KAGG4WCASLLE4KS7AA
dl vfx/texturas vfx particula_destello_02.png A5Q2TY77SHZXAAVLBW2RINLLE4KS7AA
dl vfx/texturas vfx particula_fuego_01.png A5Q2TYZVMMQYAEPQEXEIF73LE4KS7AA
dl vfx/texturas vfx particula_fuego_02.png A5Q2TY5SR7LRRIXGUX5ALVTLE4KS7AA
dl vfx/texturas vfx particula_glow_01.png A5Q2TY6A7QD2ATNWGNDOFJLLE4KS7AA
dl vfx/texturas vfx particula_glow_02.png A5Q2TY4JKH4PUMJQME2XMD3LE4KS7AA
dl vfx/texturas vfx particula_humo_01.png A5Q2TY7P5DEYE47XBYSZLTLLE4KS7AA
dl vfx/texturas vfx particula_humo_02.png A5Q2TYYJ2HESBTKU22J7OYDLE4KS7AA
dl vfx/texturas vfx particula_rastro_laser_01.png A5Q2TYY2VXX54TZWVOYMH4DLE4KS7AA
dl vfx/texturas vfx particula_rastro_laser_02.png A5Q2TYZ4BUYFDXAEVDF4SGDLE4KS7AA

wait
find "$G/cielo" "$G/ui" "$G/vfx" -type f -size -100c -print 2>/dev/null
echo "=== cielo: $(ls $G/cielo | wc -l), fuentes: $(ls $G/ui/fuentes | wc -l), vfx: $(ls $G/vfx | wc -l) ==="
