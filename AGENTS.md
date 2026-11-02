# Development priorities

Keep both the mobile game and the development loop fast, clean and easy to test. Optimize measured costs while preserving gameplay, recovered asset contents and the requested fidelity scope.

- Prefer clear, small implementations and existing helpers. Add abstraction or dependencies when a concrete requirement justifies them.
- Search existing builders and recovered capture filenames for the exact event/type before broad binary scans or new native collection. Reuse matching typed evidence with its original revision limits.
- Use `npm run check` for routine smoke/type feedback and `npm run test:game -- <name>` for the affected gameplay area. Use the simulation lab and seeded `npm run sim` scenarios to reproduce gameplay issues quickly.
- Run the full `npm test` suite and the appropriate production build at integration/release checkpoints. Run CPU-heavy checks sequentially on this host; repeating the full suite or both build modes needs a specific unresolved concern.
- Run stateful browser/lab checks after the generator-backed full suite finishes: fixture replay can trigger Vite reloads and reset an in-progress scenario.
- Measure relevant CPU, loading, allocation or graphics costs before claiming a performance improvement. Compare equivalent scenarios and distinguish desktop measurements, responsive layout checks and physical phone benchmarks.
- Keep source assets authoritative and derived delivery artifacts reproducible. Preparation should reuse unchanged outputs and work automatically in normal dev/build commands.
- Historical evidence authenticates its captured source revision. Validate current behavior with focused regressions; avoid extending whole-file provenance chains for routine runtime edits.
- Keep changes reviewable and report concrete outcomes, verification and remaining bottlenecks. Favor progress on gameplay and usability alongside performance/tooling improvements.
