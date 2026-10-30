# Retained roster property tracks

The 16 transform-complete clips with unsupported property channels are not demonstrated blendshape animation. Sun Bin118 contributes13 such clips; Devara537 contributes3. Sun Bin's extra Run clip has the same property but incomplete Transform paths. No existing clip flags, model schema, or inspector admission were changed.

Reproduce the source ledger with:

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_roster_property_policy.py --reference /Users/teodev/Developer/hok-reference
node --test tests/native-roster-property-policy.test.mjs
```

The ledger is [property-policy.json](../public/reference/native-roster/property-policy.json). It binds the retained engine ELF hash, exact instruction ranges and range hashes, each raw/decoded clip hash, source mesh/renderer identity, source hierarchy, and raw property bindings.

Sun Bin's literal class1 `m_IsActive` is recognized by Unity's GameObject property resolver139A62C, producing resolved binding type7. Setter1399060 dispatches this to13990A0. The exact boolean is `sample > epsilon || sample < -epsilon`, where epsilon bits3A83126F are approximately0.001. This is not a0.5 threshold. Equality at either endpoint and NaN disable. EnableC6C178 and disableC6C408 write GameObject+56, the same activeSelf byte used by managed SetActive's native icall9B309C. Every retained Sun Bin property polynomial has ABC=0 and constant D=0, except Run_1 and Run_3 whose D=1. No interpolation choice changes these exact samples.

The literal relative path is `come on`. It is absent from the complete retained LOD4 hierarchy. The legacy binder1385C98 calls exact relative-path lookupF8C874 with activefilter0. Missing paths store null resolved value and owner, preserving the incoming binding type. The missing target's incoming type is now positively joined: source construction1385894 loads the class RTTI; a nonzero class pointer (necessarily true for the recognized GameObject class) reaches138581C with w10=0.1385848 stores that initial type into incoming record+18. Map insertion139BFCC..E0 copies it into source map record+20. The binder1385C80 reads that same type0, and missing-path1385CB8 leaves resolved binding+8 as0. Deferred apply1387C44 skips type0. Immediate legacy apply13895B8..D8 uses switch table2AED54[0]=0 and jumps directly to nextrecord1389568. Thus both paths bypass the property setter for this exact missing-target record. The separate single-binding resolver139AF24 does return false on an absent path, and caller13D1AE4 skips apply on false. This separate path is corroborating evidence; the positive legacy vector construction and guards above establish the retained legacy case directly.

For the retained prefab-only inspector, this exact missing path is a native no-op and can be labelled explicitly while previewing its supported Transform tracks. It must not be retargeted to a guessed node. This does not establish that actual game runtime never creates the path: scripts, particles and controllers may alter the hierarchy or trigger activation lifecycle effects. Those runtime behaviors remain unobserved. App admission remains unchanged pending parent integration.

For Devara, exact source Mesh.m_Shapes vertices/shapes/channels/fullWeights and renderer m_BlendShapeWeights are all empty. The three transform-complete clips Run_Idle, Atk8 and Spell1_Run instead have class1/customType0 attribute2086281974 and unresolved path596281193. This is exact CRC32 UTF8 m_IsActive, but the engine generic attribute-hash/name bridge is not yet proved. Other Devara clips with incomplete Transform paths retain class137, customType22, numeric attributes and unresolved path705327380. No authoritative hash decoder/property name or material target has been recovered. Near-hash guesses are excluded. No morph deltas or guessed color animation were exported.
