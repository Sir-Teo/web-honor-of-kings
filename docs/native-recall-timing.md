# Recall90005 conditional clock and progress notification

`public/reference/native-combat/recall-timing.json` records retained native code and offline execution evidence. Regenerate with `/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_recall_timing.py`.

The source Recall action declares 9000ms overall, but its progress-bar/minimap tracks and conditional speed track span 0–7000 action milliseconds. The return track starts at 7000. These are distinct boundaries.

The `CheckMapSubTypeTick` callback at `0x2aa4934` resolves literal property0 and compares an inner native context field at `+0x148`. Literal1 passes only for value29; literal2 passes for21; literal3 passes for31. Thirty-five synthetic-state Unicorn cases execute the original callback and its original context getter.

The existing structure-counter-mode proof binds authored kind1 to native selector branch `0x36a7e18`, global alias `0x49b1658 -> 0x4b2ffd8`, and source table4 with full resident-byte equality. That branch returns common info at source row+8. The initializer copies common+`0x130` to inner context+`0x148`. The registered common field at that source offset is named `dwFinDramaID`; this investigation does not rename it. All68 table4 rows, including prepared Map20011 and all27 retained PVP16 scene-family rows, supply zero. The Recall literal1 predicate is therefore false for that configured map path. The authored11667 speed multiplier does not apply there.

When selected in another context, `ModifyActionPlaySpeedDuration` binds property0 from template+`0x4c` into event+`0x38`. Its enter callback supplies rational pair `{11667,10000}` to Action's multiplying rate setter; its leave callback supplies the reciprocal. The setter multiplies the existing pair and reduces by GCD. A separate template property enables a saved/global-rate path. The proof includes code for those branches without claiming that branch runs in Map20011.

The progress-bar event uses a validated target handle. Its enter callback sends notification operation1 with current native time, event+`0x34` duration, template values and target handle. Its process callback sends operation3 with callback argument `w2`; leave clears the target flag and sends operation2. The source label is `Back_Skill`. Notification subscribers, exact widget rendering and minimap behavior remain unbound; no visible native bar or actual Recall slot was observed.

This establishes configured kind1/Map20011 timing inputs. Caller overrides and the actual current native instance remain separate questions. No native calls, writes, hooks or UI actions were performed.
