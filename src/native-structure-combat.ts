// Generated bounded native payload reduction stage; no automatic structure protection state.
export const nativeStructureCombatSource = {
  "proofUrl": "/reference/native-entities/structure-combat.json",
  "proofSha256": "875fd2702b98b52c04447918977db75dbf4ccc6d2e4d99a3ec222a44e623773d",
  "reductionRva": "0x2fe6048",
  "scope": "Conditional payload+18c fold; camp, area, counter admission and surrounding damage stages remain caller obligations."
} as const;

/** Exact signed-int32 arithmetic from the source stage. This is not the whole hit pipeline. */
export function nativeStructurePayloadReductionStage(amountInt32: number, reductionInt32: number): number {
 for (const value of [amountInt32, reductionInt32]) {
  if (!Number.isInteger(value) || value < -2147483648 || value > 2147483647) throw new RangeError('Signed native32 inputs required');
 }
 if (reductionInt32 === 0 || reductionInt32 > 9999) return amountInt32;
 return Math.trunc(Math.imul((10000 - reductionInt32) | 0, amountInt32) / 10000) | 0;
}

import {nativeBasicSkillCooldownMs} from "./native-basic-attack-cooldown";
export const nativeStructureSourceCatalog = {
  "1690": {
    "difficulty": 1,
    "hp": 7500,
    "attack": 510,
    "defense": 200,
    "resistance": 200,
    "growthId": 180,
    "rawBaseCooldownMs": 900,
    "attackSpeedNoInfluenceByte": 0,
    "rawMaxAttackDistance": 8900
  },
  "1691": {
    "difficulty": 1,
    "hp": 8500,
    "attack": 510,
    "defense": 200,
    "resistance": 200,
    "growthId": 180,
    "rawBaseCooldownMs": 900,
    "attackSpeedNoInfluenceByte": 0,
    "rawMaxAttackDistance": 8900
  },
  "1696": {
    "difficulty": 1,
    "hp": 9000,
    "attack": 630,
    "defense": 200,
    "resistance": 200,
    "growthId": 18,
    "rawBaseCooldownMs": 900,
    "attackSpeedNoInfluenceByte": 0,
    "rawMaxAttackDistance": 8900
  },
  "1697": {
    "difficulty": 1,
    "hp": 9000,
    "attack": 630,
    "defense": 200,
    "resistance": 200,
    "growthId": 18,
    "rawBaseCooldownMs": 900,
    "attackSpeedNoInfluenceByte": 0,
    "rawMaxAttackDistance": 8900
  },
  "1698": {
    "difficulty": 1,
    "hp": 9000,
    "attack": 630,
    "defense": 200,
    "resistance": 200,
    "growthId": 18,
    "rawBaseCooldownMs": 900,
    "attackSpeedNoInfluenceByte": 0,
    "rawMaxAttackDistance": 8900
  },
  "92": {
    "difficulty": 1,
    "hp": 9000,
    "attack": 420,
    "defense": 200,
    "resistance": 200,
    "growthId": 18,
    "rawBaseCooldownMs": 1200,
    "attackSpeedNoInfluenceByte": 0,
    "rawMaxAttackDistance": 10100
  },
  "1693": {
    "difficulty": 1,
    "hp": 7500,
    "attack": 510,
    "defense": 200,
    "resistance": 200,
    "growthId": 180,
    "rawBaseCooldownMs": 900,
    "attackSpeedNoInfluenceByte": 0,
    "rawMaxAttackDistance": 8900
  },
  "1694": {
    "difficulty": 1,
    "hp": 8500,
    "attack": 510,
    "defense": 200,
    "resistance": 200,
    "growthId": 180,
    "rawBaseCooldownMs": 900,
    "attackSpeedNoInfluenceByte": 0,
    "rawMaxAttackDistance": 8900
  },
  "1699": {
    "difficulty": 1,
    "hp": 9000,
    "attack": 630,
    "defense": 200,
    "resistance": 200,
    "growthId": 18,
    "rawBaseCooldownMs": 900,
    "attackSpeedNoInfluenceByte": 0,
    "rawMaxAttackDistance": 8900
  },
  "16100": {
    "difficulty": 1,
    "hp": 9000,
    "attack": 630,
    "defense": 200,
    "resistance": 200,
    "growthId": 18,
    "rawBaseCooldownMs": 900,
    "attackSpeedNoInfluenceByte": 0,
    "rawMaxAttackDistance": 8900
  },
  "16101": {
    "difficulty": 1,
    "hp": 9000,
    "attack": 630,
    "defense": 200,
    "resistance": 200,
    "growthId": 18,
    "rawBaseCooldownMs": 900,
    "attackSpeedNoInfluenceByte": 0,
    "rawMaxAttackDistance": 8900
  },
  "95": {
    "difficulty": 1,
    "hp": 9000,
    "attack": 420,
    "defense": 200,
    "resistance": 200,
    "growthId": 18,
    "rawBaseCooldownMs": 1200,
    "attackSpeedNoInfluenceByte": 0,
    "rawMaxAttackDistance": 10100
  }
} as const;
export const nativeStructureDynamicRows = {
  "18": [
    {
      "dwVarPara1": 30000,
      "iHP": 10000,
      "iAD": 10000,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 60000,
      "iHP": 10000,
      "iAD": 10078,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 90000,
      "iHP": 10000,
      "iAD": 10156,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 120000,
      "iHP": 10000,
      "iAD": 10234,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 150000,
      "iHP": 10000,
      "iAD": 10312,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 180000,
      "iHP": 10000,
      "iAD": 10390,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 210000,
      "iHP": 10000,
      "iAD": 10468,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 240000,
      "iHP": 10000,
      "iAD": 10546,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 270000,
      "iHP": 10000,
      "iAD": 10624,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 300000,
      "iHP": 10000,
      "iAD": 10702,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 330000,
      "iHP": 10000,
      "iAD": 10780,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 360000,
      "iHP": 10000,
      "iAD": 10858,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 390000,
      "iHP": 10000,
      "iAD": 10936,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 420000,
      "iHP": 10000,
      "iAD": 11014,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 450000,
      "iHP": 10000,
      "iAD": 11092,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 480000,
      "iHP": 10000,
      "iAD": 11170,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 510000,
      "iHP": 10000,
      "iAD": 11248,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 540000,
      "iHP": 10000,
      "iAD": 11326,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 570000,
      "iHP": 10000,
      "iAD": 11404,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 600000,
      "iHP": 10000,
      "iAD": 11500,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    }
  ],
  "180": [
    {
      "dwVarPara1": 30000,
      "iHP": 10000,
      "iAD": 10000,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 60000,
      "iHP": 10000,
      "iAD": 10078,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 90000,
      "iHP": 10000,
      "iAD": 10156,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 120000,
      "iHP": 10000,
      "iAD": 10234,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 150000,
      "iHP": 10000,
      "iAD": 10312,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 180000,
      "iHP": 10000,
      "iAD": 10390,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 210000,
      "iHP": 10000,
      "iAD": 10468,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 240000,
      "iHP": 10000,
      "iAD": 10546,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 270000,
      "iHP": 10000,
      "iAD": 10550,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 300000,
      "iHP": 10000,
      "iAD": 10555,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 330000,
      "iHP": 10000,
      "iAD": 10560,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 360000,
      "iHP": 10000,
      "iAD": 10565,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 390000,
      "iHP": 10000,
      "iAD": 10570,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 420000,
      "iHP": 10000,
      "iAD": 10575,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 450000,
      "iHP": 10000,
      "iAD": 10580,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 480000,
      "iHP": 10000,
      "iAD": 10585,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 510000,
      "iHP": 10000,
      "iAD": 10590,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 540000,
      "iHP": 10000,
      "iAD": 10595,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 570000,
      "iHP": 10000,
      "iAD": 10600,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    },
    {
      "dwVarPara1": 600000,
      "iHP": 10000,
      "iAD": 10600,
      "iDef": 10000,
      "iRes": 10000,
      "iAtkSpdAdd": 0
    }
  ]
} as const;

export type NativeStructureSourceCfg = keyof typeof nativeStructureSourceCatalog;
/** Calculator1 dynamic source-base subset, before level terms and extra modifiers.
 * Requires unchanged source row, no base override/remap and ordinary enabled calculator.
 * No active-mode/component selection or whole-stat aggregation is inferred here. */
export function nativeStructureSourceBaseAtClock(cfg: NativeStructureSourceCfg, sourceClockMs: number) {
 if (!Number.isInteger(sourceClockMs) || sourceClockMs < 0 || sourceClockMs > 2147483647) throw new RangeError('Nonnegative signed32 simulation-millisecond clock required');
 const source = nativeStructureSourceCatalog[cfg];
 const rows = nativeStructureDynamicRows[source.growthId];
 let lo = 0, hi: number = rows.length;
 while (lo < hi) { const mid = (lo + hi) >>> 1; if (rows[mid]!.dwVarPara1 < sourceClockMs) lo = mid + 1; else hi = mid; }
 const row = rows[Math.max(0, Math.min(rows.length - 1, lo - 1))]!;
 const scale = (base: number, coefficient: number) => Number(BigInt.asIntN(32, BigInt(base) * BigInt(coefficient) / 10000n));
 return {hpBase: scale(source.hp, row.iHP), attackBase: scale(source.attack, row.iAD), defenseBase: scale(source.defense, row.iDef), resistanceBase: scale(source.resistance, row.iRes), selectedThresholdMs: row.dwVarPara1};
}
/** Caller supplies upstream-prepared CD, effective property18 and selected frame period.
 * Source cooldown input is catalogued separately; this is not observed attack cadence. */
export function nativeStructureCooldownStage(cfg: NativeStructureSourceCfg, preparedCooldownMs: number, effectiveAttackSpeedRaw: number, frameIntervalMs: number) {
 return nativeBasicSkillCooldownMs(preparedCooldownMs, effectiveAttackSpeedRaw, nativeStructureSourceCatalog[cfg].attackSpeedNoInfluenceByte, frameIntervalMs);
}
