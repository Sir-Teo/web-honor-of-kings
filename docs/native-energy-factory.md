# Native energy class selection

The normal source initializer selects native `Magic` for Angela142 and HouYi169, and `NoEnergy` for Arthur166. This is a source configuration and class-factory proof, without creating a battle actor or interacting with the legal gate.

Reproduce: `tools/extraction/inspect_native_energy_factory.py --reference /Users/teodev/Developer/hok-reference` with the reference Python environment. The output is `public/reference/native-equipment/energy-factory.json`; it validates26 retained capture receipts, exact source bytes, relocation bindings and registered attribute values.

## Table and hero input

Managed heroEnergyDatabin.FindByKey53F5F64 passes native tableID58 and copies176 bytes. The native table58 resident buffer is8924 bytes and equals source60094E31F262C6A3 byte for byte, SHA256211f039098882a6fa6b3224ffd1c12cfb8d3a06ebd686de42768f0f63fdc1b45. It has48 records at152-byte header offset. Record0 has key0 and factory type0 at+4; record1 has key1 and factory type1.

The retained hero policy binds raw ResHeroCfgInfo dwEnergyType to offset1F4: Angela0, Arthur1, HouYi0. Native copy2A1C520 loads raw+1F4,2A1C528 loads the static-data destination and2A1C538 writes that unchanged value at static+30. The exact copy is retained in the hero-data agent's movement-native-hero-static-copy capture and joined into this ledger.

## Factory and registration

The normal ValueComponent wrapper initializer2FCB7E4 continuation calls slot4AE6EA0 at2FCBA54, passing its ActorRoot reference at wrapper+10 and explicit key0. Source body2F72D54 substitutes ActorRoot+C8 static+30 for that zero argument. It looks up the hero-energy row, reads row+4 and passes it to class factory2B3EAB4. The returned handle is installed into wrapper+48 at2FCBACC.

Class factory2B3EAB4 uses the lazy type map getter21F4C58. Its initializer member at4A20ED0 points to2B3E964. That constructor enumerates BaseEnergy subclasses with EnergyAttribute, retrieves the attribute, reads its integer at+C and registers that integer against its class descriptor. At the retained legal gate the lazy map global4D6EC98 is null; the mapping is established from its constructor and registered descriptors, without calling it.

Registered descriptor7373D96790 has exact name `Magic` and an EnergyAttribute with key0. Descriptor7373D98010 has exact name `NoEnergy` and the same attribute type with key1. The retained attribute vtable maps its type accessor to the registered `EnergyAttribute` class. Attribute values are direct integer fields, not inferred from class-name similarity.

Magic's descriptor factory160→3A5EC90→3A5EBD8 uses member pair49EE450→3A88400→3A883F0 and initializer4A1CC10→2F755B4. Its constructor writes vtable476B4C8 at2F755CC. NoEnergy follows descriptor factory160→3A5EBCC→3A5EB14, pair49EE440→3A883E4→3A883D4, initializer4A1CC00→2F758B8, whose constructor writes vtable476B650 at2F758D0.

## Equipment MP behavior

Magic virtualE8 resolves2F754A0 and returns true. NoEnergy virtualE8 resolves2F73794 and returns false. The item application412581C tests this predicate before its MP31/32 application and rescaling branches. Thus the configured Arthur NoEnergy branch skips those MP equipment changes; the source does not give him a new mana pool merely because an item contains dwMagicPoint.

The Magic setter virtual98 reaches2F733B4, clamps a requested value to0..virtualB0Maximum at2F7344C..2F73460, then delegates actual writing to virtual130. Its B0 maximum getter resolves2F73658, reads the ActorRoot ValueComponent property31 at+6F0 and uses the normal property getter. Hooks, special delegated writes and per-property overrides remain separately qualified. Pool half-up rescaling and per-ingredient transition order are covered in native-equipment-stat-application.md.

This proof covers the normal configured factory chain. It does not claim an active actor was observed, every special wrapper override was eliminated, or the mana HUD's visibility policy is identical to the equipment predicate. Mana sprite selection and UI hiding require their own consumers.

## HUD visibility consumer

Managed Hud3DEnergyComponent.refreshHudValueData68831F0 calls ValueLinkerComponent.ShouldShowEnergyHud5B9FD40 at6883384. A true result activates the EnergyFore node at6883390..68833A0; false deactivates it at68834B8..68834CC through GameObjectPuertsExtension.CustomSetActive. The existing energy-policy ledger binds this component's field50 to EnergyFore.

ShouldShowEnergyHud dispatches a managed resource-context virtual method at class slot1D8 from ValueLinkerComponent+50. The configured context binding is now proved independently: generic EnergyCreater<EnergyLogic,EnergyAttribute> falls back to EnergyLogic for key0, while attribute key1 constructs NoEnergy. Their slot10 methods return true/false respectively; cost uses separate slot11. The proof preserves both exact metadata generic arguments, all registered attributes and vtable entries. This does not equate the managed HUD method with native MagicE8.

In the ordinary path without a secondary energy widget, refresh selects configured state0. Magic's exact state0 sprite is Battle_blueHp; state1 is empty. The node's authored Battle_BuleMp is replaced at runtime. Current/maximum feeds its horizontal fill when maximum>=1, otherwise0. The browser connects this ordinary configured profile for Angela/Hou Yi and hides it for Arthur. Active native actor contexts, secondary energy, factory hot updates and later overrides remain unobserved. See `public/reference/native-hud-overhead/energy-visibility.json`, `src/native-energy-hud-policy.ts` and `native-energy-hud-validation.json`.
