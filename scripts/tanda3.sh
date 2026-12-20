#!/bin/bash
B="https://raw.githubusercontent.com/R3v180/StarSmuggler-Web/18037f164bfdef3d0a467f3dfa500fd2dfc09cc0"
G="/home/z/my-project/game_assets"
mkdir -p "$G/estaciones" "$G/props"

dl() { curl -s -o "$G/$2/$3" "$B/assets/$1/$3?token=$4" & }

# estaciones
dl estaciones estaciones hangar_large_a.glb A5Q2TY667Z5KHXYD4VIYIG3LE4KXFAA
dl estaciones estaciones hangar_large_b.glb A5Q2TY6A5PZBIBUZLK4TN7DLE4KXFAA
dl estaciones estaciones hangar_round_a.glb A5Q2TY3PH2D6752ZDVQC2UDLE4KXFAA
dl estaciones estaciones hangar_round_glass.glb A5Q2TYYTA3AOPHGKCCYBD33LE4KXFAA
dl estaciones estaciones hangar_small_a.glb A5Q2TY6QCMTUZCNPI4SRNIDLE4KXFAA
dl estaciones estaciones gate_simple.glb A5Q2TY4FGCP4AR64VUUCORTLE4KXFAA
dl estaciones estaciones gate_complex.glb A5Q2TY2KJRVE6WHYDYTPGRTLE4KXFAA
dl estaciones estaciones satellite_dish.glb A5Q2TY3S2V5VOOANKZUN7ATLE4KXFAA
dl estaciones estaciones satellite_dish_large.glb A5Q2TY6UTBE53LWT5SRHF7DLE4KXFAA
dl estaciones estaciones satellite_dish_detailed.glb A5Q2TYZFROVMKGCKPEOMCWDLE4KXFAA
dl estaciones estaciones structure.glb A5Q2TY32J4A2NVRFORVWMLLLE4KXFAA
dl estaciones estaciones structure_detailed.glb A5Q2TYZANLIXCMZ66DSZVKLLE4KXFAA
dl estaciones estaciones structure_closed.glb A5Q2TY527DSFKWRLWRCO3PLLE4KXFAA
dl estaciones estaciones structure_kst.glb A5Q2TY6A3TSLE3RKLE4CPGTLE4KXFAA
dl estaciones estaciones structure_kst_colormap.png A5Q2TYYVLDZDMG3EAE7RRIDLE4KXFAA
dl estaciones estaciones supports_high.glb A5Q2TY4KSRCMLSTYFYZPQX3LE4KXFAA
dl estaciones estaciones supports_low.glb A5Q2TY57DWF4KJ4SLSV3I3LLE4KXFAA
dl estaciones estaciones barrels_rail.glb A5Q2TYZQ7K4GHE4I4FM7WBLLE4KXFAA
dl estaciones estaciones pipe_ring_kst.glb A5Q2TY5FQQBLE3BQMO3AAR3LE4KXFAA
dl estaciones estaciones pipe_ring_kst_colormap.png A5Q2TY44C22PD744T3VKG43LE4KXFAA

# props
dl props props container_small.glb A5Q2TYZRIJYOMWGDUBL42Y3LE4KXHAA
dl props props pickup_crate.glb A5Q2TYYL3KZ6HPU7VTYKL5DLE4KXHAA
dl props props pickup_crate_Atlas.png A5Q2TY26ULDULKX3COHFAC3LE4KXHAA
dl props props pickup_crate_pp.glb A5Q2TYYGY7MON4PTRR76NODLE4KXHAA
dl props props pickup_crate_pp_Atlas.png A5Q2TY265A5HQAYU6CGK47DLE4KXHAA
dl props props crate_pp_03.glb A5Q2TYZPANQQX7BHIQYWSK3LE4KXHAA
dl props props crate_pp_03_Atlas.png A5Q2TY2BOORAX3T5U63ZVD3LE4KXHAA
dl props props barrels.glb A5Q2TY6WBFMHXD2QK3PSNDDLE4KXHAA
dl props props barrel.glb A5Q2TY2MY5JD4OSGQ5KQJSTLE4KXHAA
dl props props container.glb A5Q2TYY5YL6EA2RQQKFOXPDLE4KXHAA
dl props props container_colormap.png A5Q2TY2T3C2XE4TNH3ZDNADLE4KXHAA
dl props props container_flat.glb A5Q2TYZCYDESMVSDNYXD6DTLE4KXHAA
dl props props container_flat_colormap.png A5Q2TY56VNOAKYZEEPXWO43LE4KXHAA
dl props props container_wide.glb A5Q2TYY5A746TW3FNGPWT4LLE4KXHAA
dl props props container_wide_colormap.png A5Q2TY2EDOH5WVAEENAUFO3LE4KXHAA
dl props props container_tall.glb A5Q2TY7R5HXHEP2TPT46EXLLE4KXHAA
dl props props container_tall_colormap.png A5Q2TY3G7DFOVEQOYGE2AKTLE4KXHAA
dl props props scifi_container.glb A5Q2TY2BCEZ4Q3ZKA6SRRE3LE4KXHAA
dl props props lootbox.glb A5Q2TY4CBVRGJXOGQCVUIITLE4KXHAA
dl props props turret_single.glb A5Q2TY2RK6VE5F6A35CEMWLLE4KXHAA
dl props props turret_double.glb A5Q2TY36HP5REHDELUJEPFLLE4KXHAA
dl props props cannon_turret.glb A5Q2TY7UW6JMCATEKNJ3IITLE4KXHAA
dl props props cannon_turret_Atlas_Pirate.png A5Q2TY4E6RPPMJNXI42QEXDLE4KXHAA
dl props props machine_generator.glb A5Q2TY4HGWLGVUGGKTBGDP3LE4KXHAA

wait
echo "=== estaciones: $(ls $G/estaciones | wc -l), props: $(ls $G/props | wc -l) ==="
find "$G/estaciones" "$G/props" -type f -size -100c -print 2>/dev/null