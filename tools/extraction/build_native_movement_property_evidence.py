#!/usr/bin/env python3
"""Export bounded, receipt-verified passive movement/property bridge evidence."""
import argparse,hashlib,json,sqlite3
from pathlib import Path
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
p=argparse.ArgumentParser();p.add_argument('--capture-directory',type=Path,default=Path('/Users/teodev/Developer/hok-reference/android-runtime'));p.add_argument('--output',type=Path,default=Path('docs/native-movement-property-bridge.json'));a=p.parse_args();bias=0x72faec6000;md=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
ranges=[]
for name,start,end in [
 ('movement-property-calculator-select-body',0x2c2f7c4,0x2c2f8a0),
 ('movement-grow-calculator-binding-body',0x4117a90,0x4117c80),
 ('movement-grow-calculator-0x8-body',0x2fcf5cc,0x2fcf61c),
 ('EnergyCalcBase-body',0x2fcf3cc,0x2fcf450),
 ('EnergyCalcTotal-body',0x2fcf260,0x2fcf3cc),
 ('energy-level-accessor-body',0x2fcc174,0x2fcc1cc),
 ('movement-grow-calculator-0x18-body',0x2fcf8c4,0x2fcf900),
 ('energy-wrapper-level-binding-search',0x2fcb7e4,0x2fcb8ac),
 ('energy-level-object-factory-body',0x39d6210,0x39d62bc),
 ('energy-level-final-constructor-body',0x2f7299c,0x2f72a1c),
 ('energy-HeroProperty-main-body',0x2f71468,0x2f714a0),
 ('energy-HeroProperty-level-setters',0x2f72324,0x2f72438),
 ('energy-wrapper-initialize-continuation',0x2fcba54,0x2fcbaf4),
 ('movement-player-code',0x3800c6c,0x3800cec),
 ('movement-value-wrapper-region',0x2fcd528,0x2fcd754),
 ('energy-HeroProperty-main-body',0x2f71838,0x2f718e4),
 ('levelup-current-hp-body',0x2fcc1cc,0x2fcc214),
 ('levelup-max-hp-body',0x2fcc514,0x2fcc55c),
 ('levelup-current-resource-body',0x2fccf9c,0x2fccfcc),
 ('levelup-max-resource-body',0x2fcd254,0x2fcd284),
 ('levelup-set-resource-body',0x2fccfcc,0x2fcd030),
 ('soullevel-command355-body',0x3eeb88c,0x3eeb8c0),
 ('soullevel-force-set-native-body',0x3e960d8,0x3e96150),
 ('soullevel-force-wrapper-body',0x2fcd8b8,0x2fcd8ec),
 ('soullevel-force-hero-property-body',0x2f725ec,0x2f72664),
 ('soullevel-wrapper-level-commit-body',0x2fcd428,0x2fcd5bc),
 ('energy-HeroProperty-level-setters',0x2f72438,0x2f725a4),
 ('soullevel-native-event-dispatch-body',0x3938c28,0x3938c3c),
 ('../recovered/soldier-runtime/battlelogic-map-methods',0x3e065d4,0x3e066bc),
 ('movement-battle-delta-consumer-0x4aab810-body',0x2a1ffac,0x2a20048),
 ('movement-ActorRoot-class-vfunc-body',0x3875428,0x3875434),
 ('movement-logic-unit-speed-bridge',0x2df78b8,0x2df7b1c),
 ('movement-base-setter-caller',0x3279364,0x32794fc),
 ('ValuePropertySetter-body',0x2c2cc44,0x2c2ce44),
 ('ActorPropertyBindById-body',0x2fcc010,0x2fcc094),
 ('movement-native-hero-static-copy',0x2a1c514,0x2a1c6a0),
 ('movement-property-init-header',0x2fd0c8c,0x2fd0d34),
 ('movement-property-init-candidate',0x2fd0fac,0x2fd1008),
 ('movement-property-init-candidate',0x2fd0e90,0x2fd0ec4),
 ('movement-property-init-candidate',0x2fd0df0,0x2fd0e48),
 ('movement-value-wrapper-region',0x2fd1008,0x2fd1034),
 ('RootComponentSetup-body',0x38809dc,0x3880b04),
 ('movement-actorroot-update-complete',0x38770c4,0x3877304),
 ('movement-wrapper-init-delegate',0x2fd0af0,0x2fd0ba8),
 ('WrapperPropertyInitialize-body',0x280c970,0x280cbe4),
 ('WrapperSpeedGetter-body',0x2fce258,0x2fce464),
 ('WrapperSpeedOverride-body',0x2fd3c98,0x2fd3d3c),
]:
 f=a.capture_directory/(name+'.bin');raw=f.read_bytes();receipt=json.loads(f.with_suffix('.bin.json').read_text());assert receipt['length']==len(raw) and receipt['sha256']==hashlib.sha256(raw).hexdigest();source=int(receipt['address'],16)-bias;assert source<=start<end<=source+len(raw);b=raw[start-source:end-source]
 ranges.append({'name':name,'rva':hex(start),'byteLength':len(b),'bytesSha256':hashlib.sha256(b).hexdigest(),'receipt':receipt,'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in md.disasm(b,start)]})
f=a.capture_directory/'movement-linked-speed-default-ratios.bin';raw=f.read_bytes();r=json.loads(f.with_suffix('.bin.json').read_text());assert hashlib.sha256(raw).hexdigest()==r['sha256'];assert raw.hex()=='0000000010270000'
g=a.capture_directory/'movement-base-initial-constant.bin';initial=g.read_bytes();ir=json.loads(g.with_suffix('.bin.json').read_text());assert hashlib.sha256(initial).hexdigest()==ir['sha256'] and initial.hex()=='0000ee0200000000'
h=a.capture_directory/'movement-value-property-default-ratio.bin';default=h.read_bytes();dr=json.loads(h.with_suffix('.bin.json').read_text());assert hashlib.sha256(default).hexdigest()==dr['sha256'] and default.hex()=='0000e20400000000'
out={'authority':'Bounded passive ARM64 source observations; no native invocation or battle entered','loadBias':hex(bias),'ranges':ranges,'dataCaptures':[{'receipt':r,'hex':raw.hex(),'signedInt32Values':[0,10000]},{'receipt':ir,'hex':initial.hex(),'uint32Values':[49152000,0],'decodedBaseSpeed':6000,'decode':'ROR32(0x02ee0000,13)'},{'receipt':dr,'hex':default.hex(),'uint32Values':[81920000,0],'decodedRatio':10000,'decode':'ROR32(0x04e20000,13)'}],
 'findings':[
 {'status':'proved-copy and initializer code; concrete component selection qualified','statement':'Hero rawrow+70 iBaseDEF→static+60, raw+9c DEFgrowth→static+64; raw+74 iBaseRES→static+68, raw+a0 RESgrowth→static+6c. Wrapper initializer loads each pair unchanged as property3 and4 through virtual108, calculator1, levelparameter static98, flag1, ninthboolfalse. No base scale is applied in these copies/initializer.','rvas':['0x2a1c5f0','0x2a1c5f8','0x2a1c5fc','0x2a1c604','0x2a1c608','0x2a1c610','0x2a1c614','0x2a1c61c','0x2fd0df8','0x2fd0e00','0x2fd0e18','0x2fd0e24','0x2fd0e2c','0x2fd0e44']},
 {'status':'proved soul-level input command and calculator code-path','statement':'Property31 selector2 resolves through native jump table and root+358 function objects to2fcf5cc. Base calculation2fcf3cc returns base+trunc(growth*(L-1)/10000), using signed integer arithmetic. L accessor2fcc174 decodes HeroProperty+28 via wrapper+78, defaults1 if handle invalid, and selects ActorStaticData+4c when L>cap and cap!=0 (cmp/ccmp/csel). Native hero static copy binds cap+4c to raw HeroCfg+208 iEnergyGrowthLevelMax. Setter2f72324 writes its incoming level integer encodedROR19 into HeroProperty+28 at2f72418, refreshes derived state, and sends old/new values to2f7155c. Named SGW.ForceSetSoulLevel opcode355 reaches this exact field via3e960d8→2fcd8b8→2f725ec→2fcd428→2f72324, binding L to soul level. Native event96→managed callback registration remains separate.','rvas':['0x2c2f838','0x4117a90','0x2fcf5cc','0x2fcf3cc','0x2fcc174','0x2a1c584','0x2a1c58c']},
 {'status':'proved-code-path','statement':'Wrapper generic getter2fcf8c4 compares requested property ID with15; its property15 branch tailcalls concrete virtual+f0. This independently binds the movement restoration virtual getter to MOVESPD15 without selecting a concrete wrapper class.','rvas':['0x2fcf8c4','0x2fcf8d8','0x2fcf8ec','0x2fcf8f8']},
 {'status':'proved-copy-code; calculator route still qualified','statement':'Native hero copy helper loads raw+200 iEnergy and+204 iEnergyGrowth unchanged into static+34/+38. Wrapper property31 uses this pair with function2, not the HP/ATT calculator selector. Calculator2 formula and its capped HeroProperty input are traced separately below; concrete actor wrapper installation remains qualified.','rvas':['0x2a1c53c','0x2a1c544','0x2a1c548','0x2a1c550','0x2fd0e98','0x2fd0eac','0x2fd0eb0','0x2fd0ec0']},
 {'status':'proved-code-path; provider selection remains separate','statement':'ActorRoot static-data refresh38809dc requests provider-kind2 from root+430 manager, invokes provider virtualc8 with ActorRoot+50 ActorMeta, and stores returned handle into ActorRoot+c8. Static provider concrete class and kind2 installation must still be independently bound.','rvas':['0x3880a0c','0x3880a1c','0x3880a24','0x3880a2c','0x3880a34','0x3880a3c','0x3880aa0']},
 {'status':'proved-code-path; upstream clock join remains separate','statement':'ActorRoot virtual90→38770c4 preserves incoming integer delta inw19 and forwards unchanged to its validated PlayerMovement handle+140 virtual90, provided activeflag+385 and suppressionflag+38b allow it.','rvas':['0x38770d0','0x38770ec','0x38771e4','0x38771fc','0x3877208','0x387720c','0x3877210']},
 {'status':'proved-copy-code; runtime table identity still qualified','statement':'Native ActorStaticDataProvider copy helper2a1c514 loads rawrow+0x7c (matches recovered ResHeroCfgInfo.iBaseSpeed offset124) and stores integer unchanged into actor static data+0x14. Its caller is native provider virtualf0→2a1c388, raw row lookup via CGameDataMgr+0x48/409af4c. Named native loader binding for that specific table field remains pending.','rvas':['0x2a1c674','0x2a1c678','0x2a1c67c']},
 {'status':'proved-code-path; concrete component selection still qualified','statement':'Wrapper initializer2fd0c8c reads ActorRoot+c8 staticdata, sends its+14 base speed as property15 through virtual108. Base=value, growth0, function1, levelparam=staticdata+98, calculationflag1, ninthboolfalse.','rvas':['0x2fd0cb0','0x2fd0cbc','0x2fd0fb4','0x2fd0fbc','0x2fd0fc0','0x2fd0fc4','0x2fd0fc8','0x2fd0fcc','0x2fd0fd0','0x2fd0fd4','0x2fd0fd8']},
 {'status':'proved-code-path','statement':'Base wrapper virtual108→stub2fd0ba8→2fd0af0 selects entry108+id*30 and passes ninthboolfalse through to creator280c970. Creator allocates single ValueDataInfo then copies same handle into entry+0 and+18 before Init4ac4a08; initial modifier pointer3d8 and final getter pointer3f0 therefore refer to same property object.','rvas':['0x2fd0b18','0x2fd0b28','0x2fd0b60','0x2fd0b70','0x2fd0b84','0x2fd0b8c','0x280ca20','0x280cae8','0x280cb34','0x280cb84','0x280cba0','0x280cbb8','0x280cbc0']},
 {'status':'candidate concrete wrapper family; exact ActorRoot assignment pending','statement':'Source vtables4772520/4772658/47728c8 virtualf0 point2fce488→2fce258; vtable4772790 overrides it with2fd3d3c→2fd3c98. Base getter evaluates property pointer+3f0 and optional native override/limit branches; specialized getter adds optional extra ratio and caps result at10000. These match the property15 wrapper interface but concrete ActorRoot+188 selection is not yet proved.','rvas':['0x2fce384','0x2fce3f8','0x2fce410','0x2fce448','0x2fd3cd8','0x2fd3cf0','0x2fd3d24','0x2fd3d2c']},
 {'status':'proved-code-path','statement':'PlayerMovement init3800c6c writes the 8-byte literal at10f4fd8 into base/cache fields+c0/+c4. The literal is0x02ee0000,0: base decodes to6000 and effective cache starts0. Subsequent hero-specific initialization remains unbound.','rvas':['0x3800cc4','0x3800ccc','0x10f4fd8']},
 {'status':'proved-code-path','statement':'MoveLogicUnit link-removal path validates ActorRoot+0x188 handle, invokes its concrete virtual+0xf0, passes returned w0 unchanged into PlayerMovement base setter slot0x4b4a768.','rvas':['0x2df7944','0x2df794c','0x2df7964','0x2df7968','0x2df796c','0x2df797c','0x2df7980','0x2df7984','0x2df798c']},
 {'status':'proved-code-path','statement':'Without a valid linked actor movement handle, MoveLogicUnit effective getter returns its own PlayerMovement decoded base value. With a valid link it computes linkedBase*field70/field10, then applies mode-dependent min/max/sum/replace and field6c ratio. Mode3 divides by20000; other mode branches divide by10000.','rvas':['0x2df79a8','0x2df79b8','0x2df79c8','0x2df79f0','0x2df79fc','0x2df7a08','0x2df7a80','0x2df7b08']},
 {'status':'proved-code-path','statement':'Property binding helper selects property pointer at container+0x108+propertyId*0x30, registers callback into property+0x104 list and immediately invokes callback with that property ID.','rvas':['0x2fcc01c','0x2fcc02c','0x2fcc034','0x2fcc038','0x2fcc060','0x2fcc074','0x2fcc080']},
 {'status':'proved-code-path','statement':'Base-add property setter encodes its incoming integer ROR19 into property+0x58, then invokes the registered post-change callback list at property+0x104 with property ID from+0x84.','rvas':['0x2c2cd68','0x2c2cd6c','0x2c2cd74','0x2c2cd84','0x2c2cd88','0x2c2cdb0']}
 ],'limits':[
 'Named HeroCfg table22 now exactly matches packaged source02cdbf7c50706834; raw speed offset124→actor static14→property15 initializer is traced, while native cachefield+48 installation and concrete ActorRoot component selection remain qualified.',
 'Wrapper-family virtual+f0 getter targets are recovered; concrete ActorRoot+188 assignment/selection remains unbound. Do not label this a complete live property15→setter initialization proof.',
 'Ordinary HeroControler/MonsterControler property15 registration and immediate callback delivery are now independently proved in public/reference/native-combat/initial-movement-speed.json; active-mode component factory installation remains qualified.',
 'The 3279364 setter caller is an event evaluating a parameter against actor targets, not evidence of initial hero-stat construction.',
 'No movement numbers in the browser implementation were changed by this investigation.',
 'Frame delta milliseconds are proved separately in public/reference/native-combat/fixed-clock.json; ActorUpdateFunction→ActorRoot integer edge is recovered, but its scheduler/owner binding remains qualified.',
 'Runtime captures retain APK12.1.1.6 module context; startup resources can include merged12.1.1.7 diff.'
 ]}
for name in ['levelup-current-hp-slot','levelup-max-hp-slot','levelup-current-resource-slot','levelup-max-resource-slot','levelup-set-hp-slot','levelup-set-resource-slot','soullevel-command-table-pointer','soullevel-command355-handler','soullevel-force-set-native-slot','soullevel-force-wrapper-slot','soullevel-force-hero-property-slot','soullevel-wrapper-level-commit-slot','soullevel-direct-setter-slot','movement-property-calculator-selector-jump','movement-grow-calculator-function-pointers','energy-level-accessor-slot','energy-level-object-class-descriptor-pointer','energy-level-object-class-descriptor','energy-level-object-class-name','energy-level-object-vtable','energy-level-object-constructor-pair','energy-level-final-constructor-pair']:
 f=a.capture_directory/(name+'.bin');raw=f.read_bytes();receipt=json.loads(f.with_suffix('.bin.json').read_text());assert receipt['length']==len(raw) and receipt['sha256']==hashlib.sha256(raw).hexdigest();out['dataCaptures'].append({'name':name,'receipt':receipt,'hex':raw.hex()})
f=a.capture_directory/'movement-core-class-descriptor-cell-window.bin';raw=f.read_bytes();receipt=json.loads(f.with_suffix('.bin.json').read_text());assert receipt['sha256']==hashlib.sha256(raw).hexdigest()
out['coreClassDescriptorCells']={'sourceReceipt':receipt,'entries':[{'rva':hex(rva),'descriptorPointer':hex(int.from_bytes(raw[rva-0x4c00000:rva-0x4c00000+8],'little')&0xffffffffffffff),'registeredName':name}for rva,name in [(0x4c026e0,'ActorRoot'),(0x4c03298,'CActorManager')]],'limits':['These are class metadata pointers, not active battle component instances.','CActorManager reflection has zero fields and its registered factory returns an empty handle; no concrete update vtable is established.']}
table_captures={}
for name in ['movement-hero-table22-pointer','movement-hero-table22-object','movement-hero-table22-resident']:
 f=a.capture_directory/(name+'.bin');data=f.read_bytes();receipt=json.loads(f.with_suffix('.bin.json').read_text());assert receipt['length']==len(data) and receipt['sha256']==hashlib.sha256(data).hexdigest();table_captures[name]={'receipt':receipt,'hex':data.hex() if len(data)<200 else None}
source_path=a.capture_directory.parent/'volume-0/02cdbf7c50706834.bin';source=source_path.read_bytes();resident=(a.capture_directory/'movement-hero-table22-resident.bin').read_bytes();assert resident==source and len(source)==248164
method_map=a.capture_directory.parent/'recovered/native-method-map-expanded.sqlite';db=sqlite3.connect(method_map);method=db.execute('select module,type_name,namespace,name,parameter_count from methods where rva=?',(0x53eeb0c,)).fetchone();assert method and method[1]=='heroDatabin' and method[3]=='FindByKey';db.close()
lib=a.capture_directory.parent/'recovered/libil2cpp-valid.so';library=lib.read_bytes();loader=library[0x53eeb0c-0x4000:0x53eeb74-0x4000];assert len(loader)==104
out['namedHeroTable']={'tableId':22,'sourceKey':'02cdbf7c50706834','sourceSha256':hashlib.sha256(source).hexdigest(),'wholeResidentEqualsSource':True,'recordSize':960,'recordCount':206,'loader':{'type':'heroDatabin','method':'FindByKey','mappedMethod':list(method),'methodMapSha256':hashlib.sha256(method_map.read_bytes()).hexdigest(),'rva':'0x53eeb0c','binarySha256':hashlib.sha256(library).hexdigest(),'bytesHex':loader.hex(),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in md.disasm(loader,0x53eeb0c)]},'captures':table_captures,'limit':'Exact named hero table identity is proved; native ActorStaticDataProvider CGameDataMgr cachefield+48 installation remains a separate join.'}
db=sqlite3.connect(method_map);force_method=db.execute('select module,type_name,namespace,name,parameter_count from methods where rva=?',(0x4e01ca4,)).fetchone();assert force_method and force_method[1]=='SGW'and force_method[3]=='ForceSetSoulLevel';db.close()
force_bytes=library[0x4e01ca4-0x4000:0x4e01df8-0x4000]
out['soulLevelBridge']={'authority':'Named packaged managed input command + exact passive live dispatcher/slot chain; no command invocation','namedMethod':list(force_method),'rva':'0x4e01ca4','opcode':355,'payload':'uint32 actorId,int32 soulLevel after 4-byte opcode','bytesHex':force_bytes.hex(),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in md.disasm(force_bytes,0x4e01ca4)],'nativeCallChain':['dispatcher355→3eeb88c','4bbe3f0→3e960d8','4aeb950→2fcd8b8','4ae6e38→2f725ec','4aeb8f0→2fcd428','4ae6e28→2f72324','2f72418 writes HeroProperty+28'],'nativeLevelEvent':{'id':96,'sender':'2f7256c→slot4b5cbd0→3938c28','managedNotificationJoinProved':False},'conclusion':'Energy calculator2 L is soul level, subject to HeroCfg iEnergyGrowthLevelMax cap when cap!=0 and L>cap. This establishes baseline energy growth semantics without invoking a forced-level command.'}
out['energyBaselineFormula']='iEnergy + trunc(iEnergyGrowth * (effectiveSoulLevel - 1) / 10000), effectiveSoulLevel=cap when cap!=0 and soulLevel>cap, otherwise soulLevel; modifiers remain separate'
out['levelUpPoolResponse']={'authority':'Same common wrapper-level setter reached by named soul-level command and native threshold progression loop','methodRva':'0x2fcd428','soulLevelCommit':'0x2fcd5b8','oldValues':{'hp':'4aeb690→2fcc1cc at2fcd558','maxHp':'4aeb6c0→2fcc514 at2fcd574','resource':'4aeb800→2fccf9c at2fcd58c','maxResource':'4aeb860→2fcd254 at2fcd5a0'},'hpRescale':{'range':['0x2fcd5bc','0x2fcd620'],'requested':'roundNearestSigned(newMaxHp * oldHp / oldMaxHp)','normalNonnegativeFormula':'floor((newMaxHp * oldHp + floor(oldMaxHp/2)) / oldMaxHp)','setter':'4aeb6a0→2fcc214','setterArguments':{'w2':2,'w3':0,'w4':0}},'resourceRescale':{'range':['0x2fcd620','0x2fcd694'],'gate':'New evaluated property31 >=1; otherwise skip','requested':'roundNearestSigned(newMaxResource * oldResource / oldMaxResource)','normalNonnegativeFormula':'floor((newMaxResource * oldResource + floor(oldMaxResource/2)) / oldMaxResource)','setter':'4aeb810→2fccfcc→resource virtual98','setterArgumentW2':0},'rounding':'Signed SMULL product; add sign(product XOR divisor)*trunc(divisor/2); SDIV truncates towardzero. ARM64 SDIV byzero returns0. Nonnegative-pool formula is a specialization, not float-rounding inference.','progressionCaller':{'range':['0x2f71838','0x2f718e4'],'behavior':'Threshold loop subtracts accumulated threshold, increments shared soul-level+28, caps to+2c, then calls same4aeb8f0→2fcd428'},'followup':'For each of52 property slots with nonzero growth+4c, dispatch native post-change callbacks, then dispatch property52 notification.','limits':['Concrete ActorRoot value-wrapper installation remains separately qualified.','These are requested pool amounts; source HP/resource setters can apply further normal clamp/event behavior.','Additional gameplay event effects outside this bounded level-set path are not excluded.','No fixed+220 HP heal or unconditional fullresource refill appears in this bounded path.']}
a.output.write_text(json.dumps(out,indent=2)+'\n');print(a.output)
