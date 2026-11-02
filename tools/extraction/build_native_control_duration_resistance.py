#!/usr/bin/env python3
"""Source-bound target control-duration resistance; no target execution."""
from pathlib import Path
import hashlib,json,struct
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2]
sha=lambda b:hashlib.sha256(b).hexdigest()
seed=ROOT/'tools/extraction/build_native_critical_hit.py'
env={'__file__':str(seed)}
exec(compile(seed.read_text().split("if __name__=='__main__':")[0],str(seed),'exec'),env)
VM,data,dis,rel,manifest,REF=[env[k]for k in ['VM','data','dis','rel','manifest','REF']]
folder=ROOT/'public/reference/native-combat'
mitigation_path=folder/'mitigation.json';mitigation=json.loads(mitigation_path.read_bytes())
assert mitigation['configurationInstallation']['joined']
assert mitigation['configurationInstallation']['contextDataRefOffset']==0x728
battle_path=REF/'volume-0/2903ea52db98459f.bin';battle=battle_path.read_bytes()
assert sha(battle)==mitigation['table']['sha256']
assert struct.unpack_from('<II',battle,152+0x34)==(6,45)
# Reauthenticate registered offsets and full resident table from retained receipt.
def capture(path):
    raw=path.read_bytes();receipt=json.loads(path.with_suffix('.bin.json').read_bytes())
    assert sha(raw)==receipt['sha256']
    return raw,receipt
resident,resident_receipt=capture(REF/'android-runtime/combat-table-208-resident.bin')
assert resident==battle
layout_path=REF/'recovered/combat-battleparam-layout.json'
layout=json.loads(layout_path.read_bytes())['layouts'][0]['fields']
offsets,offset_receipt=capture(REF/'android-runtime/combat-battleparam-complete-field-offsets.bin')
registered=struct.unpack('<'+str(len(layout))+'i',offsets)
fields=[]
for name,offset in [('dwM_Tenacity',0x34),('dwN_Tenacity',0x38)]:
    index,f=next((i,f)for i,f in enumerate(layout)if f['name']==name)
    assert f['offset']==offset and registered[index]==offset+8
    fields.append(dict(name=name,rawOffset=offset,registeredOffset=registered[index],metadataFieldIndex=f['metadataFieldIndex']))
prior_path=folder/'hou-yi-s2-slow-duration.json';prior=json.loads(prior_path.read_bytes())
# Retain exact historical slot capture identity and stable paired bytes.
slot_receipts=[]
for name in ['duration-adjuster-slot','duration-postmodifier-slot','duration-modifier-three-slots']:
    path=REF/'recovered/hou-yi-s2-slow'/(name+'.bin')
    raw,receipt=capture(path);end,end_receipt=capture(path.with_name(name+'-end.bin'))
    assert raw==end and raw.hex()==prior['captures'][name]['hex']
    slot_receipts.append(dict(name=name,receipt=receipt,endReceipt=end_receipt,bytesHex=raw.hex()))
table_path=REF/'volume-0/d87f9dff4a929959.bin';table=table_path.read_bytes()
assert sha(table)=='7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052'
decoded_path=REF/'recovered/boot-effect-rows.json'
decoded=json.loads(decoded_path.read_bytes())['ResSkillCombineCfgInfo']['rows']
ids=[206001,142291,142290,169290,169291,166190,166390,169310,*range(169390,169397)]
rows={};source_rows=[]
for cid in ids:
    index,r=next((i,r)for i,r in enumerate(decoded)if r['iCfgID']==cid)
    offset=152+index*1048;raw=table[offset:offset+1048];rows[cid]=raw
    assert struct.unpack_from('<i',raw)[0]==cid
    duration=struct.unpack_from('<i',raw,0xa0)[0]
    assert duration==r['iDuration'] and (raw[0x74],raw[0x75],raw[0x54])==(2,0,0)
    assert struct.unpack_from('<i',raw,0xb4)[0]==r['iDurationMax']==0
    source_rows.append(dict(combineId=cid,sourceRow=index,byteOffset=offset,rowSha256=sha(raw),durationMs=duration,bEffectType=2,bEffectSubType=0,bClearRule=0,iDurationMax=0,prefab=r['strIdPrefab']['text']))
links={0x4b37e18:0x36abb88,0x4b37e08:0x36ab88c,0x4b37e28:0x36abcb0,0x4b37e88:0x36ad2c4,0x4b38040:0x36af39c,0x4b38050:0x36af600,0x4ad0460:0x2d27844,0x4bdadb0:0x40d46cc}
assert all(rel[a]==b for a,b in links.items())
def signed(n):return ((n+2**31)%2**32)-2**31
def trunc(a,b):return (-1 if (a<0)!=(b<0)else 1)*(abs(a)//abs(b)) if b else 0
def fixture(cid,p17=0,p28=0,level=1,duration=None,overrides=None):
    v=VM();v.code(0x36abb88,0x128);v.code(0x40d46cc,12);v.slot(0x4bdadb0,0x40d46cc)
    c,row,handle,actor,props,value,holder,rootref,root,static,cfg=range(0x200000,0x20b000,0x1000)
    raw=bytearray(rows[cid])
    for off,val in (overrides or {}).items():raw[off]=val
    v.ensure(row,len(raw));v.u.mem_write(row,bytes(raw))
    for a,p in [(c+0xb0,row),(handle,actor),(actor+0x188,props),(props+0x660,props+0xa00),(props+0x450,props+0xb00),(0x49afff0,holder),(holder,rootref),(rootref,root),(root+0x358,static),(static+0x728,cfg)]:v.q(a,p)
    initial=struct.unpack_from('<i',raw,0xa0)[0]if duration is None else duration
    v.w(value,initial);v.ensure(cfg,88);v.u.mem_write(cfg,battle[152:240])
    v.w(props+0xb4,((level&0xffffffff)>>19)|((level<<13)&0xffffffff))
    reads=[]
    def getter(m):
        address=m.u.reg_read(UC_ARM64_REG_X0)
        ident=28 if address==props+0xa00 else 17
        assert address in [props+0xa00,props+0xb00]
        reads.append(ident);m.reg(UC_ARM64_REG_W0,(p28 if ident==28 else p17)&0xffffffff)
    v.stub(0x4ac4b48,getter);v.stub(0x4a4e9c8,lambda m:None)
    v.reg(UC_ARM64_REG_X0,c);v.reg(UC_ARM64_REG_X1,handle);v.reg(UC_ARM64_REG_X2,value);v.start(0x36abb88)
    assert v.u.reg_read(UC_ARM64_REG_PC)==0x100000
    result=signed(v.read(value));admitted=raw[0x74]==2 and raw[0x54]!=3 and raw[0x75]!=16
    rating=trunc(signed(p28*10000),signed(p28+level*6+45))
    total=signed(rating+p17)
    expected=trunc(signed(initial*signed(10000-total)),10000) if admitted and total else initial
    assert result==expected,(cid,p17,p28,level,result,expected)
    assert reads==([28,17]if admitted else [])
    return dict(input=dict(combineId=cid,durationMs=initial,property17CtrlReduce=p17,property28Tenacity=p28,recipientSoulLevel=level,rowByteOverrides={hex(k):v for k,v in (overrides or {}).items()}),admitted=admitted,propertyReads=reads,resolvedRatingReductionRaw=rating if admitted else None,resultDurationMs=result)

if __name__=='__main__':
    fixtures=[fixture(cid,p17)for cid in ids for p17 in [0,2500,6000]]
    fixtures += [fixture(142291,p17,p28,level,duration)for p17,p28,level,duration in [(0,51,1,1000),(2500,51,1,1000),(0,51,15,1000),(2500,0,1,1),(6000,0,1,2),(10000,0,1,1000),(15000,0,1,1000)]]
    fixtures += [fixture(142291,2500,overrides={off:val})for off,val in [(0x74,1),(0x54,3),(0x75,16),(0x54,2),(0x75,15)]]
    dependencies=[mitigation_path,prior_path,ROOT/'public/reference/native-jungle-combat/projectile-slow.json',*[folder/(name+'.json')for name in ['angela-s2-initial-control','arthur-silence','arthur-knockup-lifecycle','hou-yi-16930-impact','hou-yi-16930-receivers']]]
    regions=[('Target resistance adjuster',0x36abb88,0x128),('Setup and initial Action duration installation',0x36ad01c,0xfc),('Ordered postmodifier owner and duration cap',0x36ad2c4,0x250),('Source function148 duration adjustment',0x36ab88c,0x2fc),('Conditional overlay duration adjustment',0x36abcb0,0x98)]
    proof=dict(schemaVersion=1,authority='Authenticated original ARM64 target adjuster executed whole with prepared effective property getters; installed table208 and exact selected source rows. No live target calls.',
        nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in dependencies],
        configuration=dict(nativeTableId=208,sourceKey=battle_path.stem,tableSha256=sha(battle),rowId=1,installation=mitigation['configurationInstallation'],fields=fields,coefficient=6,base=45,residentReceipt=resident_receipt,registeredOffsetReceipt=offset_receipt),
        combineTable=dict(key=table_path.stem,sha256=sha(table),recordSize=1048,decodedSha256=sha(decoded_path.read_bytes())),sourceRows=source_rows,slotCaptures=slot_receipts,
        relocations=[dict(slotRva=hex(a),targetRva=hex(b))for a,b in links.items()],
        code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n))for name,a,n in regions],fixtures=fixtures,
        semantics=dict(gates='bEffectType(raw74)==2; bClearRule(raw54)!=3; bEffectSubType(raw75)!=16. Gate failure skips both property reads.',
            formula='ratingRaw=trunc32(Property28*10000/(Property28+recipientSoulLevel*6+45)); zero denominator produces ratingRaw0. totalRaw=wrap32(ratingRaw+Property17). If totalRaw is nonzero: duration=trunc32(wrap32(duration*(10000-totalRaw))/10000). All arithmetic honors native signed32 widths.',
            minimum='No minimum-duration clamp or special stun/silence/slow/knockup predicate exists in this adjuster. Prepared1ms at2500 becomes0; out-of-policy Property17 values can produce0 or negative results. This does not bypass the actual getter cap.',
            order='Setup36AD01C computes base/growth and invokes source duration observer list36AF600, installs initial Action length, then calls36AD2C4. Its order is source function148 adjustment36AB88C, target resistance36ABB88, conditional overlay adjustment36ABCB0, then positive row iDurationMax upper cap. It may then notify the Action duration ratio; setup resubmits changed nonzero duration or stops the Action for zero.',
            snapshot='The target adjuster reads current recipient properties at initialization through36AD01C. The resulting Action length is stored; existing Action clock proofs consume that length. These sources do not establish retroactive rescaling of an already-active effect when equipment changes.',
            controls='Every listed supported source row passes the same gates, including166390 knockup Action nominal500ms. Its PickFly physical curve and fallback are separately modeled by existing knockup proofs; Action-duration adjustment is not proof that the physical curve400 is multiplied by the same factor.',
            browserSpecialization='With prepared effective Property28=0 and no other duration modifiers, duration=trunc(duration*(10000-Property17)/10000). Boot function41 and its Property17 initializer/getter/cap are independent source scope.'),
        fixtureContract=dict(actual=['Whole original36ABB88 and original encoded integer decoder.','Raw selected combine rows and installed table208 coefficients.'],prepared=['Effective Property17/28 getters and encoded recipient soul level.','Valid target layout and neutral debug endpoint.','Row-byte overrides and out-of-policy Property17 values are diagnostic controls, not selected source claims.']),
        limits=['Whole BuffContext activation, source148 list, overlay branch, final Action duration setter and control receivers are not jointly executed by this grid.','No whole gameplay immunity, controller arbitration or physical knockup duration equality claimed.','Equipment fn41 production/unique group lifecycle and effective getter caps are separate evidence.','Historical captures bind their original source revision only; no new native capture or Game edits.'])
    path=folder/'control-duration-resistance.json';path.write_text(json.dumps(proof,indent=2)+'\n')
    print(json.dumps(dict(proof=str(path),sha256=sha(path.read_bytes()),fixtures=len(fixtures))))
