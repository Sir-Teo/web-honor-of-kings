# Packaged native HUD texture evidence

The global Android APK 12.1.1.6 supplies the textures exported to `public/assets/native/hud`. `native-hud.json` links each PNG to its exact serialized file, 64-bit string object ID, serialized file SHA256, original texture format/dimensions, normalized resource-stream path/key/hash, and checked byte extent. PNGs use the packaged format decoder with UnityPy's vertical flip. `hud-prefab-associations.json` records matching source image paths and sprite/LOD assignments from four packaged battle UI prefabs, with their file hashes. These associations do not prove which variant is currently active at runtime.

Reproduce with:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/export_native_hud.py /Users/teodev/Developer/hok-reference/volume-0 public/assets/native/hud
```

The script queries the SQLite catalog and opens only selected serialized assets and exact dependencies. It does not load the full object inventory.

| Texture | Size | Observed content / use evidence |
|---|---:|---|
| Battle_commonAttack.png | 216×216 | Blue/gold circular sword attack button, visually verified |
| Battle_rockingBar.png | 152×152 | Native joystick texture; exact same-name Sprite linkage |
| Battle_rockingBarBg_Half.png | 120×120 | Native joystick background texture; exact same-name Sprite linkage |
| Battle_skillFrameBg_new.png | 134×134 | Native skill frame background; exact same-name Sprite linkage |
| Battle_BackBar.png | 340×16 | Native recall/back progress bar texture; exact same-name Sprite linkage |
| Battle_AttackOrgan.png | 110×110 | Native structure attack texture; exact same-name Sprite linkage |
| MiniMap_Atlas.png | 1024×1024 | Visually verified atlas of markers/emblems, not the complete terrain background |
| BloodBar_Atlas.png | 512×512 | Visually verified HUD bar/emblem atlas; individual health-bar region association remains unresolved |
| Battle_Atlas.png | 1024×1024 | Packaged battle UI atlas |

Seventeen texture objects and twenty-one exact sprite associations were recovered with zero export errors. Two same-name button textures come from distinct serialized objects, so the exporter disambiguates filenames with file keys. Do not choose between them solely by name. The metadata preserves both identities.

The minimap atlas exposes seven explicit Sprite objects: `Img_Map_Tower_Supply`, `Icon_xiaozhuzai`, `Battle_Bg_MapHuiCheng`, `Icon_yuangubaojun`, `Icon_Dalong2`, `Icon_heianbaojun`, and `Icon_Xiaolong`. Their exact source `textureRect`, pivot, offsets, borders, packing settings and top-left `pngRect` are retained. Other visible marker regions lack explicit Sprite associations in this export; no regions were guessed or cropped. Unit-marker, bar, and terrain-background selection still requires the native UI3D atlas/mesh metadata or runtime observation.

The recovered prefab image components link minimap assets to `Assets/Art_Resources/UI3D/MiniMap_3DUI/Atlas/MiniMap_Atlas.png`. Other components expose source image paths and LOD atlas paths. This is useful structural evidence, while source texture names alone do not establish exact control positions, nine-slice behavior, color tint, dimensions on screen, or runtime selection. No application code was changed during acquisition.
