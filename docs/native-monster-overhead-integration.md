# Monster overhead integration provenance

The [integration addendum](../public/reference/native-hud-overhead/monster-overhead-integration.json) is sealed after the parent production source freeze, SHA `831608919cc8c9c38e2b2ca55ea90eaaef9262fb908a8a8ea1d8b47e743866a7`.

The addendum preserves historical jungle-alternate integration proof `0da78eb448cda8ffa415c76e1b93420b56d1b46f649077deaeb8953db22f1826` and its seven dependencies. It admits exactly one old-to-new member transition: `src/native-battlefield.ts`, from `2ac4881264f01e6acc542ba6d5f02b54a7949cfc67f7f938e7736eddaf3753b1`. The other eleven historical implementation members remain checked byte-for-byte. Historical loader/effect supersession chains stay unchanged.

The terminal snapshot binds eight implementation files: the separate monster renderer, battlefield, pure planner, original mesh helper, selector, authored input/mesh profiles and `src/native-monster-overhead-mode-profile.ts`. Its source dependencies are input proof `539ae851…`, geometry proof `13f21c35…`, typed current triangle-template addendum `b6cc0c1f…`, and separately sealed `public/reference/native-hud-overhead/monster-mode-current.json` (`5a6b3dff…`). The latter binds the current-mode profile SHA `f0430689…`; its source-getter input qualifications remain intact.

The old historical test authenticates both sides of the battlefield transition through the new addendum. It continues directly checking every unaffected historical consumer. No hash assertion is skipped and no existing behavioral test is replaced.

This is production integration provenance. It does not promote browser wounded visibility, single-bar fill, affine Canvas compositing or selected prepared mode into native callback/rendering history. Native spawning, AI completion and full material/prefab rendering remain outside the seal.

Focused validation: `node --test tests/native-monster-overhead-integration.test.mjs tests/native-jungle-alternate-integration.test.mjs`. Regenerate only against this same frozen snapshot with `python3 tools/extraction/build_native_monster_overhead_integration.py --source-frozen --mode-proof public/reference/native-hud-overhead/monster-mode-current.json --mode-profile src/native-monster-overhead-mode-profile.ts --mode-sha256 5a6b3dffd6cd028f7e547bf466a67a253d8e0084f861a9919092ae343517b5ce`. Differing output is rejected; later source changes need another addendum.
