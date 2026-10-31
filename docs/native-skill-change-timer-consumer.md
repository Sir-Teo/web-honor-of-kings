# Managed replacement-timer consumer

`public/reference/native-combat/skill-change-timer-consumer.json` continues the native event507 forwarding investigation with original retained IL2CPP instructions. It does not modify earlier proofs or the Game.

The named flat packet reader `SGCSkillEvent.OnSkillChangeLeftTimeChanged` (`5da6c08`) consumes the 16 bytes following an already-read opcode. It calls typed handler `6297630` with actor ID, slot byte, remaining time, and total time. Three offline fixtures cover the exact native writer layout, including unsigned boundaries. The separate guarded [method registry proof](../public/reference/native-combat/skill-timer-method-registry.json) positively binds managed message1219 to this decoder and authenticates all nine consumer GOT targets.

The typed body resolves an actor and validates its pooled reference. Its original linker lookup accepts present slots0 through15. Original `SkillChangeEvent.SetLeftTime` (`6b969cc`) stores two words at28/2c. The body then builds `SkillChangeLeftTimeChangedParam` and emits managed event54. Ten fixtures cover successful writes, zero and signed-word boundaries, missing actor manager, invalid pooled reference, absent component, absent slot, and out-of-range slot.

Actor lookup, pooled validity, singleton providers, and event dispatch are declared fixture endpoints. The unavailable-manager fixture stops at the source error boundary. There is no native command call in this retained body, but event54 subscribers can have further effects and remain outside this proof. The fixtures execute source instructions offline; they do not invoke the target or establish a live Angela listener set.
