// Generated prepared R hit-component inputs.
export const BROWSER_ANGELA_BEAM_QUERY_SOURCE = {
  "dependencies": [
    {
      "path": "public/reference/native-combat/angela-r-hit-scheduler.json",
      "sha256": "3f629a26ef0990fe781e97c724c1514595b70dd4878187f24f57d0b862f51b34"
    },
    {
      "path": "docs/native-beam-clock.json",
      "sha256": "859f32e0fa7fd9b6529a64079154c5232c827603773090add640a0514c7d958b"
    },
    {
      "path": "docs/native-beam-code.json",
      "sha256": "59fce58b76a5f2f6f50b1124d47962a5aeab3cebdf51f08dd0c598912c8e8fcc"
    },
    {
      "path": "public/reference/native-combat/angela-auxiliary-mark.json",
      "sha256": "41b66ff5f2d088988da8db43980072fcc72fecc46ec1d416cd2dfb893067e48f"
    }
  ],
  "generator": {
    "path": "tools/reference/build_angela_beam_query_profile.py",
    "sha256": "ea7065c9729febe6244715914b55a3740a522182b54b0f18b03462dd658cb358"
  }
} as const;
export const BROWSER_ANGELA_BEAM_QUERY_PROFILE = {
  "rootSkillId": 14230,
  "rootEndMs": 3750,
  "startMs": 300,
  "endMs": 3300,
  "intervalMs": 250,
  "perTargetIntervalMs": 30,
  "candidateBudget": -1,
  "perTargetAcceptedLimit": -1,
  "totalAcceptedLimit": -1,
  "historyKey": "raw unsigned ActorRoot+34 actor ID word; no generation appended",
  "tracks": [
    {
      "index": 28,
      "targetCombine": 142300
    },
    {
      "index": 29,
      "targetCombine": 142101
    }
  ],
  "policy": "Selected unchanged eligible component updates, no random interval or source overrides; no invented candidate32 limit. Source/target validity, category/collision, accepted dispatch and child scheduling remain separate."
} as const;
