// Extracted by tools/skill_actions.py from 12.1.1.10. Milliseconds and thousandths of a map unit.
export const campActions={
  "azure": [
    {
      "duration": 1500,
      "hit": 300,
      "lock": 500,
      "link": 1233,
      "timeout": 10000
    },
    {
      "duration": 1500,
      "hit": 300,
      "lock": 500,
      "link": 1223,
      "timeout": 10000
    },
    {
      "duration": 2310,
      "hit": 660,
      "lock": 1400,
      "link": 0,
      "timeout": 2500
    }
  ],
  "crimson": [
    {
      "duration": 1500,
      "hit": 300,
      "lock": 500,
      "link": 1233,
      "timeout": 10000
    },
    {
      "duration": 1500,
      "hit": 300,
      "lock": 500,
      "link": 1223,
      "timeout": 10000
    },
    {
      "duration": 2310,
      "hit": 660,
      "lock": 2310,
      "link": 1400,
      "timeout": 10000
    }
  ],
  "bear": [
    {
      "duration": 1500,
      "clip": 1500,
      "aim": 156,
      "hit": 256,
      "lock": 1400,
      "active": 300,
      "scan": 500,
      "width": 3000,
      "depth": 4000,
      "forward": 1500,
      "link": 1272,
      "timeout": 5000
    },
    {
      "duration": 1500,
      "clip": 1500,
      "aim": 268,
      "hit": 368,
      "lock": 1300,
      "active": 300,
      "scan": 500,
      "width": 3000,
      "depth": 4000,
      "forward": 1500,
      "link": 1417,
      "timeout": 5000
    }
  ],
  "cheetah": [
    {
      "duration": 1500,
      "clip": 1500,
      "aim": 156,
      "hit": 256,
      "lock": 500,
      "active": 300,
      "scan": 500,
      "width": 3000,
      "depth": 4000,
      "forward": 1500,
      "link": 1272,
      "timeout": 5000
    },
    {
      "duration": 1700,
      "clip": 1700,
      "aim": 329,
      "hit": 429,
      "lock": 1500,
      "active": 300,
      "scan": 500,
      "width": 3000,
      "depth": 4000,
      "forward": 1500,
      "link": 1417,
      "timeout": 5000
    }
  ],
  "spiketail": [
    {
      "duration": 1500,
      "clip": 1000,
      "aim": 156,
      "hit": 256,
      "lock": 600,
      "active": 300,
      "scan": 500,
      "width": 3000,
      "depth": 4000,
      "forward": 500
    }
  ],
  "firebeak": [
    {
      "duration": 1500,
      "clip": 1500,
      "aim": 156,
      "hit": 256,
      "lock": 600,
      "active": 300,
      "scan": 500,
      "width": 3000,
      "depth": 4000,
      "forward": 1500
    }
  ],
  "lizard": [
    {
      "duration": 1500,
      "clip": 1500,
      "hit": 300,
      "lock": 1500,
      "speed": 15000,
      "lifetime": 2000,
      "height": 500,
      "forward": 0
    }
  ],
  "boar": [
    {
      "duration": 1600,
      "clip": 1500,
      "hit": 460,
      "lock": 1500,
      "speed": 15000,
      "lifetime": 2000,
      "height": 1000,
      "forward": 2000
    }
  ],
  "piglet": [
    {
      "duration": 1600,
      "clip": 1500,
      "hit": 460,
      "lock": 1500,
      "speed": 15000,
      "lifetime": 2000,
      "height": 0,
      "forward": 600
    }
  ],
  "behavior": {
    "stationary": [
      "lizard"
    ],
    "look": 1500,
    "retryScans": 1,
    "homeRadius": 600,
    "pursuitDisplay": [
      "lizard"
    ],
    "healing": {
      "actors": [
        "azure",
        "crimson",
        "cheetah",
        "lizard",
        "spiketail",
        "boar",
        "firebeak",
        "bear"
      ],
      "amount": 225,
      "speed": 10000,
      "delay": 9,
      "flight": 5960
    },
    "spawnResist": {
      "azure": 4000,
      "crimson": 4000,
      "cheetah": 2000,
      "cub": 2000,
      "lizard": 2000,
      "boar": 2000,
      "piglet": 2000,
      "firebeak": 2000,
      "bear": 2000,
      "spiketail": 2000
    },
    "buffs": {
      "duration": 70000,
      "azure": {
        "reduction": 2000,
        "mana": 300,
        "period": 1000
      },
      "crimson": {
        "slow": 1500,
        "stacks": 2,
        "duration": 2000,
        "hero": {
          "base": 35,
          "growth": 7,
          "cooldown": 350
        },
        "monster": {
          "base": 60,
          "growth": 14,
          "cooldown": 500,
          "duration": 2000,
          "period": 1000
        }
      }
    },
    "burrow": {
      "sink": 200,
      "turn": 300,
      "dive": 500,
      "reset": 800,
      "end": 1600
    }
  },
  "sources": [
    {
      "key": "63a902d3d1bebe33",
      "sha256": "a2f4c9009d4ee0898fe77646f27bf6a3fc9754988b509dd4b8780f6394e159be"
    },
    {
      "key": "e02e4f46920c06e4",
      "sha256": "d902896118621e0d20795f4976d8a74f06264491b110fd0178661f3ee70d3f6a"
    },
    {
      "key": "316b52be03436a42",
      "sha256": "387ccfb25447fb842cb2432614c3328d9626790d8a9db3bc8d3426b3dab08155"
    },
    {
      "key": "4e65239b5c628950",
      "sha256": "a559a1682e2cfcc7824e9e911fda0678b61d76635cf9d6f0118b4451cb0fe5e9"
    },
    {
      "key": "4de3c374bf802ab4",
      "sha256": "8981f5afdc3f5ccf101d427efa83fff88298c36d8630d68c606e6fdffc8e4f5e"
    },
    {
      "key": "1c2773864eaead47",
      "sha256": "1f298ea71701693e5994586ce9e6609403394c82448dcf131a2878d772dac36b"
    },
    {
      "key": "19d9379a6bfc8d03",
      "sha256": "16a1bee39d431e0f4c5de4cfec82a5ba9996b75c8a12605482569fcc543c6f5f"
    },
    {
      "key": "ea1faf3a98522bbb",
      "sha256": "507d10ea17e29f89c79b5312f2446e4498904cf1962a64896b8ab82a6051ecda"
    },
    {
      "key": "2bddeaa219408bf8",
      "sha256": "cbb83c66450716e4976240fa9352dce181aaf773a3d460b9319aae9af63fa9ed"
    },
    {
      "key": "3367d39c013cc9f4",
      "sha256": "594cbcaf94fd84c0527aa4c23803bfd3f1d017be921b2a550a1083bffef0bc2b"
    },
    {
      "key": "690c33e9db2d9e1d",
      "sha256": "1aafbe4f21ee5ba1e357048d8bd9bf461fdff080cd779a5e9ebab3ab801f5676"
    },
    {
      "key": "f59c3bf2c74f5d96",
      "sha256": "15e31fb033e4efb04f60fc908e0f1713201e1353d25c9effba111beee6f3a393"
    },
    {
      "key": "55370bf027b3a0f2",
      "sha256": "92904124393545c281aa4f6b0ebb6ae319d79e1477009ad1e90330fc99443346"
    },
    {
      "key": "1dafa39fef9cbbc9",
      "sha256": "33d04bcd4c9c6ce3e2cc0cbff8e12d3d048c24f3b8ac0bf8d73f441475d9e463"
    },
    {
      "key": "cb85d4d179f20f18",
      "sha256": "94a313231461b12eaf60e05fd70c3cce7a2045f245cf85188f198464bcab4c9e"
    },
    {
      "key": "03c57f2731c7a0da",
      "sha256": "54c573bf510f773ec460cf8b5c7fc3d99fb4f428bd9f931df95d4bdec9a0b316"
    },
    {
      "key": "3362582f81617110",
      "sha256": "6a67eafc1de5bdc608edc69d6bae6badcb5cca5935f6bd8674809c1fa6145b40"
    },
    {
      "key": "fbecbb08c96058fc",
      "sha256": "c0c6755a29ddae35a73c349f41eada57bf9d4f52fb448cca43bb19647663aa31"
    },
    {
      "key": "78f56d494ab41c65",
      "sha256": "6aca3a98bad5c700e0e769c5bc5679cbb4f58e18cf465533b64d4bc6d8c59020"
    },
    {
      "key": "15a902e4e7482463",
      "sha256": "8d3f22bc23e056c73754c02b1f39a92cd354d086a17a4285904f73b7d750c939"
    },
    {
      "key": "6ace7d9e989e8d71",
      "sha256": "f6a2427d1af7ce3714bb27dfa817e0f4b9987b321740ae8876d6930b23b48eea"
    },
    {
      "key": "110e37b7a336e169",
      "sha256": "db81a3ab34e6c156ba50154eda09b390be38354e37039c5149d1a626880eff66"
    },
    {
      "key": "baf8461de85e4115",
      "sha256": "00c14bc2baab9595f8fbae2872579f40d2eacc4eec7d584923b01b4ac473ae1a"
    },
    {
      "key": "7a5971c4a8665ac3",
      "sha256": "d560e93240b2cd80ffe8cd0515f33b50c04a43eea58144772c8e7b58a05d4cfc"
    },
    {
      "key": "3aa8b5e7280e2eeb",
      "sha256": "704352eeb61e858afd85e622a9578dd4902006bc9f40de0384ef8a1ad13a5713"
    },
    {
      "key": "7d82f363cf6a999a",
      "sha256": "4380b39d1e6356c34667da2bc564f5944f98a8881df4d9159d55719611f60b72"
    },
    {
      "key": "fa6b621f28803314",
      "sha256": "0797eaa8f6ca3acc4c59d5713dd5930635aae3f66b58d323acd2c09ba292cc8e"
    },
    {
      "key": "16fb3afdc4334d0b",
      "sha256": "0797eaa8f6ca3acc4c59d5713dd5930635aae3f66b58d323acd2c09ba292cc8e"
    },
    {
      "key": "b379692c011819d4",
      "sha256": "db3ff2213b1ce8f9e2eecbb739d2072af0eb82b87ec1f728ffc956d8102275c4"
    },
    {
      "key": "12decc4a00da9e79",
      "sha256": "1c2e5bececf33f388307e871ac68e1257ba0eb48e2b22c160cd077a56fefa532"
    },
    {
      "key": "b9fd40f08b8ec0ff",
      "sha256": "4b9750c47181c36a6a68b41c4aada184bb90d0c4007f6357157e85847de14370"
    },
    {
      "key": "0b1f4e1ff9478734",
      "sha256": "3b88faabe1ef79c70d9bf412a37ef34932ec6ed1a11c6ef2549cd5578640ff13"
    },
    {
      "key": "7527b3fb07ae5408",
      "sha256": "7b06eee13ecea87233e431b3613bb3d6a1241b139707f5dc335f59967397f373"
    },
    {
      "key": "35783e08c7b33656",
      "sha256": "614be10499c62b110313149fc703c4b99b4f637ac2ebae3ee8f9894610de3192"
    },
    {
      "key": "358c112b8720ce9f",
      "sha256": "d8159eca67a10230f5c2d0ce76bf04b5a7d8beed5a9cc70c2bb431d1cf605203"
    },
    {
      "key": "d50542c9a77aa99e",
      "sha256": "d0a1b789bd9e5dc8a49d8b6338b5a911a86c2d99d77bc05e9d26c1ab504c5b41"
    },
    {
      "key": "03ce4d2871099f4d",
      "sha256": "7161ffd745bc62eaa8f015a828ce99f870cce459e0f0718f3cc73a640b83c059"
    },
    {
      "key": "cc02015efe411ace",
      "sha256": "6a780c758d9140ad3eaf661188bfef4659777d4d3b70dcaedab8456ac97fbccc"
    },
    {
      "key": "8640841d1435c505",
      "sha256": "905147e33204fb96b3a900463738927d296043dca6d657eced8c03d5c70ffee9"
    },
    {
      "key": "d87f9dff4a929959",
      "sha256": "b1071db91eddb22e6b20caaf86136cb0b49979529c7fad50f807715edea67aa0"
    },
    {
      "key": "06a42a1f345eb2c1",
      "sha256": "5bde487b955eaf076099bca1c7f469335ab8b08c2fc9eac2730cc0d16052538c"
    },
    {
      "key": "15022795a7b72591",
      "sha256": "cac7cb4b5f1e84172a559c7e0854ab4aa70f69bf25ec34fb964f2ac6b5118b96"
    },
    {
      "package": "2000000000",
      "key": "3cd364534e742e9d",
      "sha256": "6db37e076187ea116f6ea328f34c6c71b4b195c9ee6ff836dbdbf0b362ff9439"
    },
    {
      "key": "83543a87f1ef02ec",
      "sha256": "a76255e1d02b4d58cc9defce356555710598abd55a11b957a4b518ee565c84b1"
    },
    {
      "key": "820fc43e90332e10",
      "sha256": "ecd1220105e007c3faa6c01c97f501e64f3f6f422e24b509fc1629d70cfa48c8"
    },
    {
      "key": "e0693b5072189cbf",
      "sha256": "d147172d20f4092adba25d0b72cd49032d62aaa3c0f6a57fa0d60bd7b8a7f560"
    }
  ]
}
