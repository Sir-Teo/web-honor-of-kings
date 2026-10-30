# Skill startup passive configuration consumer

New immutable `public/reference/native-entities/jungle-passive-config-consumer.json` is SHA-256 `9d50742bec2677dde9ec150e1b9fa719aa7436d3968a657c3a97d8335dcd77f7`. Four bounded original ARM64 fixtures execute whole `2f83520` and its real request wrapper `2f834fc`; the eventual passive allocator is a recorder. No application calls, hooks, writes or UI input were used.

The selected shared SkillComponent startup method `3683eb0` calls a separate `4ae8300` callback, then `4ae82f0 → 2f83520` at `3683fa4`. The latter reads the owner ActorRoot's `C8` configuration object fields `A4/A8/AC/B0/B4` in order. Exactly zero is skipped. Repeated and negative signed IDs are forwarded. Wrapper `2f834fc` selects ActorRoot `170` → SkillComponent `3d8` PassiveHolder and forwards each ID to `4ae1bc8 → 2f23b78`, with arguments `3`, ActorRoot global ID `34`, and `16`. SkillComponent `48` is a separate list manager and must not be used as the passive holder.

`nativeJunglePassiveConfigRequestsPrepared` implements only this ordered request boundary. It requires prepared owner/config/Skill/holder values after the preceding callback, and no callback mutation. The native method reloads its configuration after every nonzero request; a snapshot helper cannot reproduce arbitrary reentrant changes.

Current EU capture binds hero169's selected shared SkillComponent `78` method identity, not a monster or an observed startup execution. The packaged monster passive list has not yet been joined to actual ActorRoot `C8` fields `A4..B4`. Context remap, row lookup, creation and activation downstream of `2f23b78` remain separate. The helper does not claim that a request installs or activates passive50028.
