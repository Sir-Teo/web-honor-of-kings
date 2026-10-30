"""Arthur primary rule2 readmission: original admission/getter/max/bulk paths."""
import json,struct,sys
from pathlib import Path
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,sha,data
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import rel


def fixture(combine_id,specs):
    u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
    pages=[0x2b2f000,0x2d2d000,0x2fd8000,0x2fd9000,0x36aa000,0x36ab000,
      0x4b37000,0x4aec000,0x4a4e000,0x4ad0000,0x10f9000,0x100000,0x200000,0x210000,0x220000,0x230000,0x240000,0x250000,0x260000,0x270000,0x280000,0x290000,0x300000]
    for p in pages:u.mem_map(p,4096)
    for a,n in [(0x2b2f264,0x9cc),(0x2fd8178,0x260),(0x2fd9b18,0x128),(0x36aaeb8,0x30),(0x36aaee8,0x278)]:u.mem_write(a,data(a,n))
    jump=(REF/'recovered/hou-yi-s2-slow/overlay-rule-jump-table.bin').read_bytes();u.mem_write(0x10f905e,jump)
    Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));B=lambda a,v:u.mem_write(a,bytes([int(v)]))
    manager=0x200000;incoming_handle=0x201000;incoming=0x202000;row=0x203000;buff=0x204000;empty=0x205000;lst=0x206000;vt=0x207000;execution=0x208000;source=0x209000;component=0x20a000
    # These addresses share mapped scratch pages; allocate the full owned arena.
    for p in range(0x201000,0x210000,4096):
        try:u.mem_map(p,4096)
        except UcError:pass
    ret=0x100000;noop=ret+16;stop=ret+32;overlay=ret+48
    for a in [ret,noop,stop,overlay,0x2d2d5f8]:u.mem_write(a,bytes.fromhex('c0035fd6'))
    for a,v in [(0x4b37d18,0x36aaee8),(0x4aec1e0,0x2fd9b18),(0x4aec160,0x2fd8178),(0x4b37d08,0x36aaeb8),
      (0x4b37d38,overlay),(0x4b37d28,noop),(0x4a4e9c8,noop),(0x4ad0928,empty),
      (manager+0x10,buff),(incoming_handle,incoming),(incoming+0xb0,row),(buff+0x48,lst),(vt+0x78,stop),
      (incoming+0x48,execution),(execution+0x130,source),(source+0x218,component)]:Q(a,v)
    W(incoming+0x50,7);W(execution+0xc,7);W(execution+0x138,8);W(source+0xc,8);W(source+0x220,9);W(component+0xc,9);W(component+0xb8,0)
    rows=json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']['rows']
    index=next(i for i,r in enumerate(rows) if r['iCfgID']==combine_id);raw=(REF/'volume-0/d87f9dff4a929959.bin').read_bytes();u.mem_write(row,raw[152+index*1048:152+(index+1)*1048]);W(incoming+0x10,combine_id)
    W(buff+0x64,len(specs));ids={}
    for i,s in enumerate(specs):
        old=0x210000+i*0x1000;action=0x250000+i*0x1000;ids[old]=i
        for page in [old,action]:
            try:u.mem_map(page,4096)
            except UcError:pass
        Q(lst+i*24,old);W(lst+i*24+8,20+i);Q(old,vt);W(old+0xc,20+i+(0 if s.get('generationValid',True) else 1));W(old+0x10,s['combineId']);W(old+0x70,1);B(old+0x76,s.get('stopped76',False))
        if s.get('actionValid',True):Q(old+0x28,action);W(old+0x30,30+i);W(action+0xc,30+i);B(action+0x231,s.get('actionEnded231',False))
    events=[]
    def hook(c,a,n,_):
        if a==stop:events.append({'operation':'stopOld','index':ids[c.reg_read(UC_ARM64_REG_X0)],'arg1':c.reg_read(UC_ARM64_REG_W1),'arg2':c.reg_read(UC_ARM64_REG_W2)})
        elif a==overlay:
            value=c.reg_read(UC_ARM64_REG_W1);W(c.reg_read(UC_ARM64_REG_X0)+0x70,value);events.append({'operation':'setIncomingOverlay','value':value})
    u.hook_add(UC_HOOK_CODE,hook)
    for reg,value in [(UC_ARM64_REG_X0,manager),(UC_ARM64_REG_X1,incoming_handle),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(reg,value)
    try:u.emu_start(0x2b2f264,ret,count=100000)
    except UcError:print('admission PC',hex(u.reg_read(UC_ARM64_REG_PC)));raise
    return {'incomingCombineId':combine_id,'contexts':specs,'events':events,'admitted':bool(u.reg_read(UC_ARM64_REG_W0)),'incomingOverlay':struct.unpack('<I',u.mem_read(incoming+0x70,4))[0]}


def base_stop_fixture(valid_action):
    u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
    for p in [0x2d29000,0x4ad0000,0x4a58000,0x100000,0x200000,0x300000]:u.mem_map(p,4096)
    u.mem_write(0x2d29268,data(0x2d29268,0x94));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v));ctx=0x200000;action=0x200400;ret=0x100000;stop=ret+16;assign=ret+32
    for a in [ret,stop,assign]:u.mem_write(a,bytes.fromhex('c0035fd6'))
    Q(ctx+0x28,action);W(ctx+0x30,8);W(action+0xc,8 if valid_action else 9);W(action+8,2);Q(0x4ad0370,stop);Q(0x4a58680,assign);calls=[]
    def hook(c,a,n,_):
        if a==stop:calls.append({'arg1':c.reg_read(UC_ARM64_REG_W1),'arg2':c.reg_read(UC_ARM64_REG_W2)})
        elif a==assign:Q(c.reg_read(UC_ARM64_REG_X0),0)
    u.hook_add(UC_HOOK_CODE,hook)
    for r,v in [(UC_ARM64_REG_X0,ctx),(UC_ARM64_REG_W1,0),(UC_ARM64_REG_W2,0),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
    u.emu_start(0x2d29268,ret,count=10000)
    return {'validActionHandle':valid_action,'actionStopCalls':calls,'afterActionPointer':hex(struct.unpack('<Q',u.mem_read(ctx+0x28,8))[0]),'afterActionGeneration':struct.unpack('<I',u.mem_read(ctx+0x30,4))[0]}


def main():
    folder=ROOT/'public/reference/native-combat';base=json.loads((folder/'arthur-s1-combat.json').read_bytes());rows=[]
    for cid in [166100,166101]:
        x=next(x for x in base['table79']['rows'] if x['id']==cid);r=x['row'];assert r['bOverlayRule']==2 and r['iOverlayMax']==1 and r['bOverlayMaxGrowType']==0 and r['bAgeImmeStop']==0
        pr=next(p for p in base['programs'] if p['logicalPath']==r['strIdPrefab']['text']);assert pr['declaredDurationMs']==500
        rows.append({'combineId':cid,'sourceRow':x['rowIndex'],'rowSha256':x['rowSha256'],'overlayRule':2,'overlayMax':1,'overlayMaxGrowthType':0,'immediateExecute':bool(r['bAgeImmeExcute']),'immediateStop':False,'rawDuration':r['iDuration'],'programKey':pr['key'],'programSha256':pr['sourceSha256'],'declaredActionMs':500})
    fixtures=[]
    for cid in [166100,166101]:
        for specs in [[],[{'combineId':cid}],[{'combineId':166101 if cid==166100 else 166100}],
          [{'combineId':cid,'actionEnded231':True}],[{'combineId':cid,'actionValid':False}],[{'combineId':cid,'generationValid':False}],
          [{'combineId':cid},{'combineId':cid}]]:fixtures.append(fixture(cid,specs))
    assert [f['admitted'] for f in fixtures]==[True,False,True,True,True,True,False]*2
    assert [e['index'] for e in fixtures[6]['events']]==[1,0]
    rule3_ids=[166000,166120,166130,166140,166141,166170]
    raw_table=json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo'];rule3_rows=[]
    for cid in rule3_ids:
        idx=next(i for i,r in enumerate(raw_table['rows'])if r['iCfgID']==cid);r=raw_table['rows'][idx]
        assert r['bOverlayRule']==3 and r['iOverlayMax']==1 and r['bOverlayMaxGrowType']==0 and not r['bIsDisableStopActionWhenOverlayReplace']
        rule3_rows.append({'combineId':cid,'sourceRow':idx,'rule':3,'maximum':1,'maximumGrowthType':0,'disableStopOnReplace':False,'immediateStop':bool(r['bAgeImmeStop'])})
    controls=[fixture(cid,specs) for cid in rule3_ids for specs in [[],[{'combineId':cid}]]]
    assert all(f['admitted'] and f['events'][-1]=={'operation':'setIncomingOverlay','value':1}for f in controls)
    stops=[base_stop_fixture(v) for v in [True,False]];assert stops[0]['afterActionPointer']=='0x0' and stops[0]['afterActionGeneration']==0 and stops[0]['actionStopCalls']==[{'arg1':0,'arg2':0}]
    jump_path=REF/'recovered/hou-yi-s2-slow/overlay-rule-jump-table.bin';jump=jump_path.read_bytes();receipt=json.loads(jump_path.with_suffix('.bin.json').read_bytes());assert sha(jump)==receipt['sha256'];assert jump==jump_path.with_name('overlay-rule-jump-table-end.bin').read_bytes();assert 0x2b2f470+4*struct.unpack_from('<H',jump,2)[0]==0x2b2f834
    ranges=[('Whole admission',0x2b2f264,0x9cc),('Original matching context getter',0x2fd9b18,0x128),('Original Action-ended getter',0x36aaeb8,0x30),('Original effective overlay maximum',0x36aaee8,0x278),('Original same-ID bulk remover',0x2fd8178,0x260),('Base context stop clears Action handle',0x2d29268,0x94),('Concrete stop row immediate flag',0x36aea4c,0x34),('HitDuration default flags',0x3512c44,0xc0)]
    proof={'schemaVersion':1,'codeVersion':'12.1.1.6','scope':'Conditional active-context rule2 cancellation/rejection for Arthur primary166100/166101; not permanent per-cast hit deduplication',
      'dependencies':[{'url':'/reference/native-combat/'+name+'.json','sha256':sha((folder/(name+'.json')).read_bytes())} for name in ['arthur-s1-combat','arthur-s1-charged','arthur-s1-runtime','hou-yi-s2-slow-replacement']],
      'sourceRows':rows,'admissionFixtures':fixtures,'rule3ControlRows':rule3_rows,'rule3ControlFixtures':controls,'baseStopFixtures':stops,
      'jumpTable':{'rva':'0x10f905e','bytesHex':jump.hex(),'sha256':sha(jump),'receipt':receipt,'rule2Index':1,'rule2Branch':'0x2b2f834'},
      'code':[{'name':name,'rva':hex(a),'length':n,'sha256':sha(data(a,n)),'bytesHex':data(a,n).hex()} for name,a,n in ranges],
      'conclusions':{'gate':'For unchanged rule2/max1, a selected existing active valid same-ID context atcap causes bulk stop of matching eligible contexts and false admission of the incoming context. No incoming overlay install occurs.',
      'fresh':'Missing matching context, stale generation, invalid Action handle or Action231ended context is ignored by selected original getter; incoming context is admitted with overlay1.',
      'scope':'Exact combineID on target-owned list, no supplied source/originator filter.166100 and166101 are independent IDs. This is an active-context gate; not a once-per-cast tag or direct/query pair identity.',
      'stop':'Bulk stop uses virtual78(0,0); selected rows immediateStopfalse do not force immediateActionStop. Base context stop clears its Action handle after requesting ActionStop, so a subsequent getter can ignore that old context even if Action cleanup/removal is deferred.',
      'lifetime':'Both primary source actions declare500ms, raw rowDuration0; prior common initialization/scaler proof retains declared length when no duration override. Caller must retain actual action membership/early stop/expiry state, not derive active solely from A4 age.',
      'queryDefaults':'Literal omitted bFilterCurrentTarget272=false, bNotTriggerSameActor280=false and bRecordHitTarget2a2=false are cleared by constructor stores. This alone does not prove full query admission.',
      'lateRoutes':'After old primary context is no longer eligible, a later direct or query request can legitimately be freshly admitted. Suppressing every later request by a per-cast boolean would be unsupported.'},
      'fixtureContract':{'originalAdmissionGetterMaxAndBulkCode':True,'effectiveMax':'Original getter under valid execution/source/component chain with empty extra-overlay source list and rowgrowtype0; result1.',
      'stubs':['Hotfix/debug no-op','Incoming overlay setter records event/sets scalar70, excludes its view callbacks','Old context virtual78 records source stop request; no native event/Action stop callback claimed by admission fixtures','Owned scratch vector/handle cleanup no-op','Separate baseStop fixture models POD handle assignment and records ActionStop call'],
      'targetCalls':0,'currentNativeObservation':False},
      'limits':['No unconditional same-victim no-double-hit claim: actual prior context presence, Action handle/231 state, stop/expiry and all admission overrides remain caller inputs.',
      'Original query candidate selection, trigger/history/body filter gates, cross-route timing and native manager insertion order are not established here.',
      'Conditional-track reactivation/reset and global one-shot behavior remain unbound; helper consumes actual incoming requests only.',
      'Primary500ms declared length is not a guarantee of uninterrupted native action lifetime; output/hooks/death/control can affect actual membership.']}
    path=folder/'arthur-primary-readmission.json';path.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(path.read_bytes())
    (ROOT/'src/native-arthur-primary-readmission-profile.ts').write_text('// Generated original primary readmission evidence.\nexport const NATIVE_ARTHUR_PRIMARY_READMISSION_SOURCE = '+json.dumps({'url':'/reference/native-combat/arthur-primary-readmission.json','sha256':digest})+' as const;\n')
    print(digest)


if __name__=='__main__':main()
