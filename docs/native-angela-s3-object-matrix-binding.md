# Conditional S3 ObjectToWorld program binding

The original Unity ELF source closes the ordinary-uniform name→location handoff, subject to an explicit nonnull program-info gate. It does not observe a current native program or GPU draw.

The engine installs `unity_ObjectToWorld` as builtin matrix index0 (`0xf726f8`). GLES reflection reads a driver uniform name (`0x120a53c`), passes it to the common matrix builder (`0x120c130`→`0x1024d3c`), and matches the exact builtin registry string. Index0 therefore selects reflection tuple `result+0x110`; successive matrices use stride`0x18`.

The program constructor allocates the type6 object and retains it at stack`+0xe0`. The source compile path reloads that same owner at `0x1032f80`. Under its explicit source-descriptor bit gate, `0x1033020..0x1033028` selects **that program`+0x280`** as the optional reflection-info pointer. `0x10335c0..0x10335cc` passes it to `0x1209f78`, which saves and restores that owner as `x21`. The gate's active native values are not assumed: the retained inline branch requires descriptor`+0x528 != 0xffff`, descriptor`+0x520 <= 0x80`, and the selected descriptor`+0x508` bit to be1.

The reflection tail checks that pointer at `0x120cc38`. For an actually reflected ordinary uniform with valid location and auxiliary token0, the location→active-uniform-index map records the driver's ordinal (`0x120a874`→`0x120ab40`). The tail iterates the six exact tuples, writing each ordinal to info`+0x20+i*4` and info`+0x38+i*4`, and auxiliary0 to info`+0x50+i*8`. No block-token or absent-uniform fallback is admitted by this proof.

The final link caller passes input `program+0x280` and **output `actualProgramRow+0x10`** (`0x11fdf58..0x11fdf68`). Index0's installer is `0x120faac..0x120fae0`: it selects info`+0x38/+0x20` using auxiliary`+0x50`, resolves the active-uniform name to a linked location through `0x120fd24`, and stores outputArgument`+0x20`, which is actual row`+0x30`.

This corrects the first ledger's candidate offset: `0x120fbc4` writes outputArgument`+0x30`, hence actual row`+0x40`. That is builtin4 `glstate_matrix_projection`, not ObjectToWorld. The earlier descriptor export `0x1033774` is a distinct object flow and remains distinct; its similar offsets are not the basis of the admitted handoff.

The device installs the type6 program at `+0x7b68` (`0x1205710`). Combined with the separately proved uploader reading actual row`+0x30`, the conditional semantic binding is ObjectToWorld. Actual selected program/source gate, current GPU state, view-projection identity, upstream particle birth/pool/current-state and active resource/LOD remain separate obligations.

Proof: `public/reference/native-projectiles/angela-s3-object-matrix-binding.json` schema2,28 exact source ranges. Reproduce with `tools/extraction/build_angela_s3_object_matrix_binding.py`. Its `probe_native_matrix_binding.py` runs retained ARM64 instructions only in host Unicorn on synthetic pointers: all six indices write their exact info offsets, and index0's linker fixture writes synthetic location91 to actual row`+0x30`. The name resolver is replaced by an explicit host fixture return, not a GPU or target call. Three tests pass. No app or native changes.
