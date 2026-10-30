// Generated source schedule addendum. No native active-cast or absolute wall-time admission.
export const NATIVE_STRUCTURE_RELEASE_SCHEDULE_SOURCE = {
  "url": "/reference/native-combat/structure-release-schedule.json",
  "sha256": "dbac747814dc76876c9cd42d1efe7ebd3041c77c89c663fee63835826f3cf280"
} as const;
export const NATIVE_STRUCTURE_RELEASE_SCHEDULE = {
  "50006": {
    "skillId": 50006,
    "kind": "tower",
    "rootKey": "680a901c1ad5aaec",
    "rootSha256": "b83d364a0d84fdbc0aad1b62e1ee096904b1afdcd867a03046c6e6b122a81c6b",
    "rootDeclaredMs": 300,
    "rawSkillAgeImmediateExecute": 0,
    "rootReleaseTrack": 0,
    "rootReleaseStartMs": 0,
    "rootCooldownTrack": 1,
    "rootCooldownStartMs": 0,
    "orderedRootTracks": [
      {
        "track": 0,
        "eventClass": "AGE::SpawnBulletTick",
        "typeHash": "0x6da996a2",
        "startMs": 0
      },
      {
        "track": 1,
        "eventClass": "AGE::SkillCDTriggerTick",
        "typeHash": "0xf16f957a",
        "startMs": 0
      }
    ],
    "spawnBulletImmediateFlag": false,
    "spawnBulletImmediateFlagSource": "omittedproperty22;constructorfalse retainedchild-action-startup dependency",
    "childKey": "71bd3f24031ebe39",
    "childSha256": "27122f16ce47741aa59cef8e1dba198d96489a3a4b995426fd377042038079da",
    "childDeclaredMs": 5000,
    "spawnObjectTrack": 0,
    "spawnObjectStartMs": 0,
    "towerCountPublicationTrack": 1,
    "towerCountPublicationStartMs": 0,
    "movement": [
      {
        "trackId": 13,
        "clockDomain": "movement-track-local",
        "conditionalActivationRebase": true,
        "firstAdmissionReceivesActionDelta": true,
        "startMs": 300,
        "endMs": 4950,
        "velocityRaw": 15000,
        "conditions": [
          {
            "id": 3,
            "value": true
          },
          {
            "id": 4,
            "value": true
          },
          {
            "id": 6,
            "value": true
          },
          {
            "id": 7,
            "value": true
          }
        ],
        "hitTrack": 18,
        "targetCombineId": 50000,
        "orderedStopTracksBeforeHit": [
          {
            "eventTrack": 15,
            "targetTrack": 13
          },
          {
            "eventTrack": 16,
            "targetTrack": 0
          }
        ]
      },
      {
        "trackId": 14,
        "clockDomain": "movement-track-local",
        "conditionalActivationRebase": true,
        "firstAdmissionReceivesActionDelta": true,
        "startMs": 300,
        "endMs": 4950,
        "velocityRaw": 15000,
        "conditions": [
          {
            "id": 10,
            "value": true
          }
        ],
        "hitTrack": 22,
        "targetCombineId": 50001,
        "orderedStopTracksBeforeHit": [
          {
            "eventTrack": 19,
            "targetTrack": 13
          },
          {
            "eventTrack": 20,
            "targetTrack": 0
          }
        ]
      }
    ],
    "initialChildTrackOrder": [
      {
        "track": 0,
        "eventClass": "AGE::SpawnObjectDuration",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 1,
        "eventClass": "AGE::TowerAttackCount",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 3,
        "eventClass": "AGE::NewCheckNumberTick",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 4,
        "eventClass": "AGE::NewCheckNumberTick",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 6,
        "eventClass": "AGE::NewCheckNumberTick",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 7,
        "eventClass": "AGE::NewCheckNumberTick",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 10,
        "eventClass": "AGE::NewCheckNumberTick",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 13,
        "eventClass": "AGE::MoveBulletDuration",
        "conditions": [
          {
            "id": 3,
            "value": true
          },
          {
            "id": 4,
            "value": true
          },
          {
            "id": 6,
            "value": true
          },
          {
            "id": 7,
            "value": true
          }
        ],
        "startMs": 300
      },
      {
        "track": 14,
        "eventClass": "AGE::MoveBulletDuration",
        "conditions": [
          {
            "id": 10,
            "value": true
          }
        ],
        "startMs": 300
      }
    ]
  },
  "500071": {
    "skillId": 500071,
    "kind": "tower",
    "rootKey": "3ee8c0c8acacd2da",
    "rootSha256": "124edef408e2f95343394c3774b06ec7b889e2c1446e8b8b60f4c5b66203c4d6",
    "rootDeclaredMs": 300,
    "rawSkillAgeImmediateExecute": 0,
    "rootReleaseTrack": 0,
    "rootReleaseStartMs": 0,
    "rootCooldownTrack": 1,
    "rootCooldownStartMs": 0,
    "orderedRootTracks": [
      {
        "track": 0,
        "eventClass": "AGE::SpawnBulletTick",
        "typeHash": "0x6da996a2",
        "startMs": 0
      },
      {
        "track": 1,
        "eventClass": "AGE::SkillCDTriggerTick",
        "typeHash": "0xf16f957a",
        "startMs": 0
      }
    ],
    "spawnBulletImmediateFlag": false,
    "spawnBulletImmediateFlagSource": "omittedproperty22;constructorfalse retainedchild-action-startup dependency",
    "childKey": "c7384745f504afb3",
    "childSha256": "0cc654acf1ab8b59061b153a62d0b44e48c6f4a8c3d22bfd64d2bf3a6e6d2514",
    "childDeclaredMs": 5000,
    "spawnObjectTrack": 0,
    "spawnObjectStartMs": 0,
    "towerCountPublicationTrack": 1,
    "towerCountPublicationStartMs": 0,
    "movement": [
      {
        "trackId": 13,
        "clockDomain": "movement-track-local",
        "conditionalActivationRebase": true,
        "firstAdmissionReceivesActionDelta": true,
        "startMs": 300,
        "endMs": 4950,
        "velocityRaw": 15000,
        "conditions": [
          {
            "id": 3,
            "value": true
          },
          {
            "id": 4,
            "value": true
          },
          {
            "id": 6,
            "value": true
          },
          {
            "id": 7,
            "value": true
          }
        ],
        "hitTrack": 18,
        "targetCombineId": 50000,
        "orderedStopTracksBeforeHit": [
          {
            "eventTrack": 15,
            "targetTrack": 13
          },
          {
            "eventTrack": 16,
            "targetTrack": 0
          }
        ]
      },
      {
        "trackId": 14,
        "clockDomain": "movement-track-local",
        "conditionalActivationRebase": true,
        "firstAdmissionReceivesActionDelta": true,
        "startMs": 300,
        "endMs": 4950,
        "velocityRaw": 15000,
        "conditions": [
          {
            "id": 10,
            "value": true
          }
        ],
        "hitTrack": 22,
        "targetCombineId": 50001,
        "orderedStopTracksBeforeHit": [
          {
            "eventTrack": 19,
            "targetTrack": 13
          },
          {
            "eventTrack": 20,
            "targetTrack": 0
          }
        ]
      }
    ],
    "initialChildTrackOrder": [
      {
        "track": 0,
        "eventClass": "AGE::SpawnObjectDuration",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 1,
        "eventClass": "AGE::TowerAttackCount",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 3,
        "eventClass": "AGE::NewCheckNumberTick",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 4,
        "eventClass": "AGE::NewCheckNumberTick",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 6,
        "eventClass": "AGE::NewCheckNumberTick",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 7,
        "eventClass": "AGE::NewCheckNumberTick",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 10,
        "eventClass": "AGE::NewCheckNumberTick",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 13,
        "eventClass": "AGE::MoveBulletDuration",
        "conditions": [
          {
            "id": 3,
            "value": true
          },
          {
            "id": 4,
            "value": true
          },
          {
            "id": 6,
            "value": true
          },
          {
            "id": 7,
            "value": true
          }
        ],
        "startMs": 300
      },
      {
        "track": 14,
        "eventClass": "AGE::MoveBulletDuration",
        "conditions": [
          {
            "id": 10,
            "value": true
          }
        ],
        "startMs": 300
      }
    ]
  },
  "50005": {
    "skillId": 50005,
    "kind": "crystal",
    "rootKey": "eb8443a959dcc1e7",
    "rootSha256": "2af3675ee80bea6b819904f8c6492e0567109f8d063e8bea2d550f389fbe2e55",
    "rootDeclaredMs": 300,
    "rawSkillAgeImmediateExecute": 0,
    "rootReleaseTrack": 0,
    "rootReleaseStartMs": 0,
    "rootCooldownTrack": 2,
    "rootCooldownStartMs": 0,
    "orderedRootTracks": [
      {
        "track": 0,
        "eventClass": "AGE::SpawnBulletTick",
        "typeHash": "0x6da996a2",
        "startMs": 0
      },
      {
        "track": 1,
        "eventClass": null,
        "typeHash": "0xc10a035c",
        "startMs": 0
      },
      {
        "track": 2,
        "eventClass": "AGE::SkillCDTriggerTick",
        "typeHash": "0xf16f957a",
        "startMs": 0
      }
    ],
    "spawnBulletImmediateFlag": false,
    "spawnBulletImmediateFlagSource": "omittedproperty22;constructorfalse retainedchild-action-startup dependency",
    "childKey": "d8f48a132adf10d6",
    "childSha256": "1da4b809f5f39c9f071469856e64b5f5572b4d2ec6b9eca1bf53307266036339",
    "childDeclaredMs": 5000,
    "spawnObjectTrack": 0,
    "spawnObjectStartMs": 0,
    "towerCountPublicationTrack": null,
    "towerCountPublicationStartMs": null,
    "movement": [
      {
        "trackId": 1,
        "clockDomain": "movement-track-local",
        "conditionalActivationRebase": false,
        "firstAdmissionReceivesActionDelta": true,
        "startMs": 0,
        "endMs": 4950,
        "velocityRaw": 12000,
        "conditions": [],
        "hitTrack": 4,
        "targetCombineId": 50000,
        "orderedStopTracksBeforeHit": [
          {
            "eventTrack": 2,
            "targetTrack": 1
          },
          {
            "eventTrack": 3,
            "targetTrack": 0
          }
        ]
      }
    ],
    "initialChildTrackOrder": [
      {
        "track": 0,
        "eventClass": "AGE::SpawnObjectDuration",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 1,
        "eventClass": "AGE::MoveBulletDuration",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 3,
        "eventClass": "AGE::StopTrack",
        "conditions": [
          {
            "id": 1,
            "value": true
          }
        ],
        "startMs": 0
      },
      {
        "track": 4,
        "eventClass": "AGE::HitTriggerTick",
        "conditions": [
          {
            "id": 1,
            "value": true
          }
        ],
        "startMs": 0
      }
    ]
  },
  "500081": {
    "skillId": 500081,
    "kind": "tower",
    "rootKey": "4423027d368a7121",
    "rootSha256": "d34611c643ffd4b5712c1ded0fae679a3e49c2a2053c2364a0aef952a9a870e7",
    "rootDeclaredMs": 300,
    "rawSkillAgeImmediateExecute": 0,
    "rootReleaseTrack": 0,
    "rootReleaseStartMs": 0,
    "rootCooldownTrack": 1,
    "rootCooldownStartMs": 0,
    "orderedRootTracks": [
      {
        "track": 0,
        "eventClass": "AGE::SpawnBulletTick",
        "typeHash": "0x6da996a2",
        "startMs": 0
      },
      {
        "track": 1,
        "eventClass": "AGE::SkillCDTriggerTick",
        "typeHash": "0xf16f957a",
        "startMs": 0
      }
    ],
    "spawnBulletImmediateFlag": false,
    "spawnBulletImmediateFlagSource": "omittedproperty22;constructorfalse retainedchild-action-startup dependency",
    "childKey": "1dfe9350af6f5f5b",
    "childSha256": "d34df53ca8a2fa513168e551508d04ad0f8edfd834fe582679d07fcaa96d6baa",
    "childDeclaredMs": 5000,
    "spawnObjectTrack": 0,
    "spawnObjectStartMs": 0,
    "towerCountPublicationTrack": 1,
    "towerCountPublicationStartMs": 0,
    "movement": [
      {
        "trackId": 13,
        "clockDomain": "movement-track-local",
        "conditionalActivationRebase": true,
        "firstAdmissionReceivesActionDelta": true,
        "startMs": 300,
        "endMs": 4950,
        "velocityRaw": 15000,
        "conditions": [
          {
            "id": 3,
            "value": true
          },
          {
            "id": 4,
            "value": true
          },
          {
            "id": 6,
            "value": true
          },
          {
            "id": 7,
            "value": true
          }
        ],
        "hitTrack": 18,
        "targetCombineId": 500009,
        "orderedStopTracksBeforeHit": [
          {
            "eventTrack": 15,
            "targetTrack": 13
          },
          {
            "eventTrack": 16,
            "targetTrack": 0
          }
        ]
      },
      {
        "trackId": 14,
        "clockDomain": "movement-track-local",
        "conditionalActivationRebase": true,
        "firstAdmissionReceivesActionDelta": true,
        "startMs": 300,
        "endMs": 4950,
        "velocityRaw": 15000,
        "conditions": [
          {
            "id": 10,
            "value": true
          }
        ],
        "hitTrack": 22,
        "targetCombineId": 50001,
        "orderedStopTracksBeforeHit": [
          {
            "eventTrack": 19,
            "targetTrack": 13
          },
          {
            "eventTrack": 20,
            "targetTrack": 0
          }
        ]
      }
    ],
    "initialChildTrackOrder": [
      {
        "track": 0,
        "eventClass": "AGE::SpawnObjectDuration",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 1,
        "eventClass": "AGE::TowerAttackCount",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 3,
        "eventClass": "AGE::NewCheckNumberTick",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 4,
        "eventClass": "AGE::NewCheckNumberTick",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 6,
        "eventClass": "AGE::NewCheckNumberTick",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 7,
        "eventClass": "AGE::NewCheckNumberTick",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 10,
        "eventClass": "AGE::NewCheckNumberTick",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 13,
        "eventClass": "AGE::MoveBulletDuration",
        "conditions": [
          {
            "id": 3,
            "value": true
          },
          {
            "id": 4,
            "value": true
          },
          {
            "id": 6,
            "value": true
          },
          {
            "id": 7,
            "value": true
          }
        ],
        "startMs": 300
      },
      {
        "track": 14,
        "eventClass": "AGE::MoveBulletDuration",
        "conditions": [
          {
            "id": 10,
            "value": true
          }
        ],
        "startMs": 300
      }
    ]
  },
  "500091": {
    "skillId": 500091,
    "kind": "tower",
    "rootKey": "92a8e0ccc0336695",
    "rootSha256": "57444fab895afc3a28f5efcfa3a0ea56c5fb226c6617ead7a227ca0cbdd27f04",
    "rootDeclaredMs": 300,
    "rawSkillAgeImmediateExecute": 0,
    "rootReleaseTrack": 0,
    "rootReleaseStartMs": 0,
    "rootCooldownTrack": 1,
    "rootCooldownStartMs": 0,
    "orderedRootTracks": [
      {
        "track": 0,
        "eventClass": "AGE::SpawnBulletTick",
        "typeHash": "0x6da996a2",
        "startMs": 0
      },
      {
        "track": 1,
        "eventClass": "AGE::SkillCDTriggerTick",
        "typeHash": "0xf16f957a",
        "startMs": 0
      }
    ],
    "spawnBulletImmediateFlag": false,
    "spawnBulletImmediateFlagSource": "omittedproperty22;constructorfalse retainedchild-action-startup dependency",
    "childKey": "2b836c0019f2241f",
    "childSha256": "3cdf2f29e051eaa0b99609609857a97f3c3fae408a8588abe367ee7beb621636",
    "childDeclaredMs": 5000,
    "spawnObjectTrack": 0,
    "spawnObjectStartMs": 0,
    "towerCountPublicationTrack": 1,
    "towerCountPublicationStartMs": 0,
    "movement": [
      {
        "trackId": 13,
        "clockDomain": "movement-track-local",
        "conditionalActivationRebase": true,
        "firstAdmissionReceivesActionDelta": true,
        "startMs": 300,
        "endMs": 4950,
        "velocityRaw": 15000,
        "conditions": [
          {
            "id": 3,
            "value": true
          },
          {
            "id": 4,
            "value": true
          },
          {
            "id": 6,
            "value": true
          },
          {
            "id": 7,
            "value": true
          }
        ],
        "hitTrack": 18,
        "targetCombineId": 500009,
        "orderedStopTracksBeforeHit": [
          {
            "eventTrack": 15,
            "targetTrack": 13
          },
          {
            "eventTrack": 16,
            "targetTrack": 0
          }
        ]
      },
      {
        "trackId": 14,
        "clockDomain": "movement-track-local",
        "conditionalActivationRebase": true,
        "firstAdmissionReceivesActionDelta": true,
        "startMs": 300,
        "endMs": 4950,
        "velocityRaw": 15000,
        "conditions": [
          {
            "id": 10,
            "value": true
          }
        ],
        "hitTrack": 22,
        "targetCombineId": 50001,
        "orderedStopTracksBeforeHit": [
          {
            "eventTrack": 19,
            "targetTrack": 13
          },
          {
            "eventTrack": 20,
            "targetTrack": 0
          }
        ]
      }
    ],
    "initialChildTrackOrder": [
      {
        "track": 0,
        "eventClass": "AGE::SpawnObjectDuration",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 1,
        "eventClass": "AGE::TowerAttackCount",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 3,
        "eventClass": "AGE::NewCheckNumberTick",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 4,
        "eventClass": "AGE::NewCheckNumberTick",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 6,
        "eventClass": "AGE::NewCheckNumberTick",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 7,
        "eventClass": "AGE::NewCheckNumberTick",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 10,
        "eventClass": "AGE::NewCheckNumberTick",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 13,
        "eventClass": "AGE::MoveBulletDuration",
        "conditions": [
          {
            "id": 3,
            "value": true
          },
          {
            "id": 4,
            "value": true
          },
          {
            "id": 6,
            "value": true
          },
          {
            "id": 7,
            "value": true
          }
        ],
        "startMs": 300
      },
      {
        "track": 14,
        "eventClass": "AGE::MoveBulletDuration",
        "conditions": [
          {
            "id": 10,
            "value": true
          }
        ],
        "startMs": 300
      }
    ]
  },
  "500059": {
    "skillId": 500059,
    "kind": "crystal",
    "rootKey": "07357b837575385d",
    "rootSha256": "54f4795f28c3e860e284487423fb2bf0b6d55c8a4fe342c6a180d738d18f6e35",
    "rootDeclaredMs": 300,
    "rawSkillAgeImmediateExecute": 0,
    "rootReleaseTrack": 0,
    "rootReleaseStartMs": 0,
    "rootCooldownTrack": 2,
    "rootCooldownStartMs": 0,
    "orderedRootTracks": [
      {
        "track": 0,
        "eventClass": "AGE::SpawnBulletTick",
        "typeHash": "0x6da996a2",
        "startMs": 0
      },
      {
        "track": 1,
        "eventClass": null,
        "typeHash": "0xc10a035c",
        "startMs": 0
      },
      {
        "track": 2,
        "eventClass": "AGE::SkillCDTriggerTick",
        "typeHash": "0xf16f957a",
        "startMs": 0
      }
    ],
    "spawnBulletImmediateFlag": false,
    "spawnBulletImmediateFlagSource": "omittedproperty22;constructorfalse retainedchild-action-startup dependency",
    "childKey": "74307d2e4635ac1d",
    "childSha256": "8b39562a0f2d3d27ce709528354e6ae52a40a237ba0710af81ed725b81fc70f3",
    "childDeclaredMs": 5000,
    "spawnObjectTrack": 0,
    "spawnObjectStartMs": 0,
    "towerCountPublicationTrack": null,
    "towerCountPublicationStartMs": null,
    "movement": [
      {
        "trackId": 1,
        "clockDomain": "movement-track-local",
        "conditionalActivationRebase": false,
        "firstAdmissionReceivesActionDelta": true,
        "startMs": 0,
        "endMs": 4950,
        "velocityRaw": 12000,
        "conditions": [],
        "hitTrack": 4,
        "targetCombineId": 500009,
        "orderedStopTracksBeforeHit": [
          {
            "eventTrack": 2,
            "targetTrack": 1
          },
          {
            "eventTrack": 3,
            "targetTrack": 0
          }
        ]
      }
    ],
    "initialChildTrackOrder": [
      {
        "track": 0,
        "eventClass": "AGE::SpawnObjectDuration",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 1,
        "eventClass": "AGE::MoveBulletDuration",
        "conditions": [],
        "startMs": 0
      },
      {
        "track": 3,
        "eventClass": "AGE::StopTrack",
        "conditions": [
          {
            "id": 1,
            "value": true
          }
        ],
        "startMs": 0
      },
      {
        "track": 4,
        "eventClass": "AGE::HitTriggerTick",
        "conditions": [
          {
            "id": 1,
            "value": true
          }
        ],
        "startMs": 0
      }
    ]
  }
} as const;
