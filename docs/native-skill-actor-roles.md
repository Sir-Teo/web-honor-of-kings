# Native skill actor roles

The actor handle at SSF context+0 is the damage recipient. Its controller dispatch reaches its own HurtComponent and modifies its own HP. It must not be interpreted as caster merely because it is the first field.

The independent proof is [skill-actor-roles.json](../public/reference/native-combat/skill-actor-roles.json). The source entry412dda0 loads the first SSF actor, retrieves ActorRoot+158 and invokes virtual210 with HurtData. Passive installed-object reads identify +158 as a HeroControler handle, whose virtual210 is35a49a0. That body forwards to3595004, which retrieves the same controller owner's ActorRoot+1a0 HurtComponent and calls virtuale0. Both installed component owner handles point back to the observed host ActorRoot719067ea48.

The installed HurtComponent virtuale0 selects2febb14. It retains its owner handle, reads that owner's currentHP, invokes that owner's controller signed-HP-delta helper and rereads the same owner's currentHP. The helper35962b8 reads its owner's value wrapper, adds the signed delta and calls the HP setter on that same wrapper. The earlier hurt/HP proof independently identifies these getter/setter slots and normal damage subtraction.

This closes the recipient role without relying on the name or position of a caster field. SSF+18's source-stat role follows the separately traced413113c snapshot. The exact producer mapping from mark-owned P1E2 into child Action actor slots and then into SSF still needs its own join; this proof alone does not assign142900 damage or142901's property effect to an actor.

No target calls, writes or input occurred. Captures are passive and non-atomic; no successful native hit was observed. Regenerate with `tools/extraction/build_native_skill_actor_roles.py` and validate with `node --test tests/native-skill-actor-roles.test.mjs`.
