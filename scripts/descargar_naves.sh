#!/bin/bash
# Descarga de naves de StarSmuggler-Web usando URLs firmadas frescas
BASE="https://raw.githubusercontent.com/R3v180/StarSmuggler-Web/18037f164bfdef3d0a467f3dfa500fd2dfc09cc0"
DIR="/home/z/my-project/game_assets/naves"
mkdir -p "$DIR"
cd "$DIR"

declare -A FILES=(
  ["craft_cargo_b.glb"]="A5Q2TYZI4UBQZQVT7BZWR2TLE4KJNAA"
  ["space_truck.glb"]="A5Q2TY3GGJ6Q4KVWJ5YMGKTLE4KJNAA"
  ["space_truck_spacebits_texture.png"]="A5Q2TY6DJATV44CL5BR5MG3LE4KJNAA"
  ["striker.glb"]="A5Q2TYYBRNIT2YFWJ33TLLDLE4KJNAA"
  ["striker_Striker_Orange.png"]="A5Q2TYYDISGAFZDNJBBLVKLLE4KJNAA"
  ["insurgent.glb"]="A5Q2TY4YCNUYYOYL2SZ3VRDLE4KJNAA"
  ["insurgent_Insurgent_Orange.png"]="A5Q2TY5U6GSURPUKGC34SS3LE4KJNAA"
  ["omen.glb"]="A5Q2TY3HOD7WKZBJYLR62FLLE4KJNAA"
  ["omen_Omen_Orange.png"]="A5Q2TY6ASDT6JA2E6VM5STDLE4KJNAA"
  ["dispatcher.glb"]="A5Q2TYZ6ETJGQJXDRPAIRPTLE4KJNAA"
  ["dispatcher_Dispatcher_Orange.png"]="A5Q2TY56TFO6VREQ56NWMTDLE4KJNAA"
  ["imperial.glb"]="A5Q2TYZU2V6AXVSJSRFQTOLLE4KJNAA"
  ["imperial_Imperial_Orange.png"]="A5Q2TY5HXKLY4IR6LHTHKFTLE4KJNAA"
  ["challenger.glb"]="A5Q2TY2O46KYUN6L2UWWPJTLE4KJNAA"
  ["challenger_Challenger_Orange.png"]="A5Q2TYZLD5WJWGAOPJXSNF3LE4KJNAA"
  ["zenith.glb"]="A5Q2TYYULOS6JID3RMHEJMDLE4KJNAA"
  ["zenith_Zenith_Orange.png"]="A5Q2TY66WRQJVYMU3XSFBWTLE4KJNAA"
  ["spitfire.glb"]="A5Q2TYZSAUAUQRCVBKDPOQTLE4KJNAA"
  ["spitfire_Spitfire_Orange.png"]="A5Q2TYZ75VVPQKPIGG5N27TLE4KJNAA"
)

cp /home/z/my-project/assets_repo_test/craft_cargo_a.glb "$DIR/" 2>/dev/null

OK=0; FAIL=0
for name in "${!FILES[@]}"; do
  url="$BASE/assets/naves/$name?token=${FILES[$name]}"
  code=$(curl -s -o "$name" -w "%{http_code}" "$url")
  if [ "$code" == "200" ]; then OK=$((OK+1)); else FAIL=$((FAIL+1)); echo "FALLO $code: $name"; rm -f "$name"; fi
done
echo "OK: $OK / FALLO: $FAIL"
ls -la "$DIR"
