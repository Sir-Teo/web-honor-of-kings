# Managed skill replacement timer presentation

The retained named handlers forward timer presentation data rather than directly
updating the native replacement timer. `FightForm.OnActorSkillChangeLeftTimeChanged`
at `658ac3c` checks the view and self-actor predicate, then forwards payload
words `8/c/10` as slot, left time and total time. The death-interaction handler
at `6548cb0` checks its view, enabled flag and actor identity before the same
forwarding. The named watch handler at `6555bb8` is a single `RET`.

Their shared original ELF relocation `e9f6e18 → 62ead84` reaches
`CSkillButtonManager.UpdateComboEffect`. It resolves the button, checks its
image, subtracts manager offset `1ec` from left and total, requests
`SkillButton.DealComboEffectTimer`, and conditionally toggles the combo effect
according to positive adjusted time and current visibility. The deal-timer body
at `62f7510` writes UI fields `12c/130` and adds/removes `CTimerManager` timers.

The independently named `SkillButton.SmoothUpdateCombo` at `62f771c` subtracts
truncated float32 `UnityTime.deltaTime * 1000`, clamps the remaining UI value to
zero, and forwards remaining divided by total (or 1 for a zero total) to
`ImageExtension.CustomFillAmount`. That UI clock is distinct from the native
Actor/AGE replacement clock. Original whole-body host fixtures cover eight
UpdateComboEffect cases and five smoothing cases with explicit lookup, Unity,
display, time and fill endpoints. Six additional original DealComboEffectTimer
fixtures distinguish restart, retention and removal. A positive partial-time
packet preserves an existing timer's cached UI remaining value; zero removes
the timer without clearing that cached value. These 19 fixtures do not replace
the native replacement clock with the presentation clock.

Positive event 54 registration sites exist in FightForm (`656f48c`), Watch
(`6550430`) and DeathInteraction (`65432f4`). Their delegate constructors read
MethodInfo slots `f239200`, `f22fa90` and `f217a00`. The independent
`skill-timer-method-registry.json` contains successful guarded paired capture
receipts. Fight's initialized MethodInfo has both code pointers equal to
`658ac3c`; the timer delegate's `f2579c8` MethodInfo similarly binds
`SmoothUpdateCombo` at `62f771c`. Watch and Death remain encoded kind-3 references
to method indices 224104 and 223883. The source resolver, exact metadata and
registered method arrays bind these to the named methods; initialized live
MethodInfos or installed callbacks were not observed for those two slots.
The collector verified the selected process, mappings and used bytes, but did
not independently inspect frame/pause/battle/cast state.

The traced named bodies contain no native Action or SGW command call. This is a
bounded finding about these bodies and their traced presentation callees. It
does not establish all event 54 listeners, indirect runtime callbacks or native
root termination. Eleven UI GOT targets and their source-equal code prefixes
are positively captured in the shared registry. Other included ELF relocation
addends retain static authority. Current listener-list completeness and actual
timer execution remain unobserved. The standalone proof is
`managed-skill-change-timer-ui.json`; three focused tests pass. No Game or frozen
proof was changed.
