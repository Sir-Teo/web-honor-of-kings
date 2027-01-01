// Extracted by tools/skill_actions.py from 12.1.1.10. Milliseconds and thousandths of a map unit.
export const consortYuActions={
  "attackRelease": 100,
  "passiveStart": 0,
  "buff": {
    "duration": 30,
    "slot": 1
  },
  "stats": {
    "reach": 7500,
    "vault": {
      "base": 340,
      "growth": 170,
      "bonus": 10000
    },
    "vaultSpeed": {
      "base": 2000,
      "growth": 1000,
      "duration": 4000
    },
    "vaultSlow": {
      "base": 9000,
      "growth": 0,
      "duration": 2000
    },
    "oak": {
      "base": 740,
      "growth": 148,
      "bonus": 23000
    },
    "winds": {
      "base": 2000,
      "growth": 400,
      "duration": 2000
    },
    "windSpeed": {
      "base": 1250,
      "growth": 250,
      "duration": 2000
    },
    "nextBolt": 5000,
    "dryadBolt": {
      "base": 90,
      "attack": 1200
    },
    "dryadSlow": {
      "base": 1000,
      "growth": 72,
      "duration": 2000
    }
  },
  "arrows": {
    "basic": {
      "spawn": 0,
      "launch": 0,
      "speed": 15000,
      "forward": 1000,
      "side": 0,
      "depth": 2000
    },
    "left": {
      "spawn": 0,
      "launch": 0,
      "speed": 20000,
      "forward": 2000,
      "side": 350,
      "depth": 2000
    },
    "right": {
      "spawn": 132,
      "launch": 143,
      "speed": 20000,
      "forward": 2000,
      "side": -350,
      "depth": 2000
    }
  },
  "oak": {
    "release": 660,
    "recovery": 750,
    "duration": 1600,
    "delay": 66,
    "height": 1200,
    "forward": 1000,
    "width": 2000,
    "depth": 3000,
    "distance": 13500,
    "speed": 33000
  },
  "vault": {
    "takeoff": 50,
    "arrival": 264,
    "contact": 300,
    "retreat": 400,
    "landing": 800,
    "haste": 650,
    "volleys": [
      [
        {
          "at": 594,
          "bolt": "u1b2"
        }
      ],
      [
        {
          "at": 594,
          "bolt": "u1b3"
        },
        {
          "at": 726,
          "bolt": "u1b30"
        }
      ],
      [
        {
          "at": 594,
          "bolt": "u1b2"
        },
        {
          "at": 660,
          "bolt": "u1b30"
        },
        {
          "at": 726,
          "bolt": "u1b31"
        }
      ],
      [
        {
          "at": 594,
          "bolt": "u1b3"
        },
        {
          "at": 594,
          "bolt": "u1b30"
        },
        {
          "at": 660,
          "bolt": "u1b33"
        },
        {
          "at": 726,
          "bolt": "u1b32"
        }
      ],
      [
        {
          "at": 528,
          "bolt": "u1b2"
        },
        {
          "at": 594,
          "bolt": "u1b30"
        },
        {
          "at": 594,
          "bolt": "u1b31"
        },
        {
          "at": 660,
          "bolt": "u1b32"
        },
        {
          "at": 726,
          "bolt": "u1b33"
        }
      ],
      [
        {
          "at": 528,
          "bolt": "u1b2"
        },
        {
          "at": 594,
          "bolt": "u1b30"
        },
        {
          "at": 594,
          "bolt": "u1b31"
        },
        {
          "at": 594,
          "bolt": "u1b35"
        },
        {
          "at": 726,
          "bolt": "u1b33"
        },
        {
          "at": 726,
          "bolt": "u1b32"
        }
      ]
    ],
    "bolts": {
      "u1b2": {
        "delay": 66,
        "active": 3000,
        "speed": 19000,
        "side": 0,
        "forward": 1000,
        "depth": 2000,
        "bend": 0,
        "rise": 0
      },
      "u1b3": {
        "delay": 66,
        "active": 3000,
        "speed": 18000,
        "side": 0,
        "forward": 1000,
        "depth": 2000,
        "bend": -1500,
        "rise": 1000
      },
      "u1b30": {
        "delay": 66,
        "active": 3000,
        "speed": 18000,
        "side": 0,
        "forward": 1000,
        "depth": 2000,
        "bend": 1000,
        "rise": 1000
      },
      "u1b31": {
        "delay": 66,
        "active": 3000,
        "speed": 18000,
        "side": 0,
        "forward": 1000,
        "depth": 2000,
        "bend": -1500,
        "rise": 1000
      },
      "u1b33": {
        "delay": 66,
        "active": 3000,
        "speed": 18000,
        "side": 0,
        "forward": 1000,
        "depth": 2000,
        "bend": -2000,
        "rise": 1750
      },
      "u1b32": {
        "delay": 66,
        "active": 3000,
        "speed": 18000,
        "side": 0,
        "forward": 1000,
        "depth": 2000,
        "bend": 2000,
        "rise": 1750
      },
      "u1b35": {
        "delay": 66,
        "active": 3000,
        "speed": 19500,
        "side": -250,
        "forward": 1000,
        "depth": 2000,
        "bend": 0,
        "rise": 0
      }
    }
  },
  "sources": {
    "a1": {
      "key": "3a2d2563c89d9964",
      "sha256": "7ff7d01997907c41a61b6c4119d35d9860efaabecbfce5c650b9716c8c46682d"
    },
    "a2": {
      "key": "b9d8a4118b0275d5",
      "sha256": "1f8c30688ffee9f2637a8c7676272de4843355af03a6f4cbf332a06b39034df2"
    },
    "a3": {
      "key": "38a753f4ca9eae91",
      "sha256": "c7adfff41ca53069df8e9102d6dd6d94ab6073e9a69a07f52a54a878da67da80"
    },
    "a4": {
      "key": "bf11c35f8d08dc9a",
      "sha256": "75b956c948507a015266e409e5309318c2e5e0e215ae18b8983bf7a48fe8151b"
    },
    "single": {
      "key": "295cf5c41bd33170",
      "sha256": "7f8b7327957deaf70af0846493d71d4316cfe799eaae0db2d95e25dabedce833"
    },
    "double": {
      "key": "ac8e4ed15eae3bdf",
      "sha256": "db5b7e4e427274209396ecdcff23815492989d274cca66493162f55c175e7d24"
    },
    "oak": {
      "key": "e8fcbf169a46edd0",
      "sha256": "1f16d2ecc0a0a04b0cd191db1b95a12fa831f2dd5a7f4ca29c827eacc89a0a3c"
    },
    "oakFlight": {
      "key": "fb46ccdd49e4fe04",
      "sha256": "d5a2f506abddef020d1948bf9d61eba5867ba9f9993daad2f90988ba1a15a902"
    },
    "winds": {
      "key": "6b7773a3d99fa700",
      "sha256": "487747fc08c2374ace2d9c81622ccf9fad9dfffe8a20cdb3352958ff00692b23"
    },
    "shield": {
      "key": "f8573b470a8b44d5",
      "sha256": "aec9f10c5fe127daa3fe868cd13e864f5e63d2a88713be8df101a90571270a59"
    },
    "vault": {
      "key": "ae43e09f5cb29603",
      "sha256": "c2ff63f8473da00f419c7401d8343a773578fa00f8ac269b7e6100430fcd74da"
    },
    "volleys": [
      {
        "key": "4c41073b9e011e59",
        "sha256": "1f0d358bf9fba8b077bfe2664d8c5651248fde5197c6a61b0352f73a723a65d9"
      },
      {
        "key": "4fcb4af2fdacaf64",
        "sha256": "50365a242e04020684471155b793bdb067508932a51e5357b41a3dd97da6dcb5"
      },
      {
        "key": "4ec7d8a9dc3e1da5",
        "sha256": "b22aa4adbd15280fb520ceb374c83906146601f73cd81f561fd37786ab23b08a"
      },
      {
        "key": "4914b9a43bc35044",
        "sha256": "c32daabdef1922a912c0e70a7b754a8c117e96ed1b197d98d7c69b0f0bd19010"
      },
      {
        "key": "4810475c1ad5271d",
        "sha256": "55f6ebd1b3097c66ccb9f9ff7c21d9186b2a399539bda432f6b2e3506816ff09"
      },
      {
        "key": "4b9a8a137980b928",
        "sha256": "4e779070bef1c4c206ddb1c7a7a533bab0771e86e16e0b01f38b2f693a860c56"
      }
    ],
    "flights": {
      "u1b2": {
        "key": "3e0aa3c84cf209ca",
        "sha256": "dc97abf7b366c4e0dd8d858e23122ccbbf7ed51740c3f7be470b29d1b3107d4b"
      },
      "u1b3": {
        "key": "bfbd80e60d3be4bf",
        "sha256": "a0547203d8e9cd3d52a68fb073e7b03147526ed4bd4213bc33e5b777fa9f5d6e"
      },
      "u1b30": {
        "key": "8fbbf7aa3da8acb6",
        "sha256": "4530e99eb25a1e8d9454b4d96b9a847db8a97af9a34e60594e8bbf6dfadcd224"
      },
      "u1b31": {
        "key": "8e7681621c1dad3a",
        "sha256": "739503886f46435566d662c5ae195ca9ccd10e013bfff08b6f35173b010db35d"
      },
      "u1b32": {
        "key": "8db3993b7f539f22",
        "sha256": "e021572e58703e4616d662d674949ecce75d90d6db2aa3421b7a2901aa0233ec"
      },
      "u1b33": {
        "key": "8c6e23f35e48360e",
        "sha256": "c670893fa2588f3e89a4a594a86e571c1f9568e7d17790f943e8f8e6ca4a39df"
      },
      "u1b35": {
        "key": "8a45c18398f0b6fe",
        "sha256": "1068b1af69440e9db83bf9dc57b563ca1a2fdbe3631954b68c129f93f10e1081"
      }
    },
    "effects": {
      "key": "d87f9dff4a929959",
      "sha256": "b1071db91eddb22e6b20caaf86136cb0b49979529c7fad50f807715edea67aa0"
    },
    "skills": {
      "key": "d98d347e2b0c0ac5",
      "sha256": "33d9b6482adb0784100f551e7119769b6853bae4557cdc07e27b74891ed6ac63"
    }
  }
}
