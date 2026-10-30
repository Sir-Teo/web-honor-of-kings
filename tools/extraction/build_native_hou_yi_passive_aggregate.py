"""Original complete FilterTargetType ordinary prepared169910 profile."""
import json,struct
from elftools.elf.elffile import ELFFile
from build_native_hou_yi_passive_gate import fixture,ROOT,REF,sha,data

def main():
 fs=[fixture(n,s,aggregate=True)for s in [True,False]for n in range(5)]
 for f in fs:f.pop('selfStageResult')
 assert [f['selectedStagesResult']for f in fs]==[False,False,False,True,True]+[False]*5
 deps=[]
 for name in ['hou-yi-passive.json','hou-yi-passive-gate.json','angela-s1-velocity-gate.json']:
  p=ROOT/'public/reference/native-combat'/name;deps.append({'url':'/reference/native-combat/'+name,'sha256':sha(p.read_bytes())})
 with (REF/'recovered/gamecore-live-executable/libGameCore-live-code.so').open('rb')as f:
  slots=[{'slotRva':hex(r['r_offset']),'sourceRelativeCalleeRva':hex(r['r_addend'])}for s in ELFFile(f).iter_sections()if s['sh_type']=='SHT_RELA'for r in s.iter_relocations()if 0x4ac6e00<=r['r_offset']<0x4ac6f60]
 proof={'schemaVersion':1,'scope':'Complete original FilterTargetType aggregate under explicit original169910 literal/default template, valid prepared ordinaryhero self/candidate andemptyfallbackhandle; no live admission','codeVersion':'12.1.1.6','dependencies':deps,'fixtures':fs,'sourceHelperSlots':slots,'code':[{'rva':hex(a),'length':n,'sha256':sha(data(a,n)),'bytesHex':data(a,n).hex()}for a,n in [(0x2c55000,0x4000),(0x3da1fdc,0x120)]],'preparedContract':{'actorTypeRaw':0,'templateReferenceOverrides':False,'template':'Sourceconstructor flags111/112=true;othersselectedfiltersfalse except bOnlySelf113/bFilterBufferLayers120 true. LiteralbuffC0=169920/operatorC4=5/thresholdC8=3. Defaultdc=-1/ec=-1/f4=3;sourcequad(e0=0) retained in dependency.','handles':'Valid self/candidate andBuff200/contextgenerations;emptyglobalfallbackhandledirectinput;sourcehelperrelocationpointersinstalledexplicitly','stubs':['debug output no-op'],'allFilterHelpers':'Original executable bytes; no permissive pass/no-op predicate stubs','ordinaryResult':'same actor pointer+generation andfirst matching169920contextlayers>=3','wholeAggregate':True,'targetCalls':0},'limits':['Thisisaguarded source execution fixture, notan observed current filterstate orbranch.','Aggregateentryreceivespre-resolvedself/candidatereferences;outertarget0 resolution remains separate.','Actualbuffinstallation timing/acceptedhitandselfcombinesequence remain independent.','No selectedmode/actoroverridesorinvalidinputbehavioradmitted.']}
 out=ROOT/'public/reference/native-combat/hou-yi-passive-aggregate.json';out.write_text(json.dumps(proof,indent=2)+'\n');h=sha(out.read_bytes())
 (ROOT/'src/native-hou-yi-passive-gate.ts').write_text(f'''/** Prepared original169910 ordinary-hero filter only; caller owns target resolution and buff state. */
export const NATIVE_HOU_YI_PASSIVE_GATE_PROOF = {{url:'/reference/native-combat/hou-yi-passive-aggregate.json',sha256:'{h}'}} as const;
export function nativeHouYiPassiveGatePrepared(input: {{sameActorAndGeneration:boolean; matchingBuffLayers:number; sourceLiteralDefaults:true; ordinaryHeroType0:true; noReferenceOverrides:true}}): boolean {{
 if(input.sourceLiteralDefaults!==true || input.ordinaryHeroType0!==true || input.noReferenceOverrides!==true) throw new RangeError('source ordinary filter contract required');
 if(typeof input.sameActorAndGeneration!=='boolean' || !Number.isInteger(input.matchingBuffLayers) || input.matchingBuffLayers<0 || input.matchingBuffLayers>2147483647) throw new RangeError('invalid prepared buff state');
 return input.sameActorAndGeneration && input.matchingBuffLayers>=3;
}}
''');print(out,h)
if __name__=='__main__':main()
