"""New addendum resolves retained born graph's passive table identity gap only."""
import json
from build_native_hou_yi_s2_slow import ROOT,sha
paths=['native-entities/jungle-born-programs.json','native-jungle-config/passive-table126-source-join.json','native-entities/jungle-born-action-startup.json']
bs=[(ROOT/'public/reference'/p).read_bytes()for p in paths];graph,table,start=[json.loads(b)for b in bs]
assert sha(bs[1])=='40413ff9a4fdef253aab25357b11da00dcdb53cca260b82c15c5d44927713cb3'
r=table['passive50028'];assert sha(bytes.fromhex(start['row50028']['bytesHex']))==r['rowSha256']==start['row50028']['sha256']
assert r['eventParams']==[0,1,0,0,0,0,0] and r['ageImmediateRaw']==1 and r['passiveExposingRaw']==r['notResetConditionRaw']==r['sharingGroupId']==0
assert r['actionPath']==graph['passive50028']['strIdActionName']['text']
ids=[p['identity']for p in graph['profiles']if p['hasConfiguredPassive50028']];assert len(ids)==14
p=dict(schemaVersion=1,authority='Named native table126/full resident source equality/registered offsets joined to configured born graph; identity only, not runtime installation.',dependencies=[dict(url='/reference/'+path,sha256=sha(b))for path,b in zip(paths,bs)],passive50028=r,configuredMonsterProfilesWith50028=ids,sourcePassiveIdentityAdmitted=True,currentMonsterInstallationAdmitted=False,resolves=['Earlier jungle-born-programs passive-table candidate named-loader identity qualification only. Original immutable graph and its other limits remain intact.'],limits=['Actual selected monster PassiveHolder/event/context installation, remaps/mode/current difficulty and actual controller update remain required.','Whole table identity does not establish current50028 Action, rate, initial tick, self-buff delivery or combat availability.','Other born passives50020/900042 and profiles without50028 require separate source branches.'])
out=ROOT/'public/reference/native-entities/jungle-born-source-admission.json';out.write_text(json.dumps(p,indent=2)+'\n');digest=sha(out.read_bytes())
(ROOT/'src/native-jungle-born-source-profile.ts').write_text('export const NATIVE_JUNGLE_BORN_SOURCE_ADMISSION='+json.dumps(dict(url='/reference/native-entities/jungle-born-source-admission.json',sha256=digest,sourcePassiveIdentityAdmitted=True,currentMonsterInstallationAdmitted=False))+' as const;\nexport const NATIVE_JUNGLE_BORN_PASSIVE50028='+json.dumps(r)+' as const;\nexport const NATIVE_JUNGLE_CONFIGURED_PROFILES_WITH_50028='+json.dumps(ids)+' as const;\n');print(digest)
