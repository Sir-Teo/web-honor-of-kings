"""Prepared16603 ordinary rate/Spell1, immutable generic evidence left unchanged."""
import json,hashlib,struct,sys
from pathlib import Path
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');R=REF/'recovered';sys.path.insert(0,str(R));from angela_death_static import read
sha=lambda b:hashlib.sha256(b).hexdigest()
folder=ROOT/'public/reference/native-combat';base=json.loads((folder/'arthur-s1-combat.json').read_text());generic=json.loads((folder/'basic-attack-action-speed.json').read_text());tables=json.loads((R/'tdr-decoded-candidates.json').read_text())['ResSkillCfgInfo'];row=tables['rows'][475];assert row['iCfgID']==16603 and row['bNoInfluenceAnim']==0
raw=(REF/'volume-0'/('d98d347e2b0c0ac5.bin')).read_bytes();assert sha(raw)==tables['sourceSha256'];rowraw=raw[152+475*1088:152+476*1088];assert struct.unpack_from('<i',rowraw)[0]==16603 and rowraw[0x158]==0
p=next(p for p in base['programs']if p['key']=='028a0b0570c683ff');assert p['declaredDurationMs']==1200;assert sha((REF/'volume-0/028a0b0570c683ff.bin').read_bytes())==p['sourceSha256']
t=next(t for t in p['tracks']if t['eventClass']=='AGE::PlayAnimDuration');assert t['index']==8 and not t['conditions'] and t['kind']==0 and t['enabled'];event=t['events'][0];props={x['name']:x['value']for x in event['properties']};assert props=={'targetId':0,'clipName':'Spell1'} and event['durationMs']==1200
manifest=json.loads((R/'hero-animations/manifest.json').read_text());clip=next(c for c in manifest['heroes']['arthur']['clips']if c['name']=='Spell1');assert sha((REF/'volume-0'/f"{clip['source']['file_key']}.bin").read_bytes())==clip['source']['sha256'];clipraw=json.loads((R/'hero-animations'/clip['raw_file']).read_text());assert not clipraw['m_Legacy']
# Original producer tail: actual source475 row, prepared original P18 getter/aux returns.
def tail(p18,n27,aux):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a in [0x2d2b000,0x4ac4000,0x4bb1000,0x4ad0000,0x600000,0x610000,0x620000,0x630000]:u.mem_map(a,4096)
 u.mem_write(0x2d2b914,read(0x2d2b914,0x90));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 for a in [0x620000,0x620010,0x620020]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 Q(0x4ac4b48,0x620000);Q(0x4bb1038,0x620010);Q(0x4ad0500,0x620020)
 Q(0x600000,0x600100);Q(0x600100+0x188,0x600400);Q(0x600100+0x170,0x600700);W(0x600700+0x44,1);Q(0x600700+0x28,0x600800);Q(0x600800,0x600900);Q(0x600a00+0x88,0x610000);Q(0x600a00+0x28,0x600b00);u.mem_write(0x610000,rowraw)
 out=[]
 def hook(c,a,n,_):
  if a==0x620000:c.reg_write(UC_ARM64_REG_W0,p18&0xffffffff)
  if a==0x620010:c.reg_write(UC_ARM64_REG_W0,aux&0xffffffff)
  if a==0x620020:out.append(struct.unpack('<2q',u.mem_read(c.reg_read(UC_ARM64_REG_X1),16)))
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,v in [(UC_ARM64_REG_X19,0x600a00),(UC_ARM64_REG_X20,0x600000),(UC_ARM64_REG_W21,n27&0xffffffff),(UC_ARM64_REG_X26,0x4ac4000),(UC_ARM64_REG_SP,0x630f00)]:u.reg_write(reg,v)
 u.emu_start(0x2d2b914,0x2d2b9a4,count=1000);assert len(out)==1
 return dict(effectiveProperty18=p18,preparedNormalized27=n27,auxiliary150Return=aux,numerator=out[0][0],denominator=out[0][1])
fixtures=[tail(*x)for x in [(1400,0,0),(0,0,0),(1400,500,100),(-9900,0,0),(2147483647,1,0)]]
code=[dict(name=n,rva=hex(a),length=l,bytesHex=read(a,l).hex(),sha256=sha(read(a,l)))for n,a,l in [('ordinary dispatch',0x2d2c7a8,0x28),('row-backed original rate tail',0x2d2b914,0x90)]]
proof=dict(schemaVersion=1,scope='Prepared Arthur16603 ordinary-config c8zero root rate and nonlegacy Spell1; no live installed-path admission',dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((folder/(n+'.json')).read_bytes()))for n in ['arthur-s1-combat','basic-attack-action-speed','basic-attack-cycle','angela-s1-animation']],skillRow=dict(index=475,recordSize=1088,sourceKey=tables['sourceKey'],sourceSha256=tables['sourceSha256'],rowSha256=sha(rowraw),bytesHex=rowraw.hex(),skillId=16603,noInfluenceAnimationByte=0),program=dict(key=p['key'],sha256=p['sourceSha256'],rootDurationMs=1200,animationTrack=t),clip=dict(**clip,rawJsonSha256=sha((R/'hero-animations'/clip['raw_file']).read_bytes()),decodedJsonSha256=sha((R/'hero-animations'/clip['file']).read_bytes()),legacy=False,startSeconds=clipraw['m_MuscleClip']['m_StartTime'],stopSeconds=clipraw['m_MuscleClip']['m_StopTime']),code=code,fixtures=fixtures,contract=dict(route='Under admitted ordinary-config virtuala8, common start2d2a324 routes473c840→2d2c7c4→2d2c7a8; c8zero selects2d2b6fc. That producer has no16600 whitelist; exact16603 row158zero participates. Actual config class/c8/current slot override remain prepared inputs.',arithmetic=generic['contract']['ordinary'],animation='Unconditional ordinary track8 target0 Spell1 start0 duration1200. Omitted fields inherit authenticated PlayAnim constructor defaults: playSpeed1,applyActionSpeed true,loopfalse,speedRatio1; actual managed installed consumer remains prepared. Nonlegacy speedType0 does not apply clip/event length normalization.',consistency='For prepared P18=1400,P27=0,aux150=0 and no slot duration override, ratio11400/10000 with delta66 truncates to75ms. This agrees with reported active A4 local75ms only as arithmetic consistency; it does not prove selected inputs.'),limits=['Full ordinary producer getter/aux callbacks are prepared, not native observed values. Tail fixtures stub only those returns and setter recording. Generic immutable source proof supplies independent normalized27, setter comparison, Action clock and complete managed calculator fixtures.','No alias16600 is used and generic selected-root whitelist is unchanged.','Current slot120,c8,current effective properties/config/B4,initialized minimum,Action controller,Animator install/clip clamp and later speed mutations are caller admissions.','Zero/negative rates, alternate producer, pause/resume and arbitrary overrides are outside prepared helper.'])
out=folder/'arthur-charged-action-rate.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes());profile=dict(proofUrl='/reference/native-combat/arthur-charged-action-rate.json',proofSha256=digest,skillId=16603,rootDurationMs=1200,animation=dict(clipName='Spell1',track=8,targetId=0,startMs=0,durationMs=1200,playSpeed=1,applyActionSpeed=True,loop=False,speedRatio=1,legacy=False,clipStartSeconds=0,clipEndSeconds=clipraw['m_MuscleClip']['m_StopTime']))
(ROOT/'src/native-arthur-charged-action-rate-profile.ts').write_text('// Generated prepared16603 source profile.\nexport const NATIVE_ARTHUR_CHARGED_ACTION_RATE_PROFILE = '+json.dumps(profile)+' as const;\n');print(digest)
