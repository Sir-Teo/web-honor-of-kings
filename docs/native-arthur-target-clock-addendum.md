# Fresh paused target and leave-controller inputs

Fresh capture `target-clock-1029-ad` revalidates the same A4 Action generation12948 and Move12 event generation2 at local75ms. The entire Action and event/context bytes equal historical snapshot p, including hashes `9e8613ee6885e5bccd32665e3d13251af5a903786c826308b746803dbe135f0a` and `05bdb38a587e2017eb0ae84a31908215b4ddaf032a1eb8650492caad0c2a08a8`. All used bytes, mappings and full start/end maps were stable.

The current Action actor1 handle resolves dummy `6ee8cfa5f8` generation18, cfg620/type0. Its generation-validated transform `6ee8cf9f30` generation30 has physical point `(-15462,0,-14420)`. This is a fresh sequential target observation while the Action/context remain byte-identical to p; it is not an earlier atomic target-pose observation or a complete preceding-motion trace.

Current host controller158 resolves `6ee875ad40` generation11 and field274=0. This admits the source<=0 gate if outer Leave invocation and the remaining context guards apply. It does not establish that Leave has executed or that its future flags remain unchanged.

The same capture closes current point-nav selection: EntityE4=0,E7=0,FA=1, holder74=0 and masks129/0/0 select the default10 NavMeshInstance `6ee8d1d758` generation2, the same instance bound for ground lookup. Details and prepared consistency inputs are preserved in `public/reference/native-combat/arthur-target-clock-addendum.json`. No native input, target calls, hooks or target writes were used.
