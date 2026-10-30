# Source waypoint consumption and actor boundary

`nativePreparedWaypointConsumption` ports40fb94c and its projected-target helper40fc5c8. It returns an advanced **local** current point, normalizedXZ direction, remaining raw step budget and waypoint index. It commits no actor position and implements no replan cadence.1012 original ARM64 host fixtures cover both source steering flags.

Source clamps index into1..count−1. Only intermediate targets within squaredXZdistance3999999 are examined. A target within the remaining budget consumes its floorXZdistance, advances localcurrent to that point and increments index. Otherwise the index can advance after passing the source normalized-segment projection criterion. The last target is not consumed by this leaf. This differs from Game's legacy70simulation-unit lane threshold.

Direct steering uses the next waypoint. Projected steering uses a point on the previous→next segment, ahead of the currentXZ projection by clamped(1000−perpendicularDistance,0,1000)raw, then clamps the ratio to0..1. Source432766c halves both rational words until at least one is below24bits before interpolation. It is not a generic closest-point or floating-point normalization substitute.

The historical typed Solo path controller has59=0,65=1,hasPath2d=0,index5c=0. The first flag selects projected steering if an active path reaches this update. The second is forwarded by3808d60→3df9058→3df91cc into request34=true. **The earlier same-mesh prepared solver admits request34=false only.** These flags cannot be combined into an active false-mode actor claim. The historical controller was idle, so no current path execution or query is observed.

Controller3808ff0 requires66false and2dtrue. It obtains the raw step budget from signed32(controller28×deltaMs)/1000, calls the waypoint leaf, then combines consumed position delta and truncated direction×remainingbudget/1000. Consumed-delta extra-limit handling and40fbf04's physical endpoint constraints remain separate. This is not a proved waypoint→Uniform adapter, nor a complete actor pose/facing/arrival port.

Incoming path requests may reuse an existing path through3809e94, unless a caller force flag bypasses reuse. The guard checks generation, stored flags, current entity modes/layer mask, target displacement and path progress. No periodic replan interval or AI producer is established. Game's targeting, lane progression, retreat multiplier and requested refresh cadence remain browser choices.

The separate input-point audit finds all10 hero home points,6 minion anchors and70 authored route points admitted by captured key0 point query; both crystal centers return no node. LegacyheroLANES has7 admitted internal points and6 crystal endpoint aliases without point membership. Redhero pathIndex1 initially selects its crystal endpoint. A point miss is not proof that the full segment fallback fails; no replacement point or nearest projection was invented.

The host oracle uses exact original code in isolated Unicorn memory. Fresh finite passive reads bind initialized rational0/1 and source zero constants, with root/host/code guards, equal constant rereads and stable used mapping ranges. Whole process maps changed during collection, so no atomic capture is claimed. No native calls, writes, hooks, UI or gestures were used.

Replay `tools/extraction/build_native_navigation_path_follow.py --replay`; run `node --test tests/native-navigation-path-follow.test.mjs`. Source proof: `public/reference/native-navigation/path-follow.json`.
