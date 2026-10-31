# Recovery source graph and remaining runtime work

[recovery-source.json](../public/reference/native-combat/recovery-source.json) retains both packaged Recovery skills, three exact combine rows, five decoded AGE programs, source binary bytes/hashes, and the registered property schemas used by the decoder. This is a configuration/asset discovery checkpoint; it does not change Recovery in Game.

All three selected Hero configurations store90000 in slot5. Skill90000 configures30000ms cooldown and root `commonresource/Heal1`; skill90003 configures60000ms and `commonresource/Heal5v5`. The retained English description for both says recovery over5seconds. A live mode replacement from90000 to90003 has not been established.

Both roots declare300ms and contain a zero-time self HitTrigger, SkillCDTrigger and sound event. Heal1 requests90000 and900009; Heal5v5 requests90019. Their named configured function inputs are:

| Combine | Configured duration | Function | Frequency | First parameters |
| --- | --- | --- | --- | --- |
|90000 |5000ms |3 |1000ms |1,5 |
|900009 |5000ms |58 |1000ms |1,700 |
|90019 |5000ms |3 |1000ms |0,106 |
|90019 |5000ms |58 |1000ms |0,32 |

The source action clocks are separate from those configured durations. Heal1E1 and Heal1E2 declare3000ms and contain periodic tracks spanning3000ms. Heal3E1 declares10000ms; its two periodic tracks span9966ms. These values must not be replaced by a guessed five-second frame timer: the Buff context duration/rate/install path must establish how the selected action runs. The HP periodic tracks explicitly set `bOpenClientRender=true`; mana omits that field. Omitted native defaults and the render flag's consumer need their own bindings.

Unknown sound property schemas remain indexed raw payloads. A source class name is retained independently of whether its fields can be decoded. Particle references are preserved as authored strings, not claimed to be integrated visuals.

At this discovery checkpoint, active skill selection, Buff context/periodic timing and function3/58 receivers were unresolved, and the browser still used45seconds/three seconds. The later [gameplay integration](native-recovery-gameplay.md) connects configured PVP16 selection, periodic requests and damage interruption while keeping active-slot observations, full receivers and rendering parity qualified. The earlier mana-regeneration commit changes ordinary passive resource recovery separately.

Reproduce with `hok-reference/.venv/bin/python tools/extraction/build_native_recovery_source.py`. The generator authenticates complete source tables, unique row IDs, every AGE file-key join, complete binary parsing, typed property payloads, and original raw row/program digests. No native process calls or writes are used.
