# Focused REA Hopper recovery

The original GameCore ELF is SHA256 `faa93bebc938dc2161d883adf447035b59610129ca3aa56ce2ad48fee4fa29ea`. Hopper loaded it after the human unlocked the Mac and the ordinary demo startup screen was cleared. REA's120-second startup deadline expired while background analysis continued. Complete startup/error output is retained at `/Users/teodev/Developer/hok-reference/recovered/rea-hopper-movement-startup-full.json`.

A stop request during analysis pass4 caused Hopper to finish its remaining pass sequence and execute the retained REA bootstrap. This does not establish exhaustive analysis. The demo refused saving its database; no license restriction was bypassed. The analysis document remains open.

The delayed task-owned bridge was authenticated against its retained run ID. Its closed `analyze_function` operation returned reports for0x3800c6c,0x2fcc010 and0x387ff2c. Normal `shutdown` acknowledged stopped analysis and retained the macOS document. No original game function was invoked. Reports are retained in `/Users/teodev/Developer/hok-reference/recovered/rea-hopper-recovered-functions.json`; these are raw REA bridge results, not a new MCP Evidence envelope.

The property callback report corroborates immediate invocation after registration. Native indirect targets, encoded literals and rewritten pages still require independent runtime bindings. Hopper explicitly reports complete function-body ranges unavailable; pseudocode register types and the initializer's encoded string are not promoted to source facts.

`tools/extraction/recover_rea_hopper_session.py` preserves this recovery procedure for another delayed, task-owned session. It validates the expected target and bridge owner, retains focused reports, and performs normal shutdown. It does not recreate an expired socket or retry the already consumed session.
