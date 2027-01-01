// Extracted by tools/skill_actions.py from 12.1.1.10. Milliseconds and thousandths of a map unit.
export const riverActions={
  "reign": {
    "duration": 300,
    "height": 1500,
    "lifetime": 90000,
    "targets": 3,
    "interval": 3000,
    "radius": 4000,
    "hero": [
      [
        20,
        10
      ],
      [
        60,
        30
      ]
    ],
    "other": [
      [
        60,
        30
      ],
      [
        100,
        50
      ]
    ],
    "speed": [
      1000,
      500
    ]
  },
  "vanguard": {
    "reach": 2000,
    "immunity": 3200,
    "disrupt": 3200
  },
  "sunder": {
    "duration": 3000,
    "reduction": 0.2
  },
  "weakness": {
    "duration": 3000,
    "reduction": 0.15
  },
  "awakening": {
    "radius": 8000,
    "height": 700,
    "span": 1000,
    "scan": 500,
    "lifetime": 90000,
    "hero": 0.02,
    "other": 0.2,
    "refill": 5000,
    "shield": {
      "start": 1200000,
      "step": 30000,
      "base": 2000,
      "growth": 150,
      "maximum": 5000
    }
  },
  "behavior": {
    "retarget": 4,
    "darkSlotOneBelow": 0.3,
    "retryScans": 1,
    "homeRadius": 600,
    "spellWeight": 180,
    "basicWeight": 120
  },
  "intervals": {
    "overlord": 2000,
    "tyrant": 2000,
    "storm": 1500
  },
  "wound": {
    "duration": 1000,
    "healing": 0.1
  },
  "bond": {
    "duration": 90000,
    "penalty": [
      0.5,
      0.6
    ]
  },
  "counter": {
    "cooldown": 6000,
    "normal": {
      "contact": 1400,
      "radius": 2400,
      "power": 0.5
    },
    "bonded": {
      "contact": 1403,
      "radius": 3120,
      "power": 0.5
    }
  },
  "sweep": {
    "clip": 2000,
    "lock": 2000,
    "radius": 6000,
    "contact": 654,
    "span": 800,
    "scan": 500,
    "limit": 1,
    "power": 2.0,
    "pure": false,
    "cooldown": 12000,
    "reach": 7500
  },
  "bash": {
    "clip": 3000,
    "lock": 3000,
    "radius": 6500,
    "contact": 1000,
    "span": 200,
    "scan": 300,
    "limit": 1,
    "power": 2.0,
    "pure": false,
    "forward": 3000,
    "cooldown": 10000,
    "reach": 7500
  },
  "jump": {
    "clip": 2400,
    "lock": 2800,
    "radius": 5000,
    "contact": 1500,
    "span": 200,
    "scan": 300,
    "limit": 1,
    "power": 1.0,
    "pure": false,
    "cooldown": 12000,
    "reach": 5500
  },
  "roar": {
    "clip": 4600,
    "lock": 5300,
    "radius": 7000,
    "contact": 1100,
    "span": 2500,
    "scan": 528,
    "limit": 5,
    "power": 1.0,
    "pure": false,
    "cooldown": 10000,
    "reach": 4500
  },
  "darkRoar": {
    "clip": 4600,
    "lock": 5300,
    "radius": 7000,
    "contact": 1100,
    "span": 3000,
    "scan": 528,
    "limit": 6,
    "power": 1.0,
    "pure": false,
    "cooldown": 10000,
    "reach": 2500
  },
  "stomp": {
    "clip": 1900,
    "lock": 1927,
    "radius": 5000,
    "contact": 838,
    "span": 200,
    "scan": 300,
    "limit": 1,
    "power": 2.0,
    "pure": true,
    "cooldown": 12000,
    "reach": 5500
  },
  "thunder": {
    "clip": 5300,
    "lock": 5300,
    "radius": 6000,
    "contact": 1100,
    "span": 3000,
    "scan": 528,
    "limit": 6,
    "power": 0.6,
    "pure": true,
    "cooldown": 10000,
    "reach": 5000
  },
  "shadowPath": {
    "sweep": 10000,
    "duration": 60000,
    "freeze": 500,
    "reduction": 10,
    "bonus": 10
  },
  "basic": {
    "overlord": [
      {
        "hit": 366,
        "clip": 1500,
        "lock": 1300,
        "power": 1.2,
        "pure": false,
        "link": 1433,
        "timeout": 5000
      },
      {
        "hit": 349,
        "clip": 1800,
        "lock": 1600,
        "power": 1.2,
        "pure": false,
        "link": 1300,
        "timeout": 5000
      }
    ],
    "tyrant": [
      {
        "hit": 296,
        "clip": 1600,
        "lock": 1400,
        "width": 3000,
        "depth": 4000,
        "forward": 1500,
        "side": 0,
        "power": 1.0,
        "pure": false,
        "link": 1529,
        "timeout": 5000
      },
      {
        "hit": 361,
        "clip": 1600,
        "lock": 1400,
        "width": 3000,
        "depth": 4000,
        "forward": 1500,
        "side": 0,
        "power": 1.0,
        "pure": false,
        "link": 1500,
        "timeout": 5000
      }
    ],
    "darkTyrant": [
      {
        "hit": 413,
        "clip": 1600,
        "lock": 1400,
        "width": 3000,
        "depth": 4000,
        "forward": 1500,
        "side": 0,
        "power": 0.8,
        "pure": false,
        "link": 1500,
        "timeout": 5000
      },
      {
        "hit": 368,
        "clip": 1600,
        "lock": 1400,
        "width": 3000,
        "depth": 4000,
        "forward": 1500,
        "side": 0,
        "power": 0.8,
        "pure": false,
        "link": 1500,
        "timeout": 5000
      }
    ],
    "storm": [
      {
        "hit": 505,
        "clip": 1500,
        "lock": 1400,
        "width": 5000,
        "depth": 5000,
        "forward": 3000,
        "side": 1000,
        "power": 1.0,
        "pure": true,
        "link": 1500,
        "timeout": 5000
      },
      {
        "hit": 451,
        "clip": 1500,
        "lock": 1400,
        "width": 5000,
        "depth": 5000,
        "forward": 3000,
        "side": -1000,
        "power": 1.0,
        "pure": true,
        "link": 1500,
        "timeout": 5000
      }
    ]
  },
  "sources": [
    {
      "key": "d87f9dff4a929959",
      "sha256": "b1071db91eddb22e6b20caaf86136cb0b49979529c7fad50f807715edea67aa0"
    },
    {
      "key": "97227c5c25477455",
      "sha256": "f6d716f0e1273d9aba6d69b4364d34f703bd0923b153a23ce45eafa126974aaf"
    },
    {
      "key": "b4dfe634461d1b80",
      "sha256": "48f78acc9ca903517f6cec53090c8441a4422b87e177ab30dfd5549702a13ce0"
    },
    {
      "key": "54a03200e671d6f1",
      "sha256": "8f9d9af846b7e13f289d6ee823f831915bc339b59816fcbf2caa47999fa261d1"
    },
    {
      "key": "371996c10586aece",
      "sha256": "963d9118b60968aac609c94f5e29c376446e7ead5644e9ea272e1fa5b4bb2e43"
    },
    {
      "key": "e9aef71b1bb241b7",
      "sha256": "f597a9b34e4be73e5636ddd8b5e49ee0b1f3514f6b01d45bfc6d2c0f12425b72"
    },
    {
      "key": "35822c3b47d91e52",
      "sha256": "476bf215e219aac711d2a5be46f7ecb9be9832679ceeeb3c80ce1d47a7837790"
    },
    {
      "key": "092bafd8bb567b28",
      "sha256": "f902fc715bb20e924c9be964f6b1e5d8b01a11d5123bc5de81f21f0b33c402ac"
    },
    {
      "key": "b6d6ac8c2454a2e1",
      "sha256": "a8549e54ca19269216d4b2e02c26d58e631ad93706bf45939c41cbfb2934d39d"
    },
    {
      "key": "772b8678c59bd1a9",
      "sha256": "0119a522cfa598e431e7a3097b88770aa289fe92c2da5990c84f5087e1cf238d"
    },
    {
      "key": "f4b0d2eb86cf00c3",
      "sha256": "bca58b223e64ab9e0152683067d3cb7a9d44b359777e56f21b98cf4c64f4ddc2"
    },
    {
      "key": "33405741016d6cff",
      "sha256": "b4553a5734588194c3aae31769bfde68a121a18c017b097260152d65d6313a07"
    },
    {
      "key": "65c916f8d7a7c570",
      "sha256": "ac98590a3f5f366b90366736aa91fa4199e6a0c2e920c4dbbc7243d67d79a2b1"
    },
    {
      "key": "38c5c758ea1cf8b3",
      "sha256": "26a6804beb268784ad7aed0d26d52a898d6734144b5ac11f99d9c9697e1740aa"
    },
    {
      "key": "eea2c4f53cdd9008",
      "sha256": "24acffaf2635c8499f7095015811775177a0465f7392cb3b0c8f765080711f68"
    },
    {
      "key": "64a6474036bf15b0",
      "sha256": "1f3cd9e57acb51bd8311dfad620cbc56aa92b0e23579e8f20bd38e50d8c6a2a5"
    },
    {
      "key": "320f33d9e0926a0d",
      "sha256": "08a68defba0b391e9b36ceb5c12a139f109aba1e534f863d7f3beef3e079e6a1"
    },
    {
      "key": "266d6aee544da6e0",
      "sha256": "9a7f1b05f7b0ed3b4734e82042ce30d4fe62c3fbec3e2fd6f540e5e890d5ba8f"
    },
    {
      "key": "a518ea9c17d58943",
      "sha256": "3d222b1720f69375fb5f23159184596560fd51266cc3b056b9de876f20fd9227"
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
      "key": "d98d347e2b0c0ac5",
      "sha256": "33d9b6482adb0784100f551e7119769b6853bae4557cdc07e27b74891ed6ac63"
    },
    {
      "key": "d0b3d2fc82813b1d",
      "sha256": "84b0b3b1ff1748c77fcc89d12b89fc22a2d84a99907f720fb33510680f3e2dd0"
    },
    {
      "key": "45eb940037dbcd7c",
      "sha256": "84b0b3b1ff1748c77fcc89d12b89fc22a2d84a99907f720fb33510680f3e2dd0"
    },
    {
      "key": "bf061e1f0d158454",
      "sha256": "98e0f6881fd924e8cc18b8f41896b7bb1c44e8a200dc015c060a79d907c57fbf"
    },
    {
      "key": "d35a73e1a13e5716",
      "sha256": "03eae5419786e71353d3fbfd4298eb53d3e100efb9824e0898a3211e10389928"
    },
    {
      "key": "4bb8803bf9572557",
      "sha256": "6cba24c078e5b50688af45ca482fd375aaefb12b7e0e3170d1470565b99666ff"
    },
    {
      "key": "bec0b68daca297a7",
      "sha256": "6cba24c078e5b50688af45ca482fd375aaefb12b7e0e3170d1470565b99666ff"
    },
    {
      "key": "7741f3ddc581efda",
      "sha256": "fdd7aa0db31c9a9db529c7205dcdcec3e473b2b95a80e1609460b3f303990d50"
    },
    {
      "key": "c2a653cf708e812e",
      "sha256": "fdd7aa0db31c9a9db529c7205dcdcec3e473b2b95a80e1609460b3f303990d50"
    },
    {
      "key": "21d2716f1329c76e",
      "sha256": "f375663cadfa59886c298539eeddbdfe168c486514604ef0724d92a1c35ccf68"
    },
    {
      "key": "94646ad066ee65d7",
      "sha256": "f375663cadfa59886c298539eeddbdfe168c486514604ef0724d92a1c35ccf68"
    },
    {
      "key": "1fd1cb112d9adecb",
      "sha256": "fd9061a102883abb0446b3ce1f260a68080514f87eda84f1df8cdbed4a68c35c"
    },
    {
      "key": "1dc57ab92f53f1cf",
      "sha256": "05b61979508ebd3c6c4baa2c15632a5b75cae655453b04c710e9225fa088ef43"
    },
    {
      "key": "c3aac517718857d7",
      "sha256": "73077426e803703e6e71722530b74bfb3c7be35615bf18519d05572113916703"
    },
    {
      "key": "f6ce9dc0841f9538",
      "sha256": "73077426e803703e6e71722530b74bfb3c7be35615bf18519d05572113916703"
    },
    {
      "key": "a0a02052d2c95967",
      "sha256": "f6463f82370de4cf99af38ad7b63d59fb0297e3ede77bcb079181f96eb30cace"
    },
    {
      "key": "95a9e018e776d572",
      "sha256": "f6463f82370de4cf99af38ad7b63d59fb0297e3ede77bcb079181f96eb30cace"
    },
    {
      "key": "6676a43674f7a3e5",
      "sha256": "d2a6fa5cdfeb90518d4e892dccfe7cca65cda906b68c33f93d85684df8b86e6b"
    },
    {
      "key": "b3fdbfad81cf2aad",
      "sha256": "d2a6fa5cdfeb90518d4e892dccfe7cca65cda906b68c33f93d85684df8b86e6b"
    },
    {
      "key": "663e1ab6f42fd1b9",
      "sha256": "5aa4bda8d8c311c9db6f7c458aa232152095fefb2c1af9d0b682f28ed0341a67"
    },
    {
      "key": "330899d2018848d5",
      "sha256": "5aa4bda8d8c311c9db6f7c458aa232152095fefb2c1af9d0b682f28ed0341a67"
    },
    {
      "key": "34f5d0ffa6402db8",
      "sha256": "44374ca16d1481505dbfaa5274521f2d74b5bd84743796be6e6cfb746cda2567"
    },
    {
      "key": "96ef5f4d64aab4b0",
      "sha256": "2d1fef9db1f6bc6e5bbf43e92ea201b0131d2f14bfd3c98f795f43fbe9c1a3e5"
    },
    {
      "key": "d0e353b202d0ed6e",
      "sha256": "c3666fc206fd13f7b19f0d1053fd1ab888e40dc5a0ff7611e6eb7d04d6741aa5"
    },
    {
      "key": "34b660da46297c22",
      "sha256": "08250fe15ccb8d6232d824875689e49df2e6d8cacd080a6ab008eb32f463f762"
    },
    {
      "key": "769a7088a46f1c98",
      "sha256": "f76c30beb8a7e35e89505967efdf7ea13e0d36c5bb285133a1aab6d30cef19d3"
    },
    {
      "key": "0e8dcb347c16a166",
      "sha256": "948ec7c06e398c1cf5c4045212738ff24404e55d3340bc1a552493656d13384c"
    },
    {
      "key": "c9850fac7bfa37ad",
      "sha256": "a12665d940c8f1e3ac75fe706f7180547b44bd2180ede8a3797779bac380f4c0"
    },
    {
      "package": "2000000000",
      "key": "3cd364534e742e9d",
      "sha256": "6db37e076187ea116f6ea328f34c6c71b4b195c9ee6ff836dbdbf0b362ff9439"
    }
  ]
}
