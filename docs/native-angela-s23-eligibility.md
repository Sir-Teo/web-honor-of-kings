# Angela S2/S3 normal-organ eligibility

Both selected hurt producers explicitly exclude normal organs. Their auxiliary ADDMARK142101 tracks do as well. This is an exact source-to-consumer join using the existing native Duration filter polarity/default proof.

| Source key | Track | Selected combine | Condition | Explicit organ flag |
| --- | ---: | ---: | --- | --- |
| a6a86f9654e2f1e6, S2B1 | 17 | 142200, plus142290 | Track8=true | property28=true |
| a6a86f9654e2f1e6, S2B1 | 18 | auxiliary142101 | Track8=true | property28=true |
| f095c06a024f39f9, U1 | 28 | 142300 | None | property28=true |
| f095c06a024f39f9, U1 | 29 | auxiliary142101 | None | property28=true |

All four are HitTriggerDuration tracks and omit property29 subtype mask and property30 enemy-organ exception. The immutable native consumer proof establishes omitted values−1 and false, respectively, and follows normal actor type2 to pre-apply rejection. The retained graph contains exactly one reachable producer of142200 from S2 and one of142300 from U1.

This does not establish a universal projectile collision rule. S2B1's earlier BulletTriggerDuration track8 applies142291 and gates hurt track17; its collision/impact policy remains separate. U1 HitTriggerTick track5 applies self combine142310 through a distinct Tick consumer. U1 skin kind9 track42 omits the organ flag, but only handles self-spawned bullets and carries none of the selected hurt or auxiliary mark combines.

The complete records, source hashes, graph paths and exceptions are retained in [angela-s23-eligibility.json](../public/reference/native-combat/angela-s23-eligibility.json). Regenerate with `tools/extraction/build_native_angela_s23_eligibility.py`; validate with `node --test tests/native-angela-s23-eligibility.test.mjs`. No app code changed and no active native hit was observed.
