#!/bin/bash
B="https://raw.githubusercontent.com/R3v180/StarSmuggler-Web/18037f164bfdef3d0a467f3dfa500fd2dfc09cc0"
G="/home/z/my-project/game_assets"
mkdir -p "$G/naves" "$G/entorno"

dl() { curl -s -o "$G/$2/$3" "$B/assets/$1/$3?token=$4" & }

# naves jugador + NPC
dl naves naves craft_cargo_b.glb A5Q2TY7A2BHW4WQX327SV6TLE4KU5AA
dl naves naves space_truck.glb A5Q2TY2KGW6IK3WZ2NOIN6TLE4KU5AA
dl naves naves space_truck_spacebits_texture.png A5Q2TY4IKQSBSQP7KPNMVKLLE4KU5AA
dl naves naves striker.glb A5Q2TY5BIRAWCNEYME3A53TLE4KU5AA
dl naves naves striker_Striker_Orange.png A5Q2TYZN6JMABKOQTKOKOVTLE4KU5AA
dl naves naves insurgent.glb A5Q2TY2DCVOHWVGSQKQWIJLLE4KU5AA
dl naves naves insurgent_Insurgent_Orange.png A5Q2TYZOQPUAJYU72DVCSWDLE4KU5AA
dl naves naves omen.glb A5Q2TY55EALFQSKLLVZBNCTLE4KU5AA
dl naves naves omen_Omen_Orange.png A5Q2TY7JRVSWQ2YPQYPFTH3LE4KU5AA
dl naves naves dispatcher.glb A5Q2TY7CIWTKHIFSZ25LRTDLE4KU5AA
dl naves naves dispatcher_Dispatcher_Orange.png A5Q2TY2UXQXE6DTG3VRKLYTLE4KU5AA
dl naves naves imperial.glb A5Q2TY56LMQWIUU5W34ZOODLE4KU5AA
dl naves naves imperial_Imperial_Orange.png A5Q2TY7E7C57HKEMXGIHD3DLE4KU5AA
dl naves naves challenger.glb A5Q2TYZ42JZ5R5RKW75OXK3LE4KU5AA
dl naves naves challenger_Challenger_Orange.png A5Q2TY6QNAWFQ3YDRCPGVLTLE4KU5AA
dl naves naves zenith.glb A5Q2TY52CXWM6AMZNZF65TTLE4KU5AA
dl naves naves zenith_Zenith_Orange.png A5Q2TY6EUU2FN6VF4HYSDZDLE4KU5AA

# entorno: asteroides
dl entorno entorno meteor.glb A5Q2TY7FISUG3U5ZROYO7WTLE4KUZAA
dl entorno entorno meteor_detailed.glb A5Q2TY4XPEPTWNA3DWH57XDLE4KUZAA
dl entorno entorno meteor_half.glb A5Q2TY2MZ453JMJK5DS7HG3LE4KUZAA
dl entorno entorno rock_large_1.glb A5Q2TY3ZGEJH7TDZGL33JNDLE4KUZAA
dl entorno entorno rock_large_1_Atlas.png A5Q2TY67H676WBM6G7P5KWLLE4KUZAA
dl entorno entorno rock_large_2.glb A5Q2TY3AIADHACNIGK5TKV3LE4KUZAA
dl entorno entorno rock_large_2_Atlas.png A5Q2TY72LVOUJDBBBJUPYG3LE4KUZAA
dl entorno entorno rock_large_3.glb A5Q2TY7RGHNXC5ZCLTYFPQDLE4KUZAA
dl entorno entorno rock_large_3_Atlas.png A5Q2TY27A3J352WZYEJO2TDLE4KUZAA
dl entorno entorno rock_large_a.glb A5Q2TY25CYRKJAUZOUQSK2DLE4KUZAA
dl entorno entorno rock_large_b.glb A5Q2TYY6BYWMTESVPLXHJ4LLE4KUZAA
dl entorno entorno rocks.glb A5Q2TY3XM6YB32W53GCFZILLE4KUZAA
dl entorno entorno rocks_colormap.png A5Q2TY7PX7SFLHSWDE2TOPLLE4KUZAA

# planetas de fondo
dl entorno entorno planet_1.glb A5Q2TYZZEKMTOZMXHBEXJXTLE4KUZAA
dl entorno entorno planet_1_Atlas.png A5Q2TY3BSU5LCRRE46TFV4TLE4KUZAA
dl entorno entorno planet_2.glb A5Q2TY3RKZ3T3OS4WOIEDMDLE4KUZAA
dl entorno entorno planet_2_Atlas.png A5Q2TY2XKHDR3EXNI4GGGLLLE4KUZAA
dl entorno entorno planet_5.glb A5Q2TY4LK56LNDANKS7I6K3LE4KUZAA
dl entorno entorno planet_5_Atlas.png A5Q2TY5QG77WJTZOQT2YAETLE4KUZAA
dl entorno entorno planet_8.glb A5Q2TYY7O3J3K7EMC6O3OLDLE4KUZAA
dl entorno entorno planet_8_Atlas.png A5Q2TYYMW23D76H6JVPJ2VLLE4KUZAA

wait
echo "=== naves: $(ls $G/naves | wc -l), entorno: $(ls $G/entorno | wc -l) ==="
find "$G/naves" "$G/entorno" -type f -size -100c -print 2>/dev/null