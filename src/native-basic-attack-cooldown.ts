// Generated proof metadata; arithmetic mirrors the bounded native stage.
export const nativeBasicAttackCooldownSource = {
  "proofUrl": "/reference/native-combat/basic-attack-cooldown.json",
  "proofSha256": "ac50fe8fb8bdc5b193d344348d4e732de0dcc037cd0b90cdb8fae1871d828fa9",
  "clockProofSha256": "b6981bbdf0402b633f2cc709026698e4446683a3dae56c46d3650b2f2ef1af65",
  "codeVersion": "12.1.1.6",
  "scope": "Calculated slot-zero attack-speed/frame-quantization stage; whole cadence and active frame period remain qualified."
} as const;
export const nativeBasicAttackCooldownFixtures = {
  "14200": {
    "skillId": 14200,
    "nativeHeroId": 142,
    "baseCooldownMs": 1000,
    "bAtkSpeedNoInfluenceCD": 0,
    "rawHeroBaseAttackSpeed": 500,
    "rawHeroAttackSpeedGrowth": 1500000,
    "rawSkillConfigKindByte60": 0,
    "skillSource": {
      "tableKey": "d98d347e2b0c0ac5",
      "sha256": "e55b7b39614455c4f30475a6f739241fadf25879e26bffbb316d1ac0777e8a33",
      "row": 333,
      "byteOffset": 362456,
      "stride": 1088
    },
    "heroSource": {
      "tableKey": "02cdbf7c50706834",
      "sha256": "2120e789fbed0e185bf7a00a85dd01ca2d5b43459406e90aed4e0bb2ffffe627",
      "row": 36,
      "byteOffset": 34712,
      "stride": 960
    },
    "qualification": "RawselectedTDRinputsandnativecalculated-CDconsumerjoined; notanobservedwholeattackinterval. Effectivetotalproperty18andallupstreammodifiersmustbesuppliedbycaller."
  },
  "16600": {
    "skillId": 16600,
    "nativeHeroId": 166,
    "baseCooldownMs": 1000,
    "bAtkSpeedNoInfluenceCD": 0,
    "rawHeroBaseAttackSpeed": 0,
    "rawHeroAttackSpeedGrowth": 1000000,
    "rawSkillConfigKindByte60": 0,
    "skillSource": {
      "tableKey": "d98d347e2b0c0ac5",
      "sha256": "e55b7b39614455c4f30475a6f739241fadf25879e26bffbb316d1ac0777e8a33",
      "row": 472,
      "byteOffset": 513688,
      "stride": 1088
    },
    "heroSource": {
      "tableKey": "02cdbf7c50706834",
      "sha256": "2120e789fbed0e185bf7a00a85dd01ca2d5b43459406e90aed4e0bb2ffffe627",
      "row": 51,
      "byteOffset": 49112,
      "stride": 960
    },
    "qualification": "RawselectedTDRinputsandnativecalculated-CDconsumerjoined; notanobservedwholeattackinterval. Effectivetotalproperty18andallupstreammodifiersmustbesuppliedbycaller."
  },
  "16900": {
    "skillId": 16900,
    "nativeHeroId": 169,
    "baseCooldownMs": 950,
    "bAtkSpeedNoInfluenceCD": 0,
    "rawHeroBaseAttackSpeed": 1000,
    "rawHeroAttackSpeedGrowth": 2000000,
    "rawSkillConfigKindByte60": 0,
    "skillSource": {
      "tableKey": "d98d347e2b0c0ac5",
      "sha256": "e55b7b39614455c4f30475a6f739241fadf25879e26bffbb316d1ac0777e8a33",
      "row": 494,
      "byteOffset": 537624,
      "stride": 1088
    },
    "heroSource": {
      "tableKey": "02cdbf7c50706834",
      "sha256": "2120e789fbed0e185bf7a00a85dd01ca2d5b43459406e90aed4e0bb2ffffe627",
      "row": 54,
      "byteOffset": 51992,
      "stride": 960
    },
    "qualification": "RawselectedTDRinputsandnativecalculated-CDconsumerjoined; notanobservedwholeattackinterval. Effectivetotalproperty18andallupstreammodifiersmustbesuppliedbycaller."
  }
} as const;

function int32(value: number, name: string): void {
  if (!Number.isInteger(value) || value < -2147483648 || value > 2147483647) throw new RangeError(`${name} must be a signed native32 integer`);
}
/** Input base CD is already prepared by upstream native CD modifiers.
 * This is one eligibility timer, not an animation/cancellation cadence model.
 * The caller must choose the simulation frame interval explicitly. */
export function nativeBasicSkillCooldownMs(baseCooldownMs: number, totalAttackSpeedRaw: number, bAtkSpeedNoInfluenceCD: number, frameIntervalMs: number): number {
  int32(baseCooldownMs, 'baseCooldownMs');
  int32(totalAttackSpeedRaw, 'totalAttackSpeedRaw');
  int32(frameIntervalMs, 'frameIntervalMs');
  if (baseCooldownMs < 0 || frameIntervalMs <= 0) throw new RangeError('Ordinary nonnegative base CD and positive frame interval required');
  if (!Number.isInteger(bAtkSpeedNoInfluenceCD) || bAtkSpeedNoInfluenceCD < 0 || bAtkSpeedNoInfluenceCD > 255) throw new RangeError('Native influence byte0..255 required');
  if (bAtkSpeedNoInfluenceCD === 1) return baseCooldownMs;
  const speed = bAtkSpeedNoInfluenceCD === 0 ? totalAttackSpeedRaw : Math.trunc(Math.imul(totalAttackSpeedRaw, bAtkSpeedNoInfluenceCD) / 100) | 0;
  const denominator = (10000 + speed) | 0;
  if (denominator <= 0) throw new RangeError('Unresolved nonpositive attack-speed factor');
  const calculated = Math.max(0, Math.trunc(Math.imul(baseCooldownMs, 10000) / denominator) | 0);
  if (frameIntervalMs === 66) return calculated;
  return (Math.imul(Math.ceil(calculated / 66), 66) + frameIntervalMs) | 0;
}
