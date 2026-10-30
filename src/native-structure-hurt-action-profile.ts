// Generated source hurt actions; baseline and request stages only.
export const NATIVE_STRUCTURE_HURT_ACTION_SOURCE = {
  "url": "/reference/native-combat/structure-hurt-actions.json",
  "sha256": "58f8575e0360f32ffd7cc47e59a4dc89fc7ad7e122fc5552a734ebb0f3894b7c"
} as const;
export const NATIVE_STRUCTURE_HURT_ACTION_PROFILE = {
  "50000": {
    "combineId": 50000,
    "functionType": 0,
    "parameters": [
      0,
      0,
      10000,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "growthGroups": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "rawDuration": 0,
    "bAgeImmeExcute": 0,
    "bAgeImmeStop": 0,
    "programKey": "ecb81a089eb32bca",
    "programSha256": "53f72d384ab0f6810cdbf646000d20897c7d3a284b7314c12c14083e691586df",
    "declaredActionMs": 1200,
    "skillFuncInstantTrack": 3,
    "skillFuncInstantStartMs": 2,
    "tracks": [
      {
        "index": 0,
        "eventClass": "AGE::FilterTargetType",
        "flags": 0,
        "conditions": [],
        "events": [
          {
            "startMs": 0,
            "durationMs": 0,
            "properties": [
              {
                "propertyIndex": 0,
                "name": "targetId",
                "value": 1,
                "sourceByteOffset": 103
              },
              {
                "propertyIndex": 1,
                "name": "bFilterHero",
                "value": true,
                "sourceByteOffset": 113
              },
              {
                "propertyIndex": 5,
                "name": "bFilterMonsterNonAdvanced",
                "value": true,
                "sourceByteOffset": 120
              },
              {
                "propertyIndex": 6,
                "name": "bFilterMonsterAdvanced",
                "value": true,
                "sourceByteOffset": 127
              },
              {
                "propertyIndex": 7,
                "name": "bFilterMonsterSoldier",
                "value": true,
                "sourceByteOffset": 134
              },
              {
                "propertyIndex": 8,
                "name": "bFilterMonsterCreep",
                "value": true,
                "sourceByteOffset": 141
              },
              {
                "propertyIndex": 9,
                "name": "bFilterMonsterBoss",
                "value": true,
                "sourceByteOffset": 148
              },
              {
                "propertyIndex": 12,
                "name": "bFilterOrgan",
                "value": true,
                "sourceByteOffset": 155
              },
              {
                "propertyIndex": 13,
                "name": "bFilterEye",
                "value": true,
                "sourceByteOffset": 162
              }
            ]
          }
        ]
      },
      {
        "index": 3,
        "eventClass": "AGE::SkillFuncInstant",
        "flags": 0,
        "conditions": [],
        "events": [
          {
            "startMs": 2,
            "durationMs": 0,
            "properties": []
          }
        ]
      },
      {
        "index": 4,
        "eventClass": "AGE::HitTriggerTick",
        "flags": 0,
        "conditions": [
          {
            "id": 0,
            "value": true
          }
        ],
        "events": [
          {
            "startMs": 0,
            "durationMs": 0,
            "properties": [
              {
                "propertyIndex": 0,
                "name": "targetId",
                "value": 0,
                "sourceByteOffset": 506
              },
              {
                "propertyIndex": 1,
                "name": "objId",
                "value": 1,
                "sourceByteOffset": 516
              },
              {
                "propertyIndex": 5,
                "name": "lastHit",
                "value": true,
                "sourceByteOffset": 526
              },
              {
                "propertyIndex": 14,
                "name": "TargetSkillCombine_1",
                "value": 5000091,
                "sourceByteOffset": 533
              }
            ]
          }
        ]
      },
      {
        "index": 5,
        "eventClass": "AGE::FilterTargetType",
        "flags": 0,
        "conditions": [],
        "events": [
          {
            "startMs": 0,
            "durationMs": 0,
            "properties": [
              {
                "propertyIndex": 0,
                "name": "targetId",
                "value": 1,
                "sourceByteOffset": 581
              },
              {
                "propertyIndex": 1,
                "name": "bFilterHero",
                "value": true,
                "sourceByteOffset": 591
              },
              {
                "propertyIndex": 2,
                "name": "bFilterCallActor",
                "value": true,
                "sourceByteOffset": 598
              },
              {
                "propertyIndex": 12,
                "name": "bFilterOrgan",
                "value": true,
                "sourceByteOffset": 605
              },
              {
                "propertyIndex": 13,
                "name": "bFilterEye",
                "value": true,
                "sourceByteOffset": 612
              },
              {
                "propertyIndex": 42,
                "name": "bFilterConfigID",
                "value": true,
                "sourceByteOffset": 619
              },
              {
                "propertyIndex": 43,
                "name": "configIds",
                "value": [
                  52700
                ],
                "sourceByteOffset": 626
              },
              {
                "propertyIndex": 44,
                "name": "bAnd",
                "value": true,
                "sourceByteOffset": 640
              }
            ]
          }
        ]
      },
      {
        "index": 6,
        "eventClass": "AGE::HitTriggerTick",
        "flags": 0,
        "conditions": [
          {
            "id": 5,
            "value": true
          }
        ],
        "events": [
          {
            "startMs": 0,
            "durationMs": 0,
            "properties": [
              {
                "propertyIndex": 0,
                "name": "targetId",
                "value": 0,
                "sourceByteOffset": 690
              },
              {
                "propertyIndex": 1,
                "name": "objId",
                "value": 1,
                "sourceByteOffset": 700
              },
              {
                "propertyIndex": 5,
                "name": "lastHit",
                "value": true,
                "sourceByteOffset": 710
              },
              {
                "propertyIndex": 14,
                "name": "TargetSkillCombine_1",
                "value": 5000092,
                "sourceByteOffset": 717
              }
            ]
          }
        ]
      }
    ],
    "conditionalRequests": [
      {
        "trackId": 4,
        "flags": 0,
        "conditions": [
          {
            "id": 0,
            "value": true
          }
        ],
        "startMs": 0,
        "combineId": 5000091,
        "targetId": 0,
        "objId": 1
      },
      {
        "trackId": 6,
        "flags": 0,
        "conditions": [
          {
            "id": 5,
            "value": true
          }
        ],
        "startMs": 0,
        "combineId": 5000092,
        "targetId": 0,
        "objId": 1
      }
    ]
  },
  "500009": {
    "combineId": 500009,
    "functionType": 0,
    "parameters": [
      0,
      0,
      10000,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "growthGroups": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "rawDuration": 0,
    "bAgeImmeExcute": 0,
    "bAgeImmeStop": 0,
    "programKey": "6f33ce94ddaf184d",
    "programSha256": "3eb7c360b3e19cdc421d4c76fa58133792b207e11a72897f6294251ca104ea17",
    "declaredActionMs": 1200,
    "skillFuncInstantTrack": 4,
    "skillFuncInstantStartMs": 2,
    "tracks": [
      {
        "index": 0,
        "eventClass": "AGE::FilterTargetType",
        "flags": 0,
        "conditions": [],
        "events": [
          {
            "startMs": 0,
            "durationMs": 0,
            "properties": [
              {
                "propertyIndex": 0,
                "name": "targetId",
                "value": 1,
                "sourceByteOffset": 103
              },
              {
                "propertyIndex": 4,
                "name": "bCheckCallAsHero",
                "value": true,
                "sourceByteOffset": 113
              }
            ]
          }
        ]
      },
      {
        "index": 1,
        "eventClass": "AGE::FilterTargetType",
        "flags": 0,
        "conditions": [],
        "events": [
          {
            "startMs": 0,
            "durationMs": 0,
            "properties": [
              {
                "propertyIndex": 0,
                "name": "targetId",
                "value": 1,
                "sourceByteOffset": 158
              },
              {
                "propertyIndex": 1,
                "name": "bFilterHero",
                "value": true,
                "sourceByteOffset": 168
              },
              {
                "propertyIndex": 5,
                "name": "bFilterMonsterNonAdvanced",
                "value": true,
                "sourceByteOffset": 175
              },
              {
                "propertyIndex": 6,
                "name": "bFilterMonsterAdvanced",
                "value": true,
                "sourceByteOffset": 182
              },
              {
                "propertyIndex": 7,
                "name": "bFilterMonsterSoldier",
                "value": true,
                "sourceByteOffset": 189
              },
              {
                "propertyIndex": 8,
                "name": "bFilterMonsterCreep",
                "value": true,
                "sourceByteOffset": 196
              },
              {
                "propertyIndex": 9,
                "name": "bFilterMonsterBoss",
                "value": true,
                "sourceByteOffset": 203
              },
              {
                "propertyIndex": 12,
                "name": "bFilterOrgan",
                "value": true,
                "sourceByteOffset": 210
              },
              {
                "propertyIndex": 13,
                "name": "bFilterEye",
                "value": true,
                "sourceByteOffset": 217
              }
            ]
          }
        ]
      },
      {
        "index": 4,
        "eventClass": "AGE::SkillFuncInstant",
        "flags": 0,
        "conditions": [],
        "events": [
          {
            "startMs": 2,
            "durationMs": 0,
            "properties": []
          }
        ]
      },
      {
        "index": 5,
        "eventClass": "AGE::HitTriggerTick",
        "flags": 1,
        "conditions": [
          {
            "id": 1,
            "value": true
          },
          {
            "id": 0,
            "value": true
          }
        ],
        "events": [
          {
            "startMs": 0,
            "durationMs": 0,
            "properties": [
              {
                "propertyIndex": 0,
                "name": "targetId",
                "value": 0,
                "sourceByteOffset": 566
              },
              {
                "propertyIndex": 1,
                "name": "objId",
                "value": 1,
                "sourceByteOffset": 576
              },
              {
                "propertyIndex": 5,
                "name": "lastHit",
                "value": true,
                "sourceByteOffset": 586
              },
              {
                "propertyIndex": 14,
                "name": "TargetSkillCombine_1",
                "value": 5000091,
                "sourceByteOffset": 593
              }
            ]
          }
        ]
      },
      {
        "index": 6,
        "eventClass": "AGE::FilterTargetType",
        "flags": 0,
        "conditions": [],
        "events": [
          {
            "startMs": 0,
            "durationMs": 0,
            "properties": [
              {
                "propertyIndex": 0,
                "name": "targetId",
                "value": 1,
                "sourceByteOffset": 641
              },
              {
                "propertyIndex": 1,
                "name": "bFilterHero",
                "value": true,
                "sourceByteOffset": 651
              },
              {
                "propertyIndex": 2,
                "name": "bFilterCallActor",
                "value": true,
                "sourceByteOffset": 658
              },
              {
                "propertyIndex": 12,
                "name": "bFilterOrgan",
                "value": true,
                "sourceByteOffset": 665
              },
              {
                "propertyIndex": 13,
                "name": "bFilterEye",
                "value": true,
                "sourceByteOffset": 672
              },
              {
                "propertyIndex": 42,
                "name": "bFilterConfigID",
                "value": true,
                "sourceByteOffset": 679
              },
              {
                "propertyIndex": 43,
                "name": "configIds",
                "value": [
                  52700
                ],
                "sourceByteOffset": 686
              },
              {
                "propertyIndex": 44,
                "name": "bAnd",
                "value": true,
                "sourceByteOffset": 700
              }
            ]
          }
        ]
      },
      {
        "index": 7,
        "eventClass": "AGE::HitTriggerTick",
        "flags": 0,
        "conditions": [
          {
            "id": 6,
            "value": true
          }
        ],
        "events": [
          {
            "startMs": 0,
            "durationMs": 0,
            "properties": [
              {
                "propertyIndex": 0,
                "name": "targetId",
                "value": 0,
                "sourceByteOffset": 750
              },
              {
                "propertyIndex": 1,
                "name": "objId",
                "value": 1,
                "sourceByteOffset": 760
              },
              {
                "propertyIndex": 5,
                "name": "lastHit",
                "value": true,
                "sourceByteOffset": 770
              },
              {
                "propertyIndex": 14,
                "name": "TargetSkillCombine_1",
                "value": 5000092,
                "sourceByteOffset": 777
              }
            ]
          }
        ]
      }
    ],
    "conditionalRequests": [
      {
        "trackId": 5,
        "flags": 1,
        "conditions": [
          {
            "id": 1,
            "value": true
          },
          {
            "id": 0,
            "value": true
          }
        ],
        "startMs": 0,
        "combineId": 5000091,
        "targetId": 0,
        "objId": 1
      },
      {
        "trackId": 7,
        "flags": 0,
        "conditions": [
          {
            "id": 6,
            "value": true
          }
        ],
        "startMs": 0,
        "combineId": 5000092,
        "targetId": 0,
        "objId": 1
      }
    ]
  },
  "50001": {
    "combineId": 50001,
    "functionType": 0,
    "parameters": [
      0,
      0,
      10000,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "growthGroups": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "rawDuration": 0,
    "bAgeImmeExcute": 0,
    "bAgeImmeStop": 0,
    "programKey": "fde494898ff0d058",
    "programSha256": "3c76cff41d48ba599e61be3648addfd0fffbe8b799ac4d55d6ad196517222f88",
    "declaredActionMs": 1200,
    "skillFuncInstantTrack": 3,
    "skillFuncInstantStartMs": 2,
    "tracks": [
      {
        "index": 0,
        "eventClass": "AGE::FilterTargetType",
        "flags": 0,
        "conditions": [],
        "events": [
          {
            "startMs": 0,
            "durationMs": 0,
            "properties": [
              {
                "propertyIndex": 0,
                "name": "targetId",
                "value": 1,
                "sourceByteOffset": 103
              },
              {
                "propertyIndex": 1,
                "name": "bFilterHero",
                "value": true,
                "sourceByteOffset": 113
              },
              {
                "propertyIndex": 5,
                "name": "bFilterMonsterNonAdvanced",
                "value": true,
                "sourceByteOffset": 120
              },
              {
                "propertyIndex": 6,
                "name": "bFilterMonsterAdvanced",
                "value": true,
                "sourceByteOffset": 127
              },
              {
                "propertyIndex": 7,
                "name": "bFilterMonsterSoldier",
                "value": true,
                "sourceByteOffset": 134
              },
              {
                "propertyIndex": 8,
                "name": "bFilterMonsterCreep",
                "value": true,
                "sourceByteOffset": 141
              },
              {
                "propertyIndex": 9,
                "name": "bFilterMonsterBoss",
                "value": true,
                "sourceByteOffset": 148
              },
              {
                "propertyIndex": 12,
                "name": "bFilterOrgan",
                "value": true,
                "sourceByteOffset": 155
              },
              {
                "propertyIndex": 13,
                "name": "bFilterEye",
                "value": true,
                "sourceByteOffset": 162
              }
            ]
          }
        ]
      },
      {
        "index": 3,
        "eventClass": "AGE::SkillFuncInstant",
        "flags": 0,
        "conditions": [],
        "events": [
          {
            "startMs": 2,
            "durationMs": 0,
            "properties": []
          }
        ]
      },
      {
        "index": 4,
        "eventClass": "AGE::HitTriggerTick",
        "flags": 0,
        "conditions": [
          {
            "id": 0,
            "value": true
          }
        ],
        "events": [
          {
            "startMs": 0,
            "durationMs": 0,
            "properties": [
              {
                "propertyIndex": 0,
                "name": "targetId",
                "value": 0,
                "sourceByteOffset": 506
              },
              {
                "propertyIndex": 1,
                "name": "objId",
                "value": 1,
                "sourceByteOffset": 516
              },
              {
                "propertyIndex": 5,
                "name": "lastHit",
                "value": true,
                "sourceByteOffset": 526
              },
              {
                "propertyIndex": 14,
                "name": "TargetSkillCombine_1",
                "value": 50000910,
                "sourceByteOffset": 533
              }
            ]
          }
        ]
      },
      {
        "index": 5,
        "eventClass": "AGE::FilterTargetType",
        "flags": 0,
        "conditions": [],
        "events": [
          {
            "startMs": 0,
            "durationMs": 0,
            "properties": [
              {
                "propertyIndex": 0,
                "name": "targetId",
                "value": 1,
                "sourceByteOffset": 581
              },
              {
                "propertyIndex": 1,
                "name": "bFilterHero",
                "value": true,
                "sourceByteOffset": 591
              },
              {
                "propertyIndex": 2,
                "name": "bFilterCallActor",
                "value": true,
                "sourceByteOffset": 598
              },
              {
                "propertyIndex": 12,
                "name": "bFilterOrgan",
                "value": true,
                "sourceByteOffset": 605
              },
              {
                "propertyIndex": 13,
                "name": "bFilterEye",
                "value": true,
                "sourceByteOffset": 612
              },
              {
                "propertyIndex": 42,
                "name": "bFilterConfigID",
                "value": true,
                "sourceByteOffset": 619
              },
              {
                "propertyIndex": 43,
                "name": "configIds",
                "value": [
                  52700
                ],
                "sourceByteOffset": 626
              },
              {
                "propertyIndex": 44,
                "name": "bAnd",
                "value": true,
                "sourceByteOffset": 640
              }
            ]
          }
        ]
      },
      {
        "index": 6,
        "eventClass": "AGE::HitTriggerTick",
        "flags": 0,
        "conditions": [
          {
            "id": 5,
            "value": true
          }
        ],
        "events": [
          {
            "startMs": 0,
            "durationMs": 0,
            "properties": [
              {
                "propertyIndex": 0,
                "name": "targetId",
                "value": 0,
                "sourceByteOffset": 690
              },
              {
                "propertyIndex": 1,
                "name": "objId",
                "value": 1,
                "sourceByteOffset": 700
              },
              {
                "propertyIndex": 5,
                "name": "lastHit",
                "value": true,
                "sourceByteOffset": 710
              },
              {
                "propertyIndex": 14,
                "name": "TargetSkillCombine_1",
                "value": 50000920,
                "sourceByteOffset": 717
              }
            ]
          }
        ]
      }
    ],
    "conditionalRequests": [
      {
        "trackId": 4,
        "flags": 0,
        "conditions": [
          {
            "id": 0,
            "value": true
          }
        ],
        "startMs": 0,
        "combineId": 50000910,
        "targetId": 0,
        "objId": 1
      },
      {
        "trackId": 6,
        "flags": 0,
        "conditions": [
          {
            "id": 5,
            "value": true
          }
        ],
        "startMs": 0,
        "combineId": 50000920,
        "targetId": 0,
        "objId": 1
      }
    ]
  },
  "5000091": {
    "combineId": 5000091,
    "functionType": 0,
    "parameters": [
      1,
      30,
      0,
      0,
      0,
      0,
      18,
      3,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "growthGroups": [
      0,
      3,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "rawDuration": 0,
    "bAgeImmeExcute": 0,
    "bAgeImmeStop": 0,
    "programKey": "eec078779ce0efee",
    "programSha256": "d112dde717dcc9547a6946ce406b234056b4a4986f07fb6f3f9e3a2d8c9db243",
    "declaredActionMs": 1200,
    "skillFuncInstantTrack": 2,
    "skillFuncInstantStartMs": 2,
    "tracks": [
      {
        "index": 2,
        "eventClass": "AGE::SkillFuncInstant",
        "flags": 0,
        "conditions": [],
        "events": [
          {
            "startMs": 2,
            "durationMs": 0,
            "properties": []
          }
        ]
      }
    ],
    "conditionalRequests": []
  },
  "5000092": {
    "combineId": 5000092,
    "functionType": 0,
    "parameters": [
      1,
      80,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "growthGroups": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "rawDuration": 0,
    "bAgeImmeExcute": 1,
    "bAgeImmeStop": 0,
    "programKey": "eec078779ce0efee",
    "programSha256": "d112dde717dcc9547a6946ce406b234056b4a4986f07fb6f3f9e3a2d8c9db243",
    "declaredActionMs": 1200,
    "skillFuncInstantTrack": 2,
    "skillFuncInstantStartMs": 2,
    "tracks": [
      {
        "index": 2,
        "eventClass": "AGE::SkillFuncInstant",
        "flags": 0,
        "conditions": [],
        "events": [
          {
            "startMs": 2,
            "durationMs": 0,
            "properties": []
          }
        ]
      }
    ],
    "conditionalRequests": []
  },
  "50000910": {
    "combineId": 50000910,
    "functionType": 0,
    "parameters": [
      1,
      30,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "growthGroups": [
      0,
      3,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "rawDuration": 0,
    "bAgeImmeExcute": 0,
    "bAgeImmeStop": 0,
    "programKey": "3f1a0fb18de120e3",
    "programSha256": "d112dde717dcc9547a6946ce406b234056b4a4986f07fb6f3f9e3a2d8c9db243",
    "declaredActionMs": 1200,
    "skillFuncInstantTrack": 2,
    "skillFuncInstantStartMs": 2,
    "tracks": [
      {
        "index": 2,
        "eventClass": "AGE::SkillFuncInstant",
        "flags": 0,
        "conditions": [],
        "events": [
          {
            "startMs": 2,
            "durationMs": 0,
            "properties": []
          }
        ]
      }
    ],
    "conditionalRequests": []
  },
  "50000920": {
    "combineId": 50000920,
    "functionType": 0,
    "parameters": [
      1,
      80,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "growthGroups": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "rawDuration": 0,
    "bAgeImmeExcute": 1,
    "bAgeImmeStop": 0,
    "programKey": "3f1a0fb18de120e3",
    "programSha256": "d112dde717dcc9547a6946ce406b234056b4a4986f07fb6f3f9e3a2d8c9db243",
    "declaredActionMs": 1200,
    "skillFuncInstantTrack": 2,
    "skillFuncInstantStartMs": 2,
    "tracks": [
      {
        "index": 2,
        "eventClass": "AGE::SkillFuncInstant",
        "flags": 0,
        "conditions": [],
        "events": [
          {
            "startMs": 2,
            "durationMs": 0,
            "properties": []
          }
        ]
      }
    ],
    "conditionalRequests": []
  }
} as const;
