The physical passive parameter installation is source-closed in two new immutable ledgers:

- `jungle-passive-time-install.json`, SHA256 `68e7dd96b57ea38c57cf819fffdfd17b716410fc2a5d99fd7ca9dd5557459423`, executes original base and derived initialization and records the post-init endpoint.
- `jungle-passive-time-tail.json`, SHA256 `b86a215e89321940e62bc4135ccbdbbf2ae589ad31551f345750d9622dd08964`, extends that fixture through the original post-init implementation with its physical row+B4 zero branch.

The derived PassiveTimeEvent constructor selects vtable47673b0. Its initialization invokes base2f37cb4, which stores the actual supplied context's row pointer from context+A8 into event38. The base tail invokes virtual78; that selected vtable slot routes through original2f37c98 to2f37c58. It copies seven row integers2C..44 to event18..30. Only after this call does time initialization copy event18/1C/24 to C0/C4/C8 and clear CC/D0.

Therefore C0 delay is parameter1, C4 maximum count is positive parameter2 or INT_MAX, and C8 dependency is **parameter4**. The fixtures deliberately distinguish parameter3 from4. The ordinary configured passive50028 has parameter1=0, parameter2=1 and all later parameters0, but this does not independently prove the runtime installed the candidate table row.

The real post-init2f456c4 reads owning-context row+B4. When zero, it returns without an execution request and leaves count/elapsed zero. Its nonzero branch can copy elapsed time from a matching sibling group; that branch remains unported. Constructor completion must not be mistaken for a passive update or the action's immediate-execute behavior.

Actual native table126 identity/row installation, later update scheduling, source actor/controller acceptance, born-program start and combat availability remain required. This supplement changes no existing proof, Game or runtime controller.
