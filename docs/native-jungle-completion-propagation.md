# Point completion propagation

The [source addendum](../public/reference/native-entities/jungle-completion-propagation.json) extends the [death-stage boundary](native-jungle-death-respawn-stages.md) without changing it.

Five offline original handler-prefix fixtures distinguish no actor match, an empty list, removal with members remaining, a last tracked removal, and a callback that refills the list. The last case suppresses completion because native code reloads count after virtual `100`. Fixtures use explicit matcher/removal/callback endpoints and stop before post-empty notifications; they are not full death simulations.

The source group setup attaches a callback from pair `49eefd0` to each selected child's `EC` completion-observer list. The selected body `36b2a20` looks for the completed point's exact pointer/generation pair in the parent's child list `38`, then invokes parent virtual `F8` when found. The child emits this completion list when its own pending counter reaches zero.

This supplies a source path for child-point completion propagating into group pending accounting. It does not turn the pending counter into an actor count. The parent callback does not remove the child handle, so it is not independently safe to replay duplicate child-completion deliveries. Actual current selected children, observer installations, pending initialization and callback mutations remain required before composing a browser respawn adapter.
