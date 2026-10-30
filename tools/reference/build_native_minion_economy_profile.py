"""Retain exact normal reward getter inputs; do not conflate with final payout."""
import hashlib,json,struct
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
REF=Path('/Users/teodev/Developer/hok-reference')
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
 stat=json.loads((ROOT/'public/reference/native-entities/minion-stat-profile.json').read_text())
 decoded=json.loads((REF/'recovered/entity-tdr-rows.json').read_text())['ResMonsterCfgInfo']['rows']
 units={}
 for key,u in stat['units'].items():
  raw=decoded[u['sourceRowIndex']]
  assert raw['iCfgID']==u['cfgId'] and raw['iDifficultyLevel']==u['difficulty']
  assert raw['bGoldCoinInBattleRange']==0 and raw['dwRewardDynamicPropertyCfg']==0
  units[key]={'sourceRowIndex':u['sourceRowIndex'],'goldBase':raw['wStartingGoldCoinInBattle'],'experienceBase':raw['iSoulExp'],'goldRandomRange':raw['bGoldCoinInBattleRange'],'dynamicPropertyId':raw['dwDynamicPropertyCfg'],'rewardDynamicPropertyCfgRaw':raw['dwRewardDynamicPropertyCfg']}
 assert len(units)==31
 captures=[]
 for name in ['minion-reward-static-copy','minion-reward-consumer-core','minion-reward-consumer-wrapper','minion-reward-dynamic-exp','minion-reward-dynamic-gold','minion-income-gold-variant','minion-reward-reduction-wrapper']:
  p=REF/'android-runtime/field-offsets'/f'{name}.bin';r=json.loads(p.with_suffix('.bin.json').read_text());assert len(p.read_bytes())==r['length'] and digest(p)==r['sha256'];captures.append({'name':name,'address':r['address'],'length':r['length'],'sha256':r['sha256']})
 rows=[{k:r[k] for k in ['sourceRowIndex','dwID','dwVarPara1','iSoulExp','wGoldCoinInBattleIncreaseRate','bVarType','bManualSet']}for r in stat['dynamicProperty']['selectedRows']]
 assert len(rows)==241 and all(r['bVarType']==1 and r['bManualSet']==0 for r in rows)
 out={'schemaVersion':1,'sourceVersion':stat['sourceVersion'],'scope':'Calculated ordinary IncomeRuleLogicUnit reward getters only; final recipient/payout policy remains unresolved.','source':stat['source'],'dynamicSource':{k:v for k,v in stat['dynamicProperty'].items() if k!='selectedRows'},'units':units,'dynamicRows':rows,'consumers':{'actorStaticCopies':{'rva':'0x2a1c1e4','rawGoldOffset':'0x42 u16','staticGoldOffset':'0x84 u32','rawExperienceOffset':'0xe4 i32','staticExperienceOffset':'0x80 i32','rawGoldRangeOffset':'0x103 u8','staticGoldRangeOffset':'0x88 u32'},'normalGetter':{'rva':'0x26b08f4','kind0':'static+0x80 experience, dynamic helper0x260c5a4','kind1':'static+0x84 gold, dynamic helper0x260c5ec','dynamicId':'static+0x98 (dwDynamicPropertyCfg), actor+0x5c forwarded as remap argument','gates':'Valid actor handle; actor+0x58 types0 and4 dispatch separate policies. Invalid handle or other kind returns0.'},'experience':{'rva':'0x260c5a4','coefficient':'dynamic row+0x28 iSoulExp','formula':'trunc(signedInt32(low32(base * coefficient)) / 10000); missing row returns base'},'gold':{'rva':'0x260c5ec','coefficient':'dynamic row+0x3c u16','formula':'trunc(signedInt32(low32(base * coefficient)) / 10000), then random range branch, clamp to nonnegative; selected31 range0 bypasses RNG'},'estimateVariant':{'getterRva':'0x26b011c','goldHelperRva':'0x260d754','difference':'Uses same coefficient then adds6 iff raw range>0 instead of sampling; selected31 range0 gives same gold amount.'},'reductionWrapper':{'rva':'0x26afc00','calculation':'Normal getter amount multiplied by (10000 - modifierSum) / 10000; modifier getter0x26b0a24 sums bufftype0x79 property capped10000. Buff meaning and selected actor presence remain unresolved.'}},'timeSelection':'Uses established minion-growth-policy strict-preceding millisecond row selection, including first-row clamp; incoming actor remap may alter configID. Selected runtime remap state unobserved.','captures':captures,'limits':['Do not treat goldBase or experienceBase as a final kill award.','Killer identity, nearby recipient eligibility/radius, kill bonus, split ratios, final rounding, and mode-selected distribution policies are not yet proved.','Actor-type0 custom policy and type4 alternate path are outside this ordinary getter profile.','Runtime asset auto-patch6→7 occurred before legal gate; table74/86 full equality with retained6 and source-matched code receipts are separately retained. No battle payout was observed.']}
 dest=ROOT/'public/reference/native-entities/minion-economy-profile.json';dest.write_text(json.dumps(out,indent=2)+'\n')
 compact={k:{a:u[a]for a in ['goldBase','experienceBase','dynamicPropertyId']}for k,u in units.items()}
 (ROOT/'src/native-minion-economy-profile.ts').write_text('// Generated ordinary reward getter inputs. Final kill/nearby payout policy is unresolved.\nexport const NATIVE_MINION_REWARD_GETTER_INPUTS = '+json.dumps(compact,indent=2)+' as const;\n')
 print(f'{len(units)} exact source reward inputs; {len(rows)} coefficient rows; {len(captures)} verified code receipts')
if __name__=='__main__':main()
