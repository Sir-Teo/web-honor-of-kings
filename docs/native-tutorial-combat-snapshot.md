# Passive tutorial combat snapshot

`tools/extraction/build_native_tutorial_snapshot.py` reproduces `/Users/teodev/Developer/hok-reference/recovered/tutorial-combat-snapshot.json` from retained SHA-verified procfs captures. It makes no live reads or target calls. Each included receipt carries its actual timestamp; filename `0332` is only the task label. Captures are non-atomic.

The source code/metadata are12.1.1.6. Startup merged the12.1.1.7 resource diff. The visible Solarus tutorial and its modifiers qualify these observations; they are not normal-match defaults.

| Observed field | Value | Binding |
|---|---:|---|
| GameRoot | `0x718ec47000` | Parent's tagged holder capture |
| ActorRoot config/type/camp |169/0/1 | Typed unique hero at`0x719067ea48`, generation9 |
| FrameSynchr integer interval |66ms | Root+3a0→`0x719082f630`, field+58; rational+70/+78=1/1 |
| Current HP |3362 | ValueProperty+ b8 decoded ROR13 |
| Current movement speed raw |3751 | PlayerMovement+c0 decoded ROR13 |
| Current Magic energy |600 | ValueProperty+48 energy handle→Magic+48 decoded ROR13 |
| Basic slot/rank |0/1 | SkillComponent+c0→slot, slot+a8/+10 |
| Basic config ID/base CD |16900/950ms | Slot+e0→config+88→table62 row; raw CD+c0 |

Package-evidence independently named the actual heap-copied ActorRoot vtable through its class getter. The later independent host getter trace binds GameRoot+2c8/context+a8 to HostPlayer71908469e8, then HostPlayer+e0 to this exact actor/generation. Retained host-node receipts are`/Users/teodev/Developer/hok-reference/recovered/tutorial-host-node-proof.json` and`tutorial-host-actor-source-proof.json`.

Current Magic energy is supported by BaseEnergy setter2f733b4:2f733f8..408 decodes energy+48 as the previous/current quantity before comparing and clamping a new value. The runtime Magic virtualb0 targets2f73658 and obtains the maximum through property31. Property31's raw base is600; no effective-maximum claim follows solely from that base.

Property15 contains base3700 and percent140; the simple expression`trunc(3700*10140/10000)=3751` corroborates the separately observed movement field. Property1 has base166 and extra-flat12. Property18 has base1000 and extra-flat140, but total cache+8c is0 and its modifier-list count+104 is5. The exact total getter2c2e208 checks flag140, reads cache8c and then recomputes with further owner/modifier processing. Therefore1140 is not an observed effective property18. The corresponding illustrative source-CD stage`trunc(9500000/11140)=852ms` is conditional, not an observed current cooldown or attack interval. No getter was invoked, and the slot's current calculated-CD cache remains unbound.

The retained snapshot stores inputs and receipts rather than changing the normal browser profiles. See`docs/native-fixed-clock.md` and`docs/native-basic-attack-cooldown.md` for the source consumers and their limits.
