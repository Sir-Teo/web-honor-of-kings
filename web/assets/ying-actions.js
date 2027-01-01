// Extracted by tools/skill_actions.py from 12.1.1.10. Milliseconds and thousandths of a map unit.
export const yingActions={
  "moon": {
    "box": {
      "width": 3000,
      "length": 5500,
      "offset": 2750
    },
    "hits": [
      100,
      350
    ],
    "active": [
      200,
      200
    ],
    "recovery": 400
  },
  "cloud": {
    "hold": 3000,
    "closing": 2300,
    "travel": 400,
    "distance": 4000,
    "full": 5000,
    "speed": 15000,
    "acceleration": -15000,
    "trail": {
      "width": 3000,
      "length": 3000,
      "offset": -1500
    },
    "finish": 350,
    "slash": {
      "width": 5000,
      "length": 5000,
      "offset": 2500
    },
    "active": 600,
    "recovery": 550
  },
  "star": {
    "windup": 500,
    "travel": 150,
    "distance": 7000,
    "back": 1100,
    "returning": 200,
    "passBox": {
      "width": 4000,
      "length": 9000,
      "offset": 3500
    },
    "active": 200,
    "flurry": 697,
    "stab": 700,
    "stabBox": {
      "width": 4000,
      "length": 5000,
      "offset": -1500
    },
    "interval": 67,
    "hits": 4,
    "recovery": 1400
  },
  "stats": {
    "peace": {
      "base": 50,
      "increase": 50,
      "levels": 14,
      "attack": 3500,
      "shield": {
        "base": 260,
        "increase": 260,
        "levels": 14,
        "health": 450,
        "duration": 2000
      },
      "speed": {
        "base": 250,
        "increase": 250,
        "levels": 14,
        "duration": 1000
      }
    },
    "thrust": {
      "base": 50,
      "increase": 50,
      "levels": 14,
      "attack": 3500,
      "heal": {
        "base": 90,
        "increase": 90,
        "levels": 14,
        "health": 125,
        "missing": 10000
      }
    },
    "final": {
      "base": 100,
      "increase": 100,
      "levels": 14,
      "attack": 7000,
      "heal": {
        "base": 180,
        "increase": 180,
        "levels": 14,
        "health": 250,
        "missing": 10000
      },
      "alternate": {
        "base": 180,
        "increase": 90,
        "levels": 14,
        "health": 250,
        "missing": 10000
      },
      "slow": {
        "rate": 5000,
        "duration": 500
      }
    },
    "wildfire": {
      "base": 150,
      "increase": 150,
      "levels": 14,
      "attack": 9000,
      "missing": 10000,
      "threshold": 5000,
      "speed": 20000,
      "guard": {
        "base": 1000,
        "growth": 286
      },
      "duration": 800
    },
    "basic": {
      "base": 180,
      "growth": 36,
      "bonus": 6000
    },
    "slow": {
      "base": 1500,
      "growth": 300,
      "duration": 1000
    },
    "charge": {
      "base": 2500,
      "growth": 500,
      "duration": 3000,
      "ramp": 2000,
      "interval": 100
    },
    "star": {
      "base": 180,
      "growth": 90,
      "bonus": 6000
    },
    "burn": {
      "base": 50,
      "growth": 25,
      "bonus": 1600
    },
    "guard": {
      "base": 3000,
      "growth": 1500,
      "duration": 1400
    }
  },
  "sweep": {
    "hit": 200,
    "active": 400,
    "recovery": 550,
    "launch": 200,
    "duration": 3000,
    "delay": 0,
    "interval": 200,
    "radius": 5500,
    "angle": 120
  },
  "spin": {
    "hit": 250,
    "active": 200,
    "recovery": 400,
    "launch": 0,
    "duration": 3000,
    "delay": 300,
    "interval": 200,
    "radius": 3500
  },
  "peace": {
    "hits": [
      0,
      250,
      500,
      750
    ],
    "active": [
      250,
      250,
      250,
      250
    ],
    "box": {
      "width": 5000,
      "length": 5000,
      "offset": 1000
    },
    "recovery": 1000
  },
  "thrust": {
    "hits": [
      100,
      400,
      800
    ],
    "active": [
      300,
      300,
      300
    ],
    "box": {
      "width": 3000,
      "length": 7000,
      "offset": 3500
    },
    "recovery": 1000
  },
  "wildfire": {
    "launch": 1000,
    "box": {
      "width": 3400,
      "length": 10000,
      "offset": 0
    },
    "speed": 24000,
    "recovery": 1300
  },
  "sources": [
    {
      "key": "1009d45042967e61",
      "sha256": "91bf8b921f219aef6779976e34aa0859121ef7670a72cb10c442fdbd2965f48a"
    },
    {
      "key": "a431d97bf674a7e4",
      "sha256": "977bf5477efb427aa8bb42c562b06282578714b7a5f7256023f9eb3a25b914f4"
    },
    {
      "key": "a1b50f4e9385e033",
      "sha256": "e96bc596bca3dbe285d5cbfd40c373a4457f14abed02265c5f22dbe82bd440d3"
    },
    {
      "key": "d6d10cecc40b1797",
      "sha256": "08a69eadd911bb494b8b9cbe2e9c9da3246511437633ac49d709918693f97f85"
    },
    {
      "key": "c78516e835c848a9",
      "sha256": "2ff14b441d05881c5e4650142b63393e8245b7d76f21e69448771cfd8df3ec6d"
    },
    {
      "key": "c4fbd230b6242b53",
      "sha256": "e204cff22fb3321f310ffee7f64dc867ba90de2f1d0a909f0dac6ddad41870c8"
    },
    {
      "key": "d443f14d2631e7b3",
      "sha256": "1a57664ec8b09ec8da65d62b8ec09f438f2d4be385f17bdc0b301952282b3618"
    },
    {
      "key": "5742120fa5d4040a",
      "sha256": "a7015a6076a47f7fad71dd18f22667487bf5fc4dba63848199a7c6626faddead"
    },
    {
      "key": "54da689a061bfe87",
      "sha256": "ecfd9627040a69908f6bc6c2cef062a8ace87e1e31131f0d6514ab13a47b0032"
    },
    {
      "key": "55dae7f9a78fc12c",
      "sha256": "a3028660ce8e0089a09d4b76f24ca593a44f391586199e8e003dd5b9a3dd333e"
    },
    {
      "key": "d452398d866371ab",
      "sha256": "1bf5e06aae63d9e460cbe036a9bfb5835dc493e46d3aecf87f4e78c5118f4a93"
    },
    {
      "key": "d6d80afcc426e978",
      "sha256": "34136776ffbb44ec2980d6280bec70b347d9af77a351c2f4c54a71896da226cd"
    },
    {
      "key": "e01e002912960389",
      "sha256": "173b0384781ae89924daacd10bedcf09345fdcc0ee9a150a5566dc6626a7780c"
    },
    {
      "key": "477cb68cf5de51e4",
      "sha256": "80e1134cdb69b16b998410a22855332cbd0561420c86ac9aff47b0a1ad32f49c"
    },
    {
      "key": "45f6e41d37516cea",
      "sha256": "2558551d66669b1b577488f1ae5838d86b1e7e14754670bbe51220034b0263ae"
    },
    {
      "key": "d87f9dff4a929959",
      "sha256": "b1071db91eddb22e6b20caaf86136cb0b49979529c7fad50f807715edea67aa0"
    }
  ]
}
