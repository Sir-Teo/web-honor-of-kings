# Partial source-camp browser integration

The new [integration addendum](../public/reference/native-entities/jungle-source-camp-integration.json) is sealed at `ade74d16fd2ce98659d00afebc27fb96b7a89b372f2b9c6bb6de079a6a154237`, following the explicit production source freeze.

It authenticates the immutable alternate integration seal `0da78eb4…` and monster overhead seal `83160891…`, their original generators and input dependencies. It supersedes only `src/game.ts`, whose historical `game` row appears in the alternate seal's `implementation` and the monster seal's `historicalConsumersUnchanged`. Both references retain baseline `2a560618…`; the new terminal is `176e8a8a…`. The existing battlefield transition remains intact. All 29 other historical row bindings are checked against their unchanged terminal implementations.

Six production files are bound: Game, main, the browser camp adapter, camp profile, and configured basic-metrics helper/profile. Main has no old row in these historical seals and is therefore a newly bound implementation. The camp source proof's five implementations and six dependencies remain separately authenticated. The basic-metrics proof and its four dependencies are pinned, including the module's exact source digest. The nominal born-duration proof is retained as an input to the explicit 2,000 ms browser availability policy.

The implementation uses the selected 16 ordinary groups with 20 authored members under chosen difficulty 1. Its availability delay is the maximum of display delay, ForbidSelectTime and the nominal 50028 duration; the actor is installed after that delay. Positive browser damage supplies retaliation and group help. Browser death/member completion and interval scheduling remain adapters. These bindings do not establish native initial visitation, actual born controllers, full AI, HP-zero delivery, callback modifiers or native respawn completion.

The two historical provenance tests now authenticate the new seal and exact Game transition before checking its terminal bytes. Their original source, asset, battlefield, HUD and admission cases remain present. Four additive cases check frozen inputs, both historical Game collections, preserved terminals, and false native-completion admissions. All 11 focused provenance cases pass.

Historical generators remain the unchanged producers of their original snapshots. Running them against today's changed Game source intentionally rejects equality; the new additive generator validates the current terminal instead. Identical regeneration of this addendum requires the same explicit freeze and inputs. A different source snapshot requires a separately named addendum.

```sh
/Users/teodev/Developer/hok-reference/.venv/bin/python tools/extraction/build_native_jungle_source_camp_integration.py \
  --source-frozen \
  --camp-profile src/native-browser-jungle-camp-profile.ts \
  --camp-profile-sha256 7545dcc724bc5a717c8f0eed795e183a4a640a87a5a85a778d322118f2572d1e \
  --camp-proof public/reference/native-jungle-config/browser-fixed-camps.json \
  --camp-proof-sha256 f53a129b307df5aed9b860fc080df8b478e43dfe5558a8192db7b48f510fc5ea \
  --game-sha256 176e8a8a649c295db1ae0fbc613520ae2df147a755bfc042e5c3df5997c6d708 \
  --main-sha256 59968ef566588b3e7c1dcb395ec4c8aecdbe339706ceda4ccdc80fb1ec9ae197 \
  --helper browserAdapter=src/browser-jungle-camps.ts
node --test tests/native-jungle-alternate-integration.test.mjs tests/native-monster-overhead-integration.test.mjs tests/native-jungle-source-camp-integration.test.mjs
```
