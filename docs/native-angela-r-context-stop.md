# Ordinary Angela R context stop

The focused `angela-r-context-stop.json` addendum closes the old-slot context
virtual78 boundary. Exact 14230 and 14231 rows have byte `60 = 0`, selecting the
ordinary Skill class in factory `37286c4`. Its retained pool/placement chain ends
at constructor `2d2cc0c`, which installs `473c798`. Virtual78 therefore reaches
`2d292fc → 4ad05c8 → 2d29268`, the inherited BaseSkill stop implementation.

The old Slot abort at `2faa890` supplies literal `W1=0,W2=0` to that virtual
method. It preserves its incoming abort reason separately. Skill stop validates
its Action handle, masks both supplied words to one bit and calls
`4ad0370 → ActionStop2d26068`. Same-slot reason 3 consequently requests ActionStop
with forced=false and reason=0. It does not request forced stopping or ActionStop
reason 3. Reason 1 supplied to the old Slot is likewise not forwarded as
ActionStop reason 1 and does not disable stop-only tracks through that mechanism.

Seven original whole-body fixtures execute old Slot abort, Skill stop,
ActionStop and the ChangeUnit abort guard. For an admitted ordinary active
Action, stop queues a request, Skill stop clears its own Action handle, then the
Slot calls `2c4ce90` with the original reason 3. With authored bAbort true that
guard invokes recovery. Recovery has no reason argument; its guard uses the
incoming reason before tail-calling the no-argument virtual method.

Queue append and recovery are explicit recording endpoints. Queue draining and
actual recovery/CD calculation remain independently proved. These fixtures do
not describe synchronous track leaves on an ordinary queued stop. An explicit
Action238 counterfactual selects the immediate path despite forced=false; an
already queued Action suppresses duplicate append. A stale Action handle causes
the Slot to return true without stopping or recovering the unit. The abort
eligibility predicate is a prepared input, so this is not a new proof of the
source 500 ms prohibition boundary or complete recast acceptance.

The natural-stop suffix remains a distinct boundary. ActionStop invokes Action60
functors; the ordinary SkillF8 end callback `2d2c1e0` emits native event `22b`
and owner raw event `18`, then clears a matching current Action handle. It has
no direct Slot or ChangeUnit call. ActionStop also has an optional Action218
virtual98 callback. Its installed producer/class and the mutable event observers
are not established by this addendum. A natural root stop therefore cannot be
assumed to leave an active replacement untouched, nor can recovery be invented.

Three focused tests pass. Existing proofs and Game files are unchanged.
