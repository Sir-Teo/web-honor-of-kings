// Generated retained-source notification policy; dynamic variants and queue timing remain qualified.
export const nativeNotificationPolicy = {
  "proofUrl": "/reference/native-kill-notify/policy.json",
  "proofSha256": "8db734ab4dc37414b0f2c04f1540687c761cddd1012b45609c47bbda3d143e2a",
  "referenceResolution": {
    "width": 1136,
    "height": 640
  },
  "bannerSize": {
    "x": 410.0,
    "y": 92.0
  },
  "systemPresetAnchoredPosition": {
    "x": 0.0,
    "y": -113.70001220703125
  },
  "notifications": [
    {
      "kind": "firstBlood",
      "nativeId": 1,
      "text": "FIRST BLOOD!",
      "animationName": "Common_2Head",
      "sourceClipDurationSeconds": 3.0
    },
    {
      "kind": "ordinaryKill",
      "nativeId": 2,
      "text": "Defeated",
      "animationName": "Common_2Head",
      "sourceClipDurationSeconds": 3.0
    },
    {
      "kind": "towerDestroyed",
      "nativeId": 21,
      "text": "Destroyed",
      "animationName": "Common_2Head",
      "sourceClipDurationSeconds": 3.0
    },
    {
      "kind": "welcome",
      "nativeId": 3103,
      "text": "Welcome to Honor of Kings!",
      "animationName": "Common_Tips",
      "sourceClipDurationSeconds": 2.0
    },
    {
      "kind": "minionsCountdown3",
      "nativeId": 3104,
      "text": "Summoning minions in 3s.",
      "animationName": "Common_Tips",
      "sourceClipDurationSeconds": 2.0
    },
    {
      "kind": "minionsCountdown5",
      "nativeId": 3105,
      "text": "Summoning minions in 5s.",
      "animationName": "Common_Tips",
      "sourceClipDurationSeconds": 2.0
    },
    {
      "kind": "minionsSpawned",
      "nativeId": 3106,
      "text": "Minions have spawned!",
      "animationName": "Common_Tips",
      "sourceClipDurationSeconds": 2.0
    }
  ],
  "limits": [
    "Source notification kinds remain separate. Native ordinary kill2 and tower21 share Common_2Head animation, but texts and actor/object heads differ; startup messages use Common_Tips.",
    "Killer/victim identity, camp colors, tower-specific portrait/icon, alternate LOD/exclusive presentation and background selection are runtime data and not inferred from serialized art names.",
    "CanvasGroup and clip property tracks must be composed with image art; canonical PNGs exclude inherited alpha and custom material shaders.",
    "Initial wrong literal-slot capture at0x715da66278 was discarded. Corrected capture0x715dacb270 and compactString length+8/UTF16+12 are asserted.",
    "Timing helpers expose source clip duration only; no generic toast lifetime is imposed."
  ]
} as const;
export function nativeNotificationById(id: number) {
  return nativeNotificationPolicy.notifications.find(n => n.nativeId === id);
}
/** Source system preset with fullScreenBG=0 fit; no user layout override or animation applied. */
export function nativeNotificationBannerRect(viewport: {width:number;height:number}) {
  const scale=Math.min(viewport.width/1136,viewport.height/640);
  return {x:viewport.width/2-205*scale,y:(113.70001220703125-46)*scale,width:410*scale,height:92*scale,scale};
}
