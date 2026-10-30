# Current typed Sprite3D triangle template addendum

The [new addendum](../public/reference/native-hud-overhead/monster-sprite-template-current.json), SHA `b6cc0c1f61bb4a86de5c268576c04d781581240b957aca7f5fd4eebca5b4443e`, positively binds the geometry helper's prepared template to an existing native static array. The earlier mesh proof `13f21c…` is unchanged.

The guarded passive capture follows the source global `F1B2DF8` to a class named `Sprite3D` in the empty namespace, class `+B8` to statics, and statics `+38` to an existing `System.Int32[]`. Its class exactly matches the cctor allocation TypeInfo at `ED59DA8`. Its length is six and values are `[0,1,2,3,2,1]`. All 39 begin/end receipt pairs, current cctor/fill source bytes, used mappings, paused host generation and frame guards pass. No class initializer, array copy, mesh generation or other target function was invoked.

Metadata confirms Sprite3D type definition **30311**, field `249290 s_quadVertexIndices`, type index `0x86E8`, token `0x04003616`. Type 30304 is its nested mirror enum and is not used as the class admission. The cctor installs the initialized six-entry array at statics `+38`, and horizontal fill copies that field. The current bytes therefore admit the same template for the conditional mesh/planner contract. They do not recover the original field-initializer blob or establish initialization history, active monster HUD selection, visibility or final rendering.

Regenerate with `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_monster_sprite_template.py`. Focused validation: `node --test tests/native-monster-sprite-template.test.mjs`.
