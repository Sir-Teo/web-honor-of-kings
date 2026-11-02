"""Associate exact16930 stop/delay records with retained original class proofs."""
from pathlib import Path
import hashlib,json,struct
ROOT=Path(__file__).resolve().parents[2]
REF=Path('/Users/teodev/Developer/hok-reference')
sha=lambda b:hashlib.sha256(b).hexdigest()
names=['native-combat/hou-yi-16930-root','native-combat/arthur-silence-delayed-stop',
 'native-combat/arthur-charged-interruption','native-combat/angela-r-context-stop',
 'native-combat/angela-r-natural-stop','native-combat/arthur-16630',
 'native-combat/arthur-ultimate-cd-track-order','native-jungle-combat/ai-action-end',
 'native-combat/buff-context-startup']
paths=[ROOT/'public/reference'/(name+'.json') for name in names]
proofs=[json.loads(p.read_bytes()) for p in paths]
root=proofs[0]['root'];assert root['key']=='0f72e931bd67af13' and root['declaredDurationMs']==1200
tracks=[t for t in root['tracks'] if t['index'] in [2,3,10,11,12,18]]
for t in tracks:
 if t['index'] in [2,3]:
  e=t['events'][0];f={p['name']:p['value'] for p in e['properties']}
  assert e['startMs']==(0 if t['index']==2 else 350) and e['durationMs']==350
  assert f['delaySkillAbort'] and f['forbidSkillAbort'] and 'noDelayWhenLeave' not in f
assert root['tracks'][18]['eventFlags9']==1 and root['tracks'][11]['eventFlags9']==0
assert {p['name']:p['value'] for p in root['tracks'][10]['events'][0]['properties']}=={'trackId':18,'alsoStopNotStartedTrack':True}
raw=(REF/'volume-0/d98d347e2b0c0ac5.bin').read_bytes()
assert sha(raw)=='e55b7b39614455c4f30475a6f739241fadf25879e26bffbb316d1ac0777e8a33'
rows=[]
for i in range(3422):
 off=152+i*1088;row=raw[off:off+1088]
 if struct.unpack_from('<i',row)[0]==16930:
  assert row[0x60]==0
  rows.append(dict(skillId=16930,rowIndex=i,byteOffset=off,sha256=sha(row),bytesHex=row.hex(),kind60=0))
assert len(rows)==1
refund=next(r for r in proofs[5]['rows'] if r['id']==11018)
cfg=refund['row'];func=cfg['astSkillFuncInfo_bytes']['elements'][0]
params=[p['iParam'] for p in func['astSkillFuncParam_bytes']['elements']]
assert cfg['bAgeImmeExcute']==1 and cfg['iDuration']==0 and func['nSkillFuncType']==16 and params[:3]==[0,8,100000]
program=next(p for p in proofs[5]['programs'] if p['key']=='4dc9db937f124812')
assert program['declaredDurationMs']==30 and program['tracks'][0]['events'][0]['startMs']==0
doc=dict(schemaVersion=1,authority='Static exact16930 source association with retained original ordinary factory, delay-byte, queued-stop and11018 class execution. No new native execution or current-slot capture.',
 dependencies=[dict(url='/reference/'+n+'.json',sha256=sha(p.read_bytes())) for n,p in zip(names,paths)],
 table=dict(key='d98d347e2b0c0ac5',sha256=sha(raw),recordStart=152,recordSize=1088),skillRow=rows[0],
 root={k:v for k,v in root.items() if k!='tracks'},tracks=tracks,
 refund=dict(combineId=11018,rowIndex=refund['rowIndex'],sourceByteOffset=refund['sourceByteOffset'],rowSha256=refund['rowSha256'],immediate=True,durationOverrideMs=0,function=16,operation=0,slotMask=8,subtractMs=100000,program=program),
 contract=['Exact16930 kind60zero selects the retained ordinary factory. Game admits current ordinary slot3, frozen owner generation, unit root rate and no other AD writer.',
 'Both Forbid windows storeAD. Matching track2 leave at strict>350 clearsAD/drainsAC before track3 enters. A queued ordinary stop does not short-circuit later tracks in that current root pass.',
 'Track12 releases at strict>300. A delayed request in the first positive window can therefore stop the parent after its child is accepted. Child, receiver, auxiliary and Actor-removal lifetimes remain independent.',
 'Ordinary ActionStop(false,0) detaches the accepted context and queues cleanup. Immediate reaction bypassesAD; delayed reaction setsAC whileADtrue. Source track10 disables not-started stop-only18 at strict>300.',
 'Before track10, eligible reason0 cleanup enters stop-only18 and requests self11018. Its immediate30ms Action emits function16 on positive Tick0; zero startup waits. It subtracts100000 from current nonready slot3, preservingcache; exactzero does not setready, negative does. No mana refund or secondCDStart is synthesized.'],
 limits=['Static association reuses exact generic class proofs; this generator does not execute original16930 callbacks, full HitTrigger dispatch or live current-slot publication.',
 'Browser root prefix/postfix drains and deferred11018 delivery select a nonreentrant owned subset. Native global cross-family insertion/order, callback mutation, externalAD, input cache/replay, camera, full animation/controller cleanup and complete native parity remain open.'])
out=ROOT/'public/reference/native-combat/hou-yi-ultimate-interruption.json'
encoded=(json.dumps(doc,indent=2)+'\n').encode();changed=not out.exists() or out.read_bytes()!=encoded
if changed:out.write_bytes(encoded)
profile=ROOT/'src/native-hou-yi-ultimate-interruption-profile.ts'
source='export const NATIVE_HOU_YI_ULTIMATE_INTERRUPTION_SOURCE='+json.dumps(dict(url='/reference/native-combat/hou-yi-ultimate-interruption.json',sha256=sha(encoded)),separators=(',',':'))+' as const;\n'
profileChanged=not profile.exists() or profile.read_text()!=source
if profileChanged:profile.write_text(source)
print(json.dumps(dict(bytes=len(encoded),sha256=sha(encoded),written=int(changed)+int(profileChanged))))
