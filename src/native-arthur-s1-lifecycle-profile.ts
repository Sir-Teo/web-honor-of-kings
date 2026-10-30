// Generated ordinary Arthur S1 lifecycle source profile; no dash/hit admission.
export const NATIVE_ARTHUR_S1_LIFECYCLE_SOURCE = {
  "url": "/reference/native-combat/arthur-s1-lifecycle.json",
  "sha256": "ec13b12be91402568b47bb11eb951c5bfefab235dd5813b412b2ea500da9914a"
} as const;
export const NATIVE_ARTHUR_S1_SELF_CONTEXTS = {
  "166150": {
    "combineId": 166150,
    "rowDurationMs": 3000,
    "immediateExecute": true,
    "immediateStop": true,
    "overlayRule": 3,
    "maxOverlay": 1,
    "programKey": "65916c47d73e2b04",
    "sourceSha256": "c1f8ca338a1c3fcade1501f795c9a6eb45642d9602a3e10df13dcf6ab8cf8adb",
    "declaredActionMs": 2000,
    "functions": [
      {
        "type": 6,
        "frequencyRaw": 0,
        "parameters": [
          1,
          3000,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          11001,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0
        ]
      }
    ]
  },
  "166151": {
    "combineId": 166151,
    "rowDurationMs": 3000,
    "immediateExecute": true,
    "immediateStop": true,
    "overlayRule": 3,
    "maxOverlay": 1,
    "programKey": "14711191c63a11fc",
    "sourceSha256": "31a96938335875b91f01842696fbfe895d8f37459ed1d2559933d6f1c9ad221b",
    "declaredActionMs": 3000,
    "functions": []
  },
  "166152": {
    "combineId": 166152,
    "rowDurationMs": 0,
    "immediateExecute": true,
    "immediateStop": true,
    "overlayRule": 3,
    "maxOverlay": 1,
    "programKey": "17bee548a5562674",
    "sourceSha256": "84ccd8a06deb7753040f8bed3ace634c623329a2b4db5cb8498782550bd1b315",
    "declaredActionMs": 100,
    "functions": [
      {
        "type": 70,
        "frequencyRaw": 0,
        "parameters": [
          166151,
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
        ]
      }
    ]
  },
  "166180": {
    "combineId": 166180,
    "rowDurationMs": 0,
    "immediateExecute": true,
    "immediateStop": true,
    "overlayRule": 3,
    "maxOverlay": 1,
    "programKey": "e88d528d1af39707",
    "sourceSha256": "f48b5009cccd36fb128ab6f81a01021a5edd659df79c5686d0579dcf05c2e4a9",
    "declaredActionMs": 200,
    "functions": [
      {
        "type": 70,
        "frequencyRaw": 0,
        "parameters": [
          166150,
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
        ]
      }
    ]
  }
} as const;
