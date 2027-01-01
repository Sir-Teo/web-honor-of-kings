// Extracted by tools/skill_actions.py from 12.1.1.10. Milliseconds and thousandths of a map unit.
export const lianPoActions={
  "ram": {
    "duration": 400,
    "distance": 5000,
    "speed": 14000,
    "width": 3500,
    "depth": 3000,
    "recovery": 600,
    "clip": 1100,
    "damage": {
      "base": 55,
      "growth": 11,
      "bonus": 1500,
      "maxHp": 500
    },
    "heavy": {
      "base": 250,
      "growth": 50,
      "bonus": 10000
    },
    "launch": 500
  },
  "magma": {
    "contact": 1000,
    "pull": 200,
    "recovery": 1200,
    "clip": 1800,
    "radii": [
      5000,
      3300,
      1600
    ],
    "damage": [
      {
        "base": 325,
        "growth": 65,
        "bonus": 8500
      },
      {
        "base": 162,
        "growth": 32,
        "bonus": 4250
      },
      {
        "base": 162,
        "growth": 32,
        "bonus": 4250
      }
    ],
    "shield": {
      "base": 360,
      "growth": 72,
      "health": 850,
      "duration": 5000
    },
    "slow": {
      "base": 1500,
      "growth": 300,
      "duration": 1000
    }
  },
  "tremor": {
    "start": 200,
    "travel": 262,
    "speed": 30303,
    "contacts": [
      750,
      1200,
      2550
    ],
    "radius": 5000,
    "center": 3500,
    "clip": 3200,
    "steer": [
      [
        900,
        1200
      ],
      [
        1800,
        2300
      ]
    ],
    "recovery": 3000,
    "damage": [
      {
        "base": 200,
        "growth": 100,
        "bonus": 5000
      },
      {
        "base": 400,
        "growth": 200,
        "bonus": 10000
      },
      {
        "base": 600,
        "growth": 300,
        "bonus": 15000,
        "maxHp": 1000
      }
    ],
    "centerDamage": [
      {
        "base": 0,
        "growth": 0,
        "bonus": 6000
      },
      {
        "base": 0,
        "growth": 0,
        "bonus": 9000
      },
      {
        "base": 0,
        "growth": 0,
        "bonus": 15000
      }
    ],
    "slows": [
      {
        "base": 1500,
        "growth": 750,
        "duration": 1000
      },
      {
        "base": 3000,
        "growth": 1500,
        "duration": 1000
      }
    ],
    "launch": 1000
  },
  "spiritHeal": {
    "base": 70,
    "growth": 5,
    "health": 150
  },
  "sources": [
    {
      "key": "94704c70e60194de",
      "sha256": "7fd664435ed52e5c7581411f593b699c9d10a755765025075aa9992bbb9688d2"
    },
    {
      "key": "e7be0d1155b77157",
      "sha256": "1485fc56fed1169c92c90f05fa8a0a3333a90ceec3467b0412cc76a539212e5e"
    },
    {
      "key": "97bd2028e59e54dd",
      "sha256": "489866f45d16e7151663936e6ca2c96e4c1d5476b2be946fb94acd258b961510"
    },
    {
      "key": "058a82b97748a383",
      "sha256": "6c203fcf756fcd7b19d8a8ae883a10a851de3c97a23414c9c45c738f9cb52203"
    },
    {
      "key": "4053e84e327b08ef",
      "sha256": "6c62cb2083fb55d138fec63938ef28a92f6ec99b12c742b0d349bd681e5a2900"
    },
    {
      "key": "d87f9dff4a929959",
      "sha256": "b1071db91eddb22e6b20caaf86136cb0b49979529c7fad50f807715edea67aa0"
    }
  ]
}
