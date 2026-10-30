# Alternate-scene configured behavior inventory

The append-only `native-jungle-combat/alternate/behaviors.json` profile starts from serialized scene key `1cd66375ce632345`, not a claimed current runtime scene. It retains every ActorType1 Spawner/SpawnerList entry and exact TheActorMeta, then joins its27 distinct cfgIDs to available table74 difficulty rows. Source serialized difficulty and available difficulty1 remain separate. It does not establish native UID offsets, runtime group mapping, actual actor installation, spawn or AI activation.

26 exact ActorInfo literals resolve. Config16410 keeps its unresolved source literal (including its existing `.actorinfo` suffix); no text repair is made. New cfg164101 has an explicitly empty BtResourcePath, so it has no inferred tree. Cfg16411 and1642 select `BTMonsterBaozou`;266060 and266061 select `BTMonsterPassive`;2660142 and266023 select the distinct `BTMonsterPassive_zhanzhuang_movable`, key7527b3fb07ae5408. Other resolved configs select the already retained ordinary/buff/boss families. This alternate set has five unique trees because the stationary/movable lizard tree replaces the primary Lizard tree.

The full new lizard XML is retained. It contains range tests, CanMove calls and completion waits but has no authored `MoveToActorByAttackRange` call. Its out-of-range branch must not inherit that method from the primary Lizard tree merely because both use the same model family. Exact ordered ASTs/properties remain authoritative; source names are not execution observations or proven native composite semantics.

The primary behavior proof and configured actor profile remain unchanged. The alternate profile reuses their positive native BtResourcePath loader evidence and carries the same unresolved ObjAgent method-binding/composite-scheduling qualifications. No AI cadence API or Game import is added.

Generate: `python3 tools/extraction/build_native_jungle_alternate_behaviors.py`.
Verify: `node --test tests/native-jungle-alternate-behaviors.test.mjs`.
