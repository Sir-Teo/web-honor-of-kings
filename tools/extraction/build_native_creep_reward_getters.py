"""Shared configured lane/jungle ordinary reward getters; final awards remain separate."""
import json,struct
from build_native_hou_yi_s2_slow import ROOT,sha,data
from native_creep_reward_getter_fixtures import fixture

def main():
 paths=['native-jungle-config/browser-fixed-camps.json','native-jungle-config/alternate/configured-actors.json','native-jungle-config/configured-actors.json','native-entities/minion-economy-profile.json','native-entities/minion-growth-policy.json','native-entities/income-allocation-reference.json','native-entities/minion-economy-level-policy.json']
 deps=[dict(url='/reference/'+n,sha256=sha((ROOT/'public/reference'/n).read_bytes()))for n in paths];camp,alt,primary,lane,growth,alloc,level=[json.loads((ROOT/'public/reference'/n).read_bytes())for n in paths]
 keys=sorted({m['configuredKey']for g in camp['groups']if g['classification']=='ordinary-camp'for m in g['members']});assert len(keys)==16
 inputs={};rawRows=[]
 for key in keys:
  r=alt['profiles'][key];b=(ROOT/('public'+r['sourceRowUrl'])).read_bytes();assert sha(b)==r['sourceRowSha256'];assert b[0x103]==0
  item=dict(family='ordinary-jungle',sourceRowIndex=r['sourceRowIndex'],goldBase=struct.unpack_from('<H',b,0x42)[0],experienceBase=struct.unpack_from('<i',b,0xe4)[0],goldRandomRange=b[0x103],dynamicPropertyId=struct.unpack_from('<I',b,0xf4)[0],rewardDynamicPropertyCfgRaw=struct.unpack_from('<I',b,0x104)[0]);assert item['dynamicPropertyId']==17;inputs[key]=item;rawRows.append(dict(key=key,url=r['sourceRowUrl'],sha256=sha(b),sourceOffset=r['sourceRowOffset']))
 for key,r in lane['units'].items():assert key not in inputs;inputs[key]=dict(family='lane',**r)
 assert len(inputs)==47
 rows={'17':[{k:r[k]for k in ['sourceRowIndex','dwVarPara1','iSoulExp','wGoldCoinInBattleIncreaseRate']}for r in primary['dynamicTable']['rows']['17']]}
 for id in [516,576]:rows[str(id)]=[{k:r[k]for k in ['sourceRowIndex','dwVarPara1','iSoulExp','wGoldCoinInBattleIncreaseRate']}for r in lane['dynamicRows']if r['dwID']==id]
 fixtures=[]
 for key,v in inputs.items():
  rs=rows[str(v['dynamicPropertyId'])]
  for clock in [0,90000,90001,rs[-1]['dwVarPara1']+1]:
   row=rs[0]
   for candidate in rs:
    if candidate['dwVarPara1']<clock:row=candidate
   for kind in [0,1]:
    f=fixture(v['goldBase'],v['experienceBase'],row['iSoulExp'],row['wGoldCoinInBattleIncreaseRate'],kind);f.update(key=key,preparedManagerMilliseconds=clock,selectedDynamicRow=row['sourceRowIndex']);fixtures.append(f)
 edge=[fixture(67,145,10400,10650,kind,missing=True)for kind in [0,1]]+[fixture(2147483647,2147483647,10400,10650,kind)for kind in[0,1]]+[fixture(67,145,10400,10650,2)]
 ranges=[(0x2a1c1e4,0x60),(0x26b08f4,0x130),(0x260c5a4,0x48),(0x260c5ec,0x88),(0x26afc00,0x130),(0x26b0a24,0x110)]
 proof=dict(schemaVersion=1,authority='Exact47 configured lane/ordinary-jungle ordinary reward getter inputs and original ARM64 amount consumer; no final payout/killcredit/sharing admission.',dependencies=deps,inputs=inputs,dynamicRows=rows,jungleRawRows=rawRows,code=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for a,n in ranges],fixtures=fixtures,edgeFixtures=edge,consumer=dict(builder='Raw42u16/E4i32/103u8/F4i32→ActorStatic84/80/88/98 respectively. RewardDynamicCfg104→static9C separately.',getter='26b08f4 validrawActorType1 followsordinarypath. Kind0 XP→260c5a4;kind1gold→260c5ec. Types0/4 separate, invalidhandle/otherkindzero.',dynamic='IDfromstatic98, notstatic9C; ordinarylookupkind1, actor5C passedasremaparg. Prepared no-remap/current-manager-ms supplies strict-preceding row, first-row clamp from retained growth proof.',math='MULW low32 then signedtruncdivision10000. Goldrange0 bypassesRNG andclampsnegative tozero; XPdoesnotclamp. Missinglookuprow preservesbase.',outer='26afc00 reduction wrapper and actual selected allocation/recipient/output modifiers remain independent.'),admission=dict(exactConfiguredInputs=True,sharedOrdinaryAmountGetter=True,actualCurrentNoRemapOrOverride=False,actualFinalKillGoldOrXp=False,killCreditAndSharing=False,gameChanges=False),limits=['Helper returns getter amounts only with explicit source-stage admissions; payoutCommitted is false.','Chosen difficulty1 is retained as exact key, never an implicit native0→1 remap.','All16jungle rows use dynamic17 and goldrange0;12carryrawRewardDynamicCfg4, which ordinary getter does not read. Its other consumer roles are not inferred.','Group4 allocation is available as explicit browserpolicy, but actual expAllocID selection, target classification, last-hit identity/range/equipment recipients and final setter remain separate.','Source typed reward arithmetic differs from64-bit stat-growth multiplier; no reuse of that helper.','No native target reads/calls/UI or Game/sourcecamp edits.'])
 out=ROOT/'public/reference/native-entities/creep-reward-getters.json';content=(json.dumps(proof,indent=2)+'\n').encode()
 if out.exists():assert out.read_bytes()==content,'Existing getter proof differs; use an addendum'
 else:out.write_bytes(content)
 digest=sha(out.read_bytes())
 module='// Generated ordinary reward-getter source inputs; these are not final payouts.\nexport const NATIVE_CREEP_REWARD_SOURCE = '+json.dumps(dict(url='/reference/native-entities/creep-reward-getters.json',sha256=digest),indent=2)+' as const;\nexport const NATIVE_CREEP_REWARD_INPUTS = '+json.dumps(inputs,indent=2)+' as const;\nexport const NATIVE_CREEP_REWARD_ROWS = '+json.dumps(rows,indent=2)+' as const;\n';(ROOT/'src/native-creep-reward-profile.ts').write_text(module)
 print(json.dumps(dict(sha256=digest,inputs=len(inputs),originalFixtures=len(fixtures)+len(edge),rows=sum(len(v)for v in rows.values()))))
if __name__=='__main__':main()
