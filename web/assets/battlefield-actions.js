// Extracted by tools/skill_actions.py from 12.1.1.10. Milliseconds and thousandths of a map unit.
export const battlefieldActions={
  "tower": {
    "charge": 300,
    "speed": 15000,
    "flight": 4650,
    "stages": [
      1,
      3,
      5
    ]
  },
  "defenseBolt": {
    "speed": 12000,
    "flight": 4950,
    "heights": {
      "large": 3000,
      "small": 2500
    }
  },
  "warrior": {
    "duration": 1000,
    "release": [
      500
    ],
    "link": 950,
    "timeout": 5000
  },
  "wizard": {
    "duration": 1300,
    "release": [
      400,
      400,
      370
    ],
    "link": 1250,
    "timeout": 5000
  },
  "super": {
    "duration": 1500,
    "release": [
      330,
      330
    ],
    "link": 330,
    "timeout": 10000
  },
  "archer": {
    "duration": 1300,
    "release": [
      233
    ]
  },
  "ballista": {
    "duration": 1000,
    "release": [
      205
    ]
  },
  "cannon": {
    "duration": 1060,
    "release": [
      200
    ]
  },
  "vanguard": {
    "duration": 1200,
    "release": [
      205
    ]
  },
  "tempest": {
    "duration": 1200,
    "release": [
      205
    ]
  },
  "tempestHeavy": {
    "duration": 2000,
    "release": [
      1400
    ],
    "arc": 700,
    "height": 1500,
    "lift": 2000,
    "endOffset": 3000
  },
  "fireball": {
    "speed": 15000,
    "height": 2000,
    "duration": 2000,
    "depth": 0
  },
  "ballistaBolt": {
    "speed": 15000,
    "depth": 2000,
    "height": 1000
  },
  "arrow": {
    "speed": 8000,
    "depth": 2000
  },
  "bolt": {
    "speed": 8000,
    "depth": 2000
  },
  "shell": {
    "speed": 15000,
    "depth": 2000,
    "height": 700,
    "forward": 300
  },
  "sources": {
    "tower": [
      {
        "key": "2b836c0019f2241f",
        "sha256": "3cdf2f29e051eaa0b99609609857a97f3c3fae408a8588abe367ee7beb621636"
      },
      {
        "key": "1dfe9350af6f5f5b",
        "sha256": "d34df53ca8a2fa513168e551508d04ad0f8edfd834fe582679d07fcaa96d6baa"
      },
      {
        "key": "c7384745f504afb3",
        "sha256": "0cc654acf1ab8b59061b153a62d0b44e48c6f4a8c3d22bfd64d2bf3a6e6d2514"
      },
      {
        "key": "71bd3f24031ebe39",
        "sha256": "27122f16ce47741aa59cef8e1dba198d96489a3a4b995426fd377042038079da"
      }
    ],
    "defense": [
      {
        "key": "eb8443a959dcc1e7",
        "sha256": "2af3675ee80bea6b819904f8c6492e0567109f8d063e8bea2d550f389fbe2e55"
      },
      {
        "key": "07357b837575385d",
        "sha256": "54f4795f28c3e860e284487423fb2bf0b6d55c8a4fe342c6a180d738d18f6e35"
      },
      {
        "key": "a6e2aafbb4eab3b5",
        "sha256": "f919a1eaadcde037bca5081f517888ce6d2dd18bf39688cc7bc1fc1478ea8789"
      },
      {
        "key": "0a2dc697d814b8cc",
        "sha256": "619c6677107b53009be717758631cc0cc1b66744d0b3ecb331fcc7ca498b5b56"
      }
    ],
    "defenseBolt": [
      {
        "key": "d8f48a132adf10d6",
        "sha256": "1da4b809f5f39c9f071469856e64b5f5572b4d2ec6b9eca1bf53307266036339"
      },
      {
        "key": "74307d2e4635ac1d",
        "sha256": "8b39562a0f2d3d27ce709528354e6ae52a40a237ba0710af81ed725b81fc70f3"
      },
      {
        "key": "ff7958e54df04d10",
        "sha256": "8042449124f18a51ebbf83f00b700a9ae780362f910f5fc35cec3512335c8245"
      },
      {
        "key": "13444e4b611354eb",
        "sha256": "beef9fa4d2575619437e7764a363f47e617ba0d6e7932441c217cd77a3073494"
      }
    ],
    "warrior": [
      {
        "key": "aafae56038a07e66",
        "sha256": "7dd0ed856a04073b89ac227885bea7b4b6659e6821610a94c223afc93603bcc3"
      },
      {
        "key": "49ed2571fb606b2c",
        "sha256": "c1634ca13651dacfaac46d9a4c50a4d0d6f76ed5bf90b29e6e46a99af462a758"
      }
    ],
    "wizard": [
      {
        "key": "5b83c9ff69642fd2",
        "sha256": "d5884bce1e4405c480b4c9d8eb6ef422c4d1b319612a9811f8bcdb9105f8757a"
      },
      {
        "key": "58f98548eaa90499",
        "sha256": "e5bc9f96378194ea48844becc56f18273faaa17829b298c84511c31ea1607936"
      },
      {
        "key": "59fdf790ebf29499",
        "sha256": "cb2f12f0ff784ef1b77fc932c585c71758bcf5e5da68691fca9f4e8959cdd161"
      }
    ],
    "super": [
      {
        "key": "5173633b2345e6cc",
        "sha256": "54bb0d2fb517164d6d7cc231ac889b58384749a83913277975c9a22875f69ca8"
      },
      {
        "key": "4fe1577bbd1a659a",
        "sha256": "4505785dfb873c533576ff55f7451e9ff06cfbbd7aa618e0e34fa4d35b2e21d7"
      },
      {
        "key": "52f5c261e00a740d",
        "sha256": "89194b687c35fa765383933f94f09db4b79efed0c461f83f0425cda86399d563"
      },
      {
        "key": "2c3345ed7ed1c738",
        "sha256": "e3ce343eb6b9984b5349eb07976f5d9cd06e7b5b9fb4267f9aaebf0dc6bbf7b0"
      }
    ],
    "archer": [
      {
        "key": "fe1b324acc5bdf43",
        "sha256": "656f44772e82696b92cbcd68b0ca5a23760226161791d42c65da256ad6f29ce5"
      },
      {
        "key": "40a6c063d2f5887e",
        "sha256": "4a00c1a350b0b279afab7550c1e5f0c4ebe39b6cf5f282d8001e2389fd195baf"
      }
    ],
    "ballista": [
      {
        "key": "0384db2331a4cff0",
        "sha256": "586171a5c99bab4471f816917b61da1ef2abff5deacfcc878018d3f7e4e164f8"
      }
    ],
    "cannon": [
      {
        "key": "1e52b294ec861676",
        "sha256": "63bbb3feccdd3dea9c607f00796b8dd527f3a6cd2e675d700813eb9fd573b5b8"
      }
    ],
    "vanguard": [
      {
        "key": "87666038b59a7e37",
        "sha256": "de8313d1612e45bc868fb7850d11962f51c49e3b44764f22b9fbdbaed1810bb8"
      },
      {
        "key": "d21fe98660305767",
        "sha256": "20354bdd1baf2291e0d7e6a8a72c9e5e305ca6e711a1893a43675a3711a9b44d"
      }
    ],
    "tempest": [
      {
        "key": "2d0d58981f7bcf61",
        "sha256": "a985d37b5d8f39b84e5809b8e91e952e1eda508cba693a5eee59771c8c626b85"
      },
      {
        "key": "389ebf43ca61ce2e",
        "sha256": "a985d37b5d8f39b84e5809b8e91e952e1eda508cba693a5eee59771c8c626b85"
      }
    ],
    "tempestHeavy": [
      {
        "key": "24f3c18796b2be14",
        "sha256": "5728d4902c6f22839213b1b060c2294ed64ac223f969fbb0a0335850c7ebb5e5"
      },
      {
        "key": "315865e98336e4b3",
        "sha256": "5728d4902c6f22839213b1b060c2294ed64ac223f969fbb0a0335850c7ebb5e5"
      },
      {
        "key": "6c52a3a65e558091",
        "sha256": "7433fca0e0286fa97a4a0af12f985eb9cd9445ea87b691d6c6fc7ead5678c4c0"
      },
      {
        "key": "79849e004b1b78f2",
        "sha256": "7433fca0e0286fa97a4a0af12f985eb9cd9445ea87b691d6c6fc7ead5678c4c0"
      }
    ],
    "fireball": [
      {
        "key": "9ae49c1f28f35499",
        "sha256": "fb223d3391861cf285969bd68f0a915147cce27b02ee6b56f89abb0d562d79af"
      },
      {
        "key": "4f5bccff7ddcaf16",
        "sha256": "8a8188eba1db232137872755963832fd481a773bad022379783897d12f11161a"
      }
    ],
    "ballistaBolt": [
      {
        "key": "cbe7f463f95134c3",
        "sha256": "f234dbb8d8576073943054e4eb53d90191db839b69639e9fc5b4c6a68c2ee711"
      }
    ],
    "arrow": [
      {
        "key": "3627d243043ade9a",
        "sha256": "9cfc14faadba7a240ed209cb7aa5d0fbcbe52d1d1178bddf79b9cf8d694e10fd"
      }
    ],
    "bolt": [
      {
        "key": "03b9c58371847af7",
        "sha256": "253cbad14c5423a60a0d73b50c8afffe0c6f7933d5ff48e002ed326a79843a72"
      },
      {
        "key": "006cf1cb5229c1de",
        "sha256": "2e7123cc7125435a064aac9cf59333bc660015ecf32464cd194c54678af7835e"
      },
      {
        "key": "c3bb6384313685a4",
        "sha256": "3ab31fa9f9c286d03ab3a79be8bb1b0089ca256db261a943ed7a0e5500fb4146"
      },
      {
        "key": "8d20f9047f4971ac",
        "sha256": "d586112d876c05c86df095d20ed4e0d4239f1ede27839aaed12a1d252e4a86b3"
      },
      {
        "key": "d5bea0fb27bfd1ee",
        "sha256": "3ab31fa9f9c286d03ab3a79be8bb1b0089ca256db261a943ed7a0e5500fb4146"
      },
      {
        "key": "a0bc46e972efe0e4",
        "sha256": "3ab31fa9f9c286d03ab3a79be8bb1b0089ca256db261a943ed7a0e5500fb4146"
      }
    ],
    "shell": [
      {
        "key": "88895ea35ab16db0",
        "sha256": "b2794169be1c4848df665d80cc5ca95d273fa5cbc9b2b2713cf86bbcfe8aa241"
      }
    ]
  }
}
