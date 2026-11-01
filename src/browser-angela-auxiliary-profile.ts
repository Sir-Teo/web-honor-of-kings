// Generated prepared cross-skill auxiliary inputs.
export const BROWSER_ANGELA_AUXILIARY_SOURCE = {
  "dependencies": [
    {
      "path": "public/reference/native-combat/angela-mode0-selection.json",
      "sha256": "12d93f4be8af99db37fde7f4ae62addf695d5fc2d87fc5232b7c6f89c0dc8678"
    },
    {
      "path": "public/reference/native-combat/angela-auxiliary-mark.json",
      "sha256": "41b66ff5f2d088988da8db43980072fcc72fecc46ec1d416cd2dfb893067e48f"
    },
    {
      "path": "public/reference/native-combat/angela-s2-collision-policy.json",
      "sha256": "fac7538a8936fe82c29da64be4647606c9dd052eba4ece121742522d761d6b77"
    },
    {
      "path": "public/reference/native-combat/angela-s2-pool-role-gates.json",
      "sha256": "c2be5015abf49541a0d279ffc900d0671e221807ce26a492ce51ab31753fe46c"
    },
    {
      "path": "public/reference/native-combat/angela-auxiliary-startup.json",
      "sha256": "b7cef5baa14b24ef1f0340f7af51644d08702538cf367989f8cbd3667919d2cb"
    }
  ],
  "generator": {
    "path": "tools/reference/build_angela_auxiliary_profile.py",
    "sha256": "343bd6e7dff9769afa58a3f92c5fea32d968cc9f107fc44b7410bc6570c23e6b"
  }
} as const;
export const BROWSER_ANGELA_AUXILIARY_PROFILE = {
  "auxiliaryCombineId": 142101,
  "markId": 14201,
  "s1HeroTracks": [
    {
      "programKey": "a5b800ab978faeec",
      "trackIndex": 12,
      "combines": [
        142100,
        142101
      ]
    },
    {
      "programKey": "260d81fcd49d9f05",
      "trackIndex": 15,
      "combines": [
        142100,
        142101
      ]
    },
    {
      "programKey": "a7c05e1a15f0a5a0",
      "trackIndex": 14,
      "combines": [
        142100,
        142101
      ]
    },
    {
      "programKey": "2056efae521b5b0a",
      "trackIndex": 15,
      "combines": [
        142100,
        142101
      ]
    },
    {
      "programKey": "a18740cc93c05468",
      "trackIndex": 15,
      "combines": [
        142100,
        142101
      ]
    }
  ],
  "pool": {
    "tracks": [
      17,
      18
    ],
    "durationMs": 3000,
    "intervalMs": 500,
    "perTargetIntervalMs": 30,
    "candidateBudget": 32,
    "perTargetLimit": -1,
    "totalLimit": -1,
    "sourceGateBuffId": 225416,
    "sourceGateStopsTrack": 18
  },
  "policy": "Prepared unchanged ordinary source tracks; mode0 cyclic selection over caller vector and supplied range sample, no claim about native RNG/enumeration. Independent17/18 clocks/raw-ID histories; absent source225416 in Game. D73false children enter a later Action snapshot, not the creating S1/S2/R pass."
} as const;
