# Current query-selected shape and creation boundary

The guarded retained host169 query path selects a Sphere with local center `(0,200,0)` and raw/effective radius `500`. This establishes one current collider's query role and fields. The ActorInfo-to-shape constructor/installer bridge remains unresolved; the browser's configured geometry policy remains qualified.

The new ledger is `public/reference/native-combat/actor-query-selected-shape.json`, SHA256 `d4ceef09c4ef014407265f578be5ab7aa97d513d4dc4ed774c65adb50a315a6b`. Rebuild it with the task reference environment's Python and `tools/extraction/build_native_actor_query_shape.py`. No runtime helper or game integration is added.

## Positive query identity

The sole live reader retained EL at `recovered/arthur-solo/current-query-shape-indexed-1029-el/summary.json` (SHA256 `5e6c9ddc2e585acc5c4b579e59c0e3e0777ae61d773794e744ef696efc7387f5`). It uses host `6ee8ac4fb8`, generation2393, cfg169, paused frame273465/logical18048690. All used byte pairs, source checks, links and mappings passed. Whole process maps differed elsewhere; the capture does not claim whole-map equality.

Original query source `2f4b050` and `358ae9c` select Entity property mode1. The exact captured path is:

| Stage | Captured identity |
| --- | --- |
| ActorRoot+2f0 Entity | `6ee8a94d68`, generation2369 |
| Indexed container at Entity+80 | `6ee8cffe88`, generation12 |
| Selector | container flag50=0 → index0; no selector-pointer dereference |
| Selected24byte shape handle | `6ee8bedbe0`, generation160 |
| Shape owner18/+20 | Exact Entity pointer/generation match |
| Actual virtualA0 | `3888c88`, source-equal constant2 |
| Current shape values | flags30=0; ratio34=1; local38=(0,200,0); raw84=effective88=500 |

The collector's `index<32` is a capture safety bound, not a native container count. No query, constructor or setter was invoked. The earlier EH capture correctly stopped on mode1 rather than reading the direct mode0 Entity+68 field.

Generic original installer `3885330` installs its shape handle through Entity+60 property `370ccd4`, then retains the owner handle at shape18/+20/+28. The property consumer handles direct and indexed storage explicitly. This is the source contract used to interpret the selected owner and storage; it does not establish which producer invoked that installer for this particular shape.

## Creation routes identified, geometry supplier still open

Fresh DV/DW selected the actual ActorMessage4 handler `3901058` from the retained108byte dispatch table. Its first getter `3879018` returns a nested generation-valid **handle**, copied into recipient158. This is not a position packet. The handler copies its supplied packets and continues through `3906290` to an owner's UnityObject message3. No direct ActorInfo collisionType/center/size transfer was established in the inspected handler; nested callbacks remain open.

ActorRoot initialization `38761c0` separately requests game event23 after display/event4. The retained event23 list contains two enabled global entries with actual callbacks `3bc12d4` and `3b3bfac`. These are distinct notification systems.

Startup `38766fc` reaches the ActorType callback map through `387ff2c`/`25e3bd4`. Current keys0/1 select forwarder `3ad4974`; fresh creator slots select `3f7182c`/`3f71b24`. Current hostA8=0 selects policyvirtualC0 `2683758`, whose current primary list has five callbacks through `3ad62b0`. These facts identify installed registrations; they do not observe their execution or establish shape creation effects.

The retained source scene activation method `35c7d7c` consumes Entity identity/handle and performs registration bookkeeping. No positive geometry supplier was found in that inspected function. A separate source seed, base controller initializer `3586ab0`, tail-forwards the incoming ActorRoot handle to the global root+520 object's inline callback5fc virtual10. Its current identity is a narrow follow-up; SourceHero98 branch gates and invocation remain separate questions.

## Validation and limits

The ledger independently validates retained tagged handle/owner bytes, paired endreads, center/radii fields, pinned native image SHA256, all seven accepted passive summary hashes, matching anchor identity, used-mapping/endpoint guards, actual dispatch table arithmetic, and selected shape fields. The retained offline oracle ran25 fixtures using whole original `25e3bd4` and `25e2f88` against empty, sparse and sorted maps with a callback recorder. It verifies map selection mechanics only.

Configured matching values, controller359c3d4's separate static204 radius writer, and shared Sphere allocators cannot establish constructor causality or a universal body override. No render/model/battleScale relation, normal lane/jungle generalization, or absence of later mutation is admitted. Existing immutable `actor-collision-assignment-gap.json` is unchanged.
