#!/bin/bash
B="https://raw.githubusercontent.com/R3v180/StarSmuggler-Web/18037f164bfdef3d0a467f3dfa500fd2dfc09cc0"
G="/home/z/my-project/game_assets"
mkdir -p "$G/audio/sfx" "$G/audio/ui" "$G/audio/music"

dl() { curl -s -o "$G/audio/$1/$2" "$B/assets/audio/$1/$2?token=$3" & }

# sfx
dl sfx atraque_estacion_01.ogg A5Q2TY4IMWEFSSGKJO4DK4DLE4KZXAA
dl sfx atraque_estacion_02.ogg A5Q2TY5QCY5KYHLYIT75DJLLE4KZXAA
dl sfx boost_propulsion_01.ogg A5Q2TY5ZOI7KXIM3WJD6V23LE4KZXAA
dl sfx boost_propulsion_02.ogg A5Q2TY6IGD4KSEUIUOOY6QLLE4KZXAA
dl sfx canon_iones_01.ogg A5Q2TY3KZOVY7HZMYFC6MD3LE4KZXAA
dl sfx canon_iones_02.ogg A5Q2TYYES2MOIKVOGXDGVVDLE4KZXAA
dl sfx despegue_estacion_01.ogg A5Q2TYZXAED6NLVFHBRKQ33LE4KZXAA
dl sfx despegue_estacion_02.ogg A5Q2TY5RROVQEYOP6U52YYLLE4KZXAA
dl sfx escaner_ping_01.ogg A5Q2TYZSQMZRSX4HFG6BYYTLE4KZXAA
dl sfx escaner_ping_02.ogg A5Q2TY6DKNAY7NWCWUWYCR3LE4KZXAA
dl sfx explosion_grande_01.ogg A5Q2TY33QACO7BKSNOWP223LE4KZXAA
dl sfx explosion_grande_02.ogg A5Q2TY666C7FV5B656EXWMTLE4KZXAA
dl sfx explosion_pequena_01.ogg A5Q2TY6PQ6PC42QP6I7TFL3LE4KZXAA
dl sfx explosion_pequena_02.ogg A5Q2TY5VRIDMGVDMUH377OLLE4KZXAA
dl sfx impacto_casco_01.ogg A5Q2TY5NOZXIBXGUFWSRFD3LE4KZXAA
dl sfx impacto_casco_02.ogg A5Q2TY4CKG4Y4U6HHPDV5JLLE4KZXAA
dl sfx impacto_casco_03.ogg A5Q2TYY4GLSUJC3WGVNT5DTLE4KZXAA
dl sfx impacto_escudo_01.ogg A5Q2TY5POPOEM3SPTBLPPXDLE4KZXAA
dl sfx impacto_escudo_02.ogg A5Q2TYZWNON5LU4ELO7JWOLLE4KZXAA
dl sfx impacto_escudo_03.ogg A5Q2TY6L3OW3XO3VCKU2VSDLE4KZXAA
dl sfx laser_enemigo_01.ogg A5Q2TY5UNIZ7FHLSN2C7IEDLE4KZXAA
dl sfx laser_enemigo_02.ogg A5Q2TY5PV7ZOHEVR7BDK3KTLE4KZXAA
dl sfx laser_jugador_01.ogg A5Q2TY2YA6FAWR3UMAG6TIDLE4KZXAA
dl sfx laser_jugador_02.ogg A5Q2TY3LF4G7JSDD2U7W76TLE4KZXAA
dl sfx laser_jugador_03.ogg A5Q2TY7TEGDYQ24TIFCSAPDLE4KZXAA
dl sfx motor_loop_01.ogg A5Q2TYYWECKHSBID2LKN42DLE4KZXAA
dl sfx motor_loop_02.ogg A5Q2TY2FVKXMMGU7YJGLMJLLE4KZXAA
dl sfx rayo_tractor_loop_01.ogg A5Q2TY3544PHIXNY2QQOUYTLE4KZXAA
dl sfx rayo_tractor_loop_02.ogg A5Q2TYY5RHKMU7VEGWDFHJLLE4KZXAA
dl sfx salto_hiperespacial_01.ogg A5Q2TY36YDQ6B7SLOGRVCLDLE4KZXAA
dl sfx salto_hiperespacial_02.ogg A5Q2TY2G34NRUYBKXX4JKDTLE4KZXAA

# ui
dl ui ui_alarma_patrulla_01.ogg A5Q2TY7FBKSOQZNLE2NYDS3LE4KZZAA
dl ui ui_aviso_calor_01.ogg A5Q2TY77AIEOBACNQYO5LG3LE4KZZAA
dl ui ui_clic_01.ogg A5Q2TY4MTPOLXRKKDJ6JP2DLE4KZZAA
dl ui ui_clic_02.ogg A5Q2TY3NUBVNNHO56PXPLR3LE4KZZAA
dl ui ui_comercio_01.ogg A5Q2TY2FDJAJGL73AVVWA33LE4KZZAA
dl ui ui_comercio_02.ogg A5Q2TY4AKUA5WIKETR3KB6LLE4KZZAA
dl ui ui_confirmar_01.ogg A5Q2TY4DB2PJRBYEIGZU6N3LE4KZZAA
dl ui ui_confirmar_02.ogg A5Q2TYZVPISHPFEVUJB6H3DLE4KZZAA
dl ui ui_error_01.ogg A5Q2TYZXQZSYAU3PTYVCH7LLE4KZZAA
dl ui ui_error_02.ogg A5Q2TY2NDIALXM3KM253QR3LE4KZZAA
dl ui ui_hover_01.ogg A5Q2TY3HKN3YUPACL463GBTLE4KZZAA
dl ui ui_hover_02.ogg A5Q2TY27LYWP4PGZKDSAWFLLE4KZZAA
dl ui ui_notificacion_contrato_01.ogg A5Q2TYYSQZZA5WD6LMN2KVLLE4KZZAA
dl ui ui_recoger_contenedor_01.ogg A5Q2TY5GQYJBEZRO5CHEOVDLE4KZZAA
dl ui ui_recoger_contenedor_02.ogg A5Q2TYZS2C5XVETKRCDOTCTLE4KZZAA

# music
dl music musica_combate_01.ogg A5Q2TY7FGDVMCR37QXL4V23LE4KZVAA
dl music musica_combate_02.ogg A5Q2TYZQ2BB2WQ3ACSVPZ2LLE4KZVAA
dl music musica_menu_principal.ogg A5Q2TY6LPDOWAMSYYPYBS33LE4KZVAA
dl music musica_sector_peligroso.ogg A5Q2TY72VKDRUBGGIVOOVK3LE4KZVAA

wait
echo "=== sfx: $(ls $G/audio/sfx | wc -l), ui: $(ls $G/audio/ui | wc -l), music: $(ls $G/audio/music | wc -l) ==="
find "$G/audio" -type f -size -100c -print 2>/dev/null
du -sh "$G"