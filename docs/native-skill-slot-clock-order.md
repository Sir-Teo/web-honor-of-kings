# Ordinary skill slot clock order

`skill-slot-clock-order.json` binds ordinary SkillSlot virtual68 through
`476e5f0 → 2faad10 → 4ae9db8 → 2faab84`. That complete update first validates
Slot `+f8` and invokes its CD virtual68. It then validates Slot `+150` and
invokes ChangeSkillUnit virtual70. Readiness, resource and passive work follow.
The slot does not run a second CD tick after replacement recovery.

Nine offline fixtures execute the whole original ActorRoot, base SkillComponent,
Slot, CD and ChangeSkillUnit updates together. ActorRoot `38770c4` checks active
byte `+385`, validates its SkillComponent handle at `+170`, then calls virtual90
at `3877238`. Each fixture records the resulting Actor → SkillComponent → Slot
dispatch chain. Their recovery endpoint records the actual prior CD state,
then prepares a fresh 5000 ms CD. It remains exactly 5000 after the slot returns,
including when the earlier CD tick just reached ready. Actual recovery/CD-start
calculation is independently pinned by `angela-r-cooldown-recovery.json`; the
endpoint here establishes caller order without replacing that calculation.
The CD fixture excludes owner-rate/smart-overshoot branches explicitly.

ChangeSkillUnit `2c4d6b4` skips both timers when paused. An active replacement
subtracts the supplied integer Actor delta from remaining `+1c`; `B.PL` returns
at zero. Only a negative result invokes recovery. Thus 3300 minus 3300 remains
active, while 3300 minus 3301 recovers. An admitted newly installed 3300 ms unit
receiving Actor delta 66 becomes 3234 in that same actor pass. This is not a
claim that the action's declared 3750 ms duration controls replacement expiry.

The base SkillComponent virtual90 joins
`48bd988 → 3684590 → 4b35918 → 36842bc`. Its source loop visits slot handles
starting at `+c0`, advances 24 bytes, and checks generation before invoking
Slot virtual68. The loop visits forward array order under its signed `+410`
count guard. Whole caller fixtures prepare one valid slot, null unrelated Actor
component handles, inert subsystem/suffix endpoints and empty sentinel contexts.
Specialized component overrides require independent admission.

AGE installation preceding the Actor phase is supplied by the separate frame
ordering proof. These fixtures establish what happens once this ordinary slot
update receives that state and delta. They do not observe a live Angela cast,
cross-action callback reentrancy or native wall-clock timing. No Game or sealed
proof was changed.
