// Generated compact source projection; regenerate with build_browser_fountain_profile.py.
export const NATIVE_FOUNTAIN_SOURCE = [
  {
    "url": "/reference/native-combat/fountain-source.json",
    "sha256": "8937e0103f0cf0bd399afb041e75ebc9f4bbb8fdff555209f9f0d56b33e040d8"
  },
  {
    "url": "/reference/native-combat/fountain-amount.json",
    "sha256": "a13bc8e78678b906d802d18f70d4729e9ae1ca91ba7599223d19295e6aa7901b"
  },
  {
    "url": "/reference/native-combat/fountain-timing.json",
    "sha256": "ed96d389a377b6f35d983b8dfce8529d877240cabc554f2b3878069d24d86c0e"
  },
  {
    "url": "/reference/native-combat/fountain-range.json",
    "sha256": "b71b6a573d84eee7b7b3c674ecffd93009a8f9057a6c605a05c13e2cbab5f12b"
  }
] as const;
export const NATIVE_FOUNTAIN_PROFILE = {
  "sceneKey": "1cd66375ce632345",
  "combineId": 90015,
  "intervalMs": 250,
  "radiusRaw": 6000,
  "queryLimit": 40,
  "hpPercent": 5,
  "magicBasisPoints": 500,
  "areas": [
    {
      "camp": 1,
      "sourceCfgId": 21,
      "centerRaw": {
        "x": -55200,
        "y": 800,
        "z": -55100
      }
    },
    {
      "camp": 2,
      "sourceCfgId": 35,
      "centerRaw": {
        "x": 54410,
        "y": 800,
        "z": 54460
      }
    }
  ],
  "policy": "prepared-unshaped-XZ-point;configured-camp-role-filters;Game-unit-order;neutral-heal-energy-setters;no-native-manager-order-claim"
} as const;
