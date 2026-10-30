The [later dispatch correction](native-jungle-startup-dispatch.md) supersedes this audit's adjacent-body links. Its first-level virtual offsets are correct; the D8/E0/E8 downstream bodies listed below were not resolved through their cells. Use the later proof for current behavior.

The new audit ledger `jungle-startup-vtable-audit.json` supersedes two bounded claims in the immutable runtime-edges proof: the unbound StartUp virtualE8 label, and the claim that its supplied zero-delta base update was the actual typed group update.

Original CommonSpawnGroup constructor36B9E68 installs vtable48BEDD8. Exact ELF relocations give **C8→StartUp36B7904→36B77D0**, D8→36B8A74→36B8A80, E0→timer36B6E8C→36B6E98, and E8→readiness36B80D4→36B80E0.

The earlier fixture supplied D8→base36B6E08. It executed original StartUp/readiness and that prepared base callback, but did not execute the ctor-installed GroupD8. Its initialization before that callback remains source evidence. Delay0 spawn and complete typed-startup behavior require the real GroupD8 branch and cannot inherit that fixture's result. There is no captured group vtable receipt establishing an override.

The prior ledger, helper and fixture remain unchanged. Parent work owns the new complete typed startup, registration and clock-origin proof. The independent direct MapWrapper→timer millisecond forwarding route is unaffected.
