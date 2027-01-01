// Extracted by tools/skill_actions.py from 12.1.1.10. Milliseconds and thousandths of a map unit.
export const devaraActions={
  "attacks": [
    {
      "close": 3000,
      "punch": 200,
      "release": 250,
      "recovery": 400,
      "box": {
        "forward": 1500,
        "width": 3000,
        "depth": 4000
      }
    },
    {
      "close": 3000,
      "punch": 200,
      "release": 250,
      "recovery": 400,
      "box": {
        "forward": 1500,
        "width": 3000,
        "depth": 4000
      }
    },
    {
      "close": 3000,
      "punch": 200,
      "release": 250,
      "recovery": 350,
      "box": {
        "forward": 1500,
        "width": 3000,
        "depth": 4000
      }
    },
    {
      "close": 4000,
      "punch": 200,
      "release": 200,
      "recovery": 500,
      "box": {
        "forward": 3000,
        "width": 3500,
        "depth": 7000
      }
    }
  ],
  "comboWindow": 5000,
  "enhancedWindow": 3000,
  "boltSpeed": 25000,
  "waves": [
    {
      "launch": 66,
      "span": 200,
      "end": 566,
      "strikes": [
        [
          66,
          0,
          2000
        ],
        [
          216,
          0,
          4850
        ],
        [
          366,
          0,
          7750
        ]
      ],
      "visualEnd": 1366,
      "speed": 30000,
      "forward": 2000,
      "travel": 5750,
      "depth": 2000,
      "widths": [
        [
          0,
          2800
        ]
      ]
    },
    {
      "launch": 66,
      "span": 200,
      "end": 566,
      "strikes": [
        [
          66,
          0,
          2000
        ],
        [
          191,
          -1000,
          4850
        ],
        [
          191,
          1000,
          4850
        ],
        [
          316,
          -2000,
          7750
        ],
        [
          316,
          0,
          7750
        ],
        [
          316,
          2000,
          7750
        ]
      ],
      "visualEnd": 1316,
      "speed": 30000,
      "forward": 2000,
      "travel": 5750,
      "depth": 3500,
      "widths": [
        [
          0,
          3500
        ],
        [
          166,
          4250
        ],
        [
          266,
          5000
        ]
      ]
    }
  ],
  "dash": {
    "duration": 200,
    "distance": 3520,
    "speed": 20000,
    "box": {
      "forward": 1500,
      "width": 3000,
      "depth": 4000
    }
  },
  "judgment": {
    "spawn": 4,
    "forward": 500,
    "speed": 16000,
    "travel": 6400,
    "span": 400,
    "slow": 2500,
    "initialRadius": 1000,
    "expand": 104,
    "radius": 2000,
    "recovery": 500,
    "contacts": [
      {
        "start": 0,
        "end": 200,
        "blast": 300
      },
      {
        "start": 204,
        "end": 304,
        "blast": 500
      }
    ]
  },
  "echo": {
    "rise": 1500,
    "recovery": 1800,
    "search": 8000,
    "radius": 7000,
    "legacy": 8000,
    "count": 5,
    "interval": 250,
    "speed": 3000,
    "chainRate": 5000,
    "chainRadius": 6000,
    "chainInterval": 66,
    "directLink": {
      "duration": 200,
      "height": 2500,
      "forward": 1100,
      "endHeight": 1000
    },
    "chainLink": {
      "duration": 300,
      "height": 1500,
      "forward": 0,
      "endHeight": 1500
    },
    "bolt": {
      "base": 100,
      "growth": 50,
      "magic": 2250
    },
    "shield": {
      "base": 160,
      "growth": 80,
      "health": 250,
      "duration": 2000
    },
    "landing": {
      "base": 200,
      "growth": 100,
      "magic": 4500
    }
  },
  "sources": {
    "effects": {
      "key": "d87f9dff4a929959",
      "sha256": "b1071db91eddb22e6b20caaf86136cb0b49979529c7fad50f807715edea67aa0"
    },
    "level": {
      "key": "05a5e1ba77d494c9",
      "sha256": "c2687566006aecaba92bab8480b9f2e1af6a2e7fe96751e94d5accf280a84552"
    },
    "waveHit": {
      "key": "85bfc4ad77596850",
      "sha256": "324756bd1168734d8a70ab3f182475fa65ca9cc17703f6e6f3bce362936a5d9f"
    },
    "lightning": {
      "key": "d6a2739ea405c2c3",
      "sha256": "d14b4039ce7f906b56500d042f48a9933c2263a8e1674620b4c5f7e76d92e8d3"
    },
    "attack1": {
      "key": "640f28bf169e761f",
      "sha256": "66e44315643783ec50a0838ec358dcd0ce6b6dcd3c649c2b92bb396d30874eb0"
    },
    "attack2": {
      "key": "e789db4b55563465",
      "sha256": "fca9298d76ff934c0771860bf6d89ed25c650b7f2ab8110e05240de759d17449"
    },
    "attack3": {
      "key": "6617862e14c26c9a",
      "sha256": "776a7a557f100bcad93ba4fb6cf8a3e1ee52dcf3d35314b14310fab583d748d1"
    },
    "attack4": {
      "key": "758a147987e1779b",
      "sha256": "ba62f215d7714712bc0e607f65df318715021a019ec37453d1febbd82703ca9c"
    },
    "bolt": {
      "key": "77c62878c562d29e",
      "sha256": "96ff4f0f2e459b16cb723e3b30b211c1345023f6113554da83c357f52e399624"
    },
    "attackImpact": {
      "key": "d271b3bfa0940f72",
      "sha256": "d161a2357adb8ea6c18e79b5e1c1722911c0d2e0a8700a9c0e210652c2f0aeb5"
    },
    "wave": {
      "key": "73956899c192d016",
      "sha256": "7866cbe8efee8103437391493d7d04f65bd805f4e746233b0cbf10b5faf32f99"
    },
    "legacyWave": {
      "key": "f01ab50c0296c0ef",
      "sha256": "d0da04c72f3da9bed7ffa589672dc030e111cbec30d2a86e95e061c6c6bd62c5"
    },
    "dash1": {
      "key": "b63f8d0bc4cd6893",
      "sha256": "ae35fe85697769260b4c42713d00db7b1be546bf03c739d9b1468c9f88ebf5ce"
    },
    "dash2": {
      "key": "a5b70dbed71c0bad",
      "sha256": "33a6e86d87f5b4e06b9a4bc45fb695ee8fe0da8581bf34b0e480ab00a9248479"
    },
    "judgmentCast1": {
      "key": "35eb0cba873391a5",
      "sha256": "20bae818aea13648173dcce32176a1a07029726c17cd08aeccd0ebcd9c312e2c"
    },
    "judgmentCast2": {
      "key": "260c8e0f34fe5509",
      "sha256": "ad587b846a66abe372f779cadd0f1efbf7f269996c3103a7ff2c00fd5fdc7c23"
    },
    "judgment": {
      "key": "a445efdb5603225d",
      "sha256": "5b4fdba4a7f5414281ea49f3e8719043d94fcc961f9375b86b472816b4e0efe2"
    },
    "echo": {
      "key": "e07d6a2f1257cd90",
      "sha256": "ea09500195521ce387205ee83e79e4ba7a98a4a82713b860569bce5724f0d53a"
    },
    "echoLanding": {
      "key": "474cb89bb5390f29",
      "sha256": "b5274dccca5ab0ca61b415518de034fc999925dbda4764253a4f4de747d52bed"
    },
    "legacy": {
      "key": "20d28ff15295bfad",
      "sha256": "e06abc7823d7a28a04d691a478175d8b3bed561f0643312bbb7c66ea64af66ca"
    },
    "echoBolts": {
      "key": "e4ae2a0e16aa34ab",
      "sha256": "5f864f1c9ddc58534f4910c3e295be2bf3e28ad2e5b34b41c68dbab5d0c3e658"
    }
  },
  "skills": [
    {
      "base": 240,
      "growth": 48,
      "magic": 5000
    },
    {
      "base": 240,
      "growth": 48,
      "magic": 5000
    }
  ],
  "shield": {
    "base": 360,
    "growth": 72,
    "health": 550,
    "duration": 2500
  },
  "primary": {
    "base": 85,
    "growth": 0,
    "magic": 3500,
    "levelGain": 85,
    "physical": 10000
  },
  "splash": {
    "base": 64,
    "growth": 0,
    "magic": 2625,
    "levelGain": 64,
    "physical": 7500
  },
  "heal": {
    "base": 75,
    "growth": 0,
    "health": 120,
    "levelGain": 75
  },
  "punchRate": {
    "first": 8500,
    "base": 9250,
    "loss": 750
  }
}
