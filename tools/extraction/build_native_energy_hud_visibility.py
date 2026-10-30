#!/usr/bin/env python3
"""Close managed HUD-energy factory/vtable and retained config sprite joins.
This does not execute a factory or claim a live actor instance.
"""
import hashlib,json,struct,sqlite3
from pathlib import Path
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');rec=ref/'recovered';metadata=rec/'global-metadata-o0.dat';b=metadata.read_bytes()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def sec(o):return struct.unpack_from('<II',b,o)
so,sl=sec(24);to,tl=sec(160);mo,ml=sec(48);fo,fl=sec(96);vo,vl=sec(144);io,il=sec(168);ao,al=sec(200);ro,rl=sec(208);gpo,gpl=sec(104);gco,gcl=sec(120)
def st(i):p=so+i;return b[p:b.index(0,p)].decode()
def typ(i):return struct.unpack_from('<8I8i8H2I',b,to+i*88)
def method(i):return struct.unpack_from('<6I4H',b,mo+i*32)
def uint(raw,p):
 x=raw[p];p+=1
 if x<128:return x,p
 if x<192:return((x&63)<<8)|raw[p],p+1
 if x<224:return((x&31)<<24)|(raw[p]<<16)|(raw[p+1]<<8)|raw[p+2],p+3
 raise ValueError('Unsupported selected compressed integer')
def sint(raw,p):n,p=uint(raw,p);return (-(n>>1)-1 if n&1 else n>>1),p
# Exact source declarations bind slot10 to +0x1d8; slot11 is a separate cost guard.
vtable=[]
for ti in [42802,42803]:
 t=typ(ti);rows=[]
 for slot in [4,10,11]:
  encoded=struct.unpack_from('<I',b,vo+(t[14]+slot)*4)[0];mi=(encoded&0x1fffffff)>>1;m=method(mi);assert m[-2]==slot;rows.append({'slot':slot,'classOffset':hex(0x138+slot*16),'encodedMethod':hex(encoded),'methodIndex':mi,'declaredType':st(typ(m[1])[0]),'name':st(m[0])})
 vtable.append({'typeDefinitionIndex':ti,'name':st(t[0]),'token':hex(t[-1]),'vtableStart':t[14],'vtableCount':t[21],'slots':rows})
assert vtable[0]['slots'][1]['name']==vtable[1]['slots'][1]['name']=='ShouldShowHud'
# Scan all source image type attributes for this exact EnergyAttribute constructor.
attributes=[]
for p in range(io,io+il,40):
 image=struct.unpack_from('<10i',b,p);ranges={struct.unpack_from('<II',b,ro+n*8)[0]:n for n in range(image[8],image[8]+image[9])}
 for ti in range(image[2],image[2]+image[3]):
  t=typ(ti);n=ranges.get(t[-1])
  if n is None:continue
  _,start=struct.unpack_from('<II',b,ro+n*8);_,end=struct.unpack_from('<II',b,ro+(n+1)*8);raw=b[ao+start:ao+end]
  if not raw:continue
  count,pos=uint(raw,0)
  if count>32 or len(raw)<pos+count*4:continue
  ctors=struct.unpack_from('<'+'I'*count,raw,pos)
  if 236877 not in ctors:continue
  assert count==1 and ctors==(236877,);pos+=4;argc,pos=uint(raw,pos);fc,pos=uint(raw,pos);pc,pos=uint(raw,pos);assert(argc,fc,pc)==(1,0,0)and raw[pos]==0x55;enumtype,pos=uint(raw,pos+1);value,pos=sint(raw,pos);assert pos==len(raw);attributes.append({'typeDefinitionIndex':ti,'name':st(t[0]),'attributeConstructorMethodIndex':236877,'attributeDataOffset':ao+start,'rawHex':raw.hex(),'enumTypeIndex':enumtype,'classFactoryKey':value})
assert [(x['name'],x['classFactoryKey'])for x in attributes]==[('NoEnergy',1),('Blood',6),('Mass',10),('LixinEnergy',19)]
# Passive generic context: no runtime initialization or target invocation.
def data(name):return(rec/(name+'.bin')).read_bytes()
assert struct.unpack('<iii',data('hud-energy-factory-create-methodspec'))==(236879,14012,-1)
assert struct.unpack('<Q',data('hud-energy-creator-classinst-pointer'))[0]==0x715d9505d0
assert struct.unpack('<QQ',data('hud-energy-creator-classinst'))==(2,0x715d9505c0)
assert data('hud-energy-logic-noenergy-type-definitions')==b[to+42802*88:to+42804*88]
assert data('hud-energy-attribute-type-definition')==b[to+42799*88:to+42800*88]
types=struct.unpack('<4Q',data('hud-energy-creator-classinst-type-records'));assert types==(0x714e32c320,0x120000,0x714e32c218,0x120000)
assert(0x2000df4,180,7)in list(struct.iter_unpack('<Iii',data('hud-energy-gamecore-rgctx-ranges')))
assert struct.unpack_from('<QQ',data('hud-energy-creator-rgctx-definitions'),4*16)==(3,0x715db41030)
assert struct.unpack_from('<I',data('hud-energy-fallback-rgctx-data'))[0]==151310
assert struct.unpack('<iii',data('hud-energy-fallback-methodspec-correct'))==(245343,-1,17110)
assert struct.unpack('<QQ',data('hud-energy-fallback-methodinst-type'))==(0x714dc10fb8,0x130000)
gp=data('hud-energy-fallback-generic-parameter');assert gp==b[gpo+1248*16:gpo+1249*16];owner,name,cs,cc,num,flags=struct.unpack('<IIhhHH',gp);assert num==0 and st(name)=='CreateType';assert struct.unpack_from('<4i',b,gco+owner*16)==(42800,2,0,1248)
# Validate recovered TDR field offsets against native registration, not nearest-type assumption.
layouts=json.loads((rec/'hud-energy-tdr-layout.json').read_text());lmap={l['name']:l for l in layouts['layouts']+layouts['dependentLayouts']};fieldproof=[]
for name,ti in [('ResHeroEnergyInfo',13604),('ResDT_EnergyState',13601)]:
 t=typ(ti);offsets=struct.unpack('<'+'i'*t[18],data('hud-energy-'+name+'-field-offsets'));decl={st(struct.unpack_from('<I',b,fo+12*fi)[0]):offsets[n]for n,fi in enumerate(range(t[8],t[8]+t[18]))};matches=[]
 for f in lmap[name]['fields']:assert decl[f['name']]==f['offset']+8;matches.append({'name':f['name'],'tdrOffset':f['offset'],'registeredOffset':decl[f['name']]})
 fieldproof.append({'name':name,'typeDefinitionIndex':ti,'bias':8,'fields':matches})
factorypath=root/'public/reference/native-equipment/energy-factory.json';factory=json.loads(factorypath.read_text());tablepath=ref/'volume-0/60094e31f262c6a3.bin';raw=tablepath.read_bytes();assert sha(tablepath)==factory['sourceTable']['sha256'];assert raw==data('energy-table58-resident')if(rec/'energy-table58-resident.bin').exists()else True
stride,count=struct.unpack_from('<II',raw,20);assert(stride,count)==(176,48);strings={};cursor=struct.unpack_from('<Q',raw,144)[0]
for _ in range(struct.unpack_from('<I',raw,8)[0]):end=raw.index(0,cursor+8);strings[cursor]=raw[cursor+8:end].decode();cursor=(end+4)//4*4
states=[]
for n in range(count):
 off=152+n*stride;key,kind=struct.unpack_from('<II',raw,off)
 if key not in[0,1]:continue
 entries=[]
 for state in range(2):
  pos=off+56+state*16;value=struct.unpack_from('<Q',raw,pos+8)[0];text=strings[((value>>40)&0xffffff)*4]if value else '';entries.append({'state':state,'bType':raw[pos],'strIdResName':f'0x{value:016x}','spriteName':text,'sourceByteOffset':pos})
 states.append({'energyConfigKey':key,'classFactoryKey':kind,'sourceRow':n,'states':entries})
assert states[0]['states'][0]['spriteName']=='Battle_blueHp'and states[0]['states'][1]['spriteName']==''
profile=json.loads((root/'public/reference/native-hud-overhead/profiles.json').read_text());atlas=next(x for x in profile['atlas']['regions']if x['native']['Name']=='Battle_blueHp');assert atlas['png']['url']=='/assets/native/overhead/Battle_blueHp.png'
lib=rec/'libil2cpp-valid.so';libraw=lib.read_bytes()
with lib.open('rb')as f:segs=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
md=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);code=[]
for name,rva,size in [('EnergyLogic.ShouldShowHud',0x6ac9cc4,8),('NoEnergy.ShouldShowHud',0x6ac9cf0,8),('EnergyCreater.Init role-derived shared body',0x37188ec,0x444),('EnergyCreater.Create shared body',0x3718d80,0x13c),('Activator.CreateInstance generic fallback',0x3950a3c,0x18c)]:
 s=next(s for s in segs if s['p_vaddr']<=rva and rva+size<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+rva-s['p_vaddr'];bb=libraw[o:o+size];code.append({'name':name,'rva':hex(rva),'sha256':hashlib.sha256(bb).hexdigest(),'instructions':[{'rva':hex(i.address),'op':i.mnemonic+' '+i.op_str}for i in md.disasm(bb,rva)]})
consumers=json.loads((rec/'hud-energy-visibility-consumers-annotated.json').read_text());captures=[]
for p in sorted(rec.glob('hud-energy-*.bin')):
 if p.name=='hud-energy-fallback-methodspec.bin':continue # mistyped initial address; corrected receipt asserted above.
 receipt=json.loads(p.with_suffix('.bin.json').read_text());assert sha(p)==receipt['sha256'];captures.append({'file':str(p),'sha256':sha(p),'receipt':receipt})
heroes=[{'heroId':h['heroId'],'energyConfigKey':h['energyConfigKey'],'classFactoryKey':h['table58Row']['classFactoryKey'],'nativeClass':h['selectedClass'],'managedClass':'EnergyLogic'if h['table58Row']['classFactoryKey']==0 else'NoEnergy','shouldShowEnergyHud':h['table58Row']['classFactoryKey']==0}for h in factory['heroes']]
report={'schemaVersion':1,'authority':'Retained code/metadata and bounded passive generic-context evidence; no actor/factory invocation or active battle observation.','metadataSha256':sha(metadata),'nativeBinarySha256':sha(lib),'formatReference':'https://github.com/Perfare/Il2CppDumper/blob/master/Il2CppDumper/Il2Cpp/MetadataClass.cs','upstreamFactory':{'url':'/reference/native-equipment/energy-factory.json','sha256':sha(factorypath)},'managedBinding':{'valueLinkerInit':'0x5b9fc88 EnergyLogic.Create return stored atValueLinker+0x50','visibilityCall':'0x5b9fd74 class+0x1d8','classVtableBase':'0x138 (derived fromdeclaredInit slot4 andCreatevirtual+0x178)','visibilitySlot':10,'costSlot':11,'costClassOffset':'0x1e8','nativeEquipmentCostOffset':'0xe8 (separate GameCore vtable; not HUD predicate)','factoryMethodSpec':{'index':192908,'methodDefinitionIndex':236879,'classInstIndex':14012,'arguments':['EnergyLogic','EnergyAttribute']},'fallback':{'creatorRgctxRange':{'token':'0x02000df4','start':180,'count':7},'entry':4,'methodSpecIndex':151310,'methodDefinitionIndex':245343,'name':'Activator.CreateInstance','methodInstIndex':17110,'argument':'VAR0 CreateType','genericParameterIndex':1248,'ownerTypeDefinitionIndex':42800,'boundCreateType':'EnergyLogic'},'registeredAttributes':attributes,'key0':'No EnergyAttribute key0 exists in retained metadata; dictionary miss constructs CreateType=EnergyLogic, whose HUD predicate returns true.','key1':'NoEnergy carries EnergyAttribute key1; the source factory selects NoEnergy, whose HUD predicate returns false.','missingContext':'ValueLinker+50 null returnsfalse.'},'vtable':vtable,'heroes':heroes,'sourceTable':factory['sourceTable'],'fieldOffsets':fieldproof,'spriteStates':states,'ordinarySpritePath':{'consumer':'Hud3DEnergyComponent.refreshHudValueData m_secEnergyObj==null branch0x68834f4 callsGetEnergySpriteName(0) throughvirtualslot14, thenSprite3D.set_SpriteName0x50abef0','state0ConfiguredSprite':'Battle_blueHp','atlas':atlas,'authoredSprite':'Battle_BuleMp','qualification':'Theconfiguredordinaryrefreshreplacesauthoredsprite; secondaryenergywidget path/hotfixes areseparate. No blanketclaimthatstate0/1areBattle_BuleMp.','transitionRules':'EnergyLogic.ChangeEnergyImg checksstatebType1/2/3 againstmax/zero transitions; config0bothbType0 so thoseconditionalimagechangesdonottrigger. State1emptyisretained, notinventedfallback.'},'fill':{'refreshMethodRva':'0x68831f0','normalSetter':'0x68835cc..35e8 -> Sprite3D.set_FillAmount','formula':'total>=1 ? float(current)/float(total) : 0','eventMethodRva':'0x6884b34','eventFormula':'total>=1 ? float(max(current,0))/float(total) : no update','setterRva':'0x50abae8','setterClamp':False,'qualification':'Primary ordinary energy fill. Secondary Lixin inversion/interpolation and source current/max engine updates remain separate.'},'code':code,'consumerCode':consumers['methods'],'captures':captures,'limits':['Configured fallback predicates are proved; no selected hero active runtime actor/classinstance was created or observed.','Factory/metadata hot updates and dynamic replacement of ValueLinker.Energy can override configured default.','Ordinary sprite choice requires the secondary energy widget to be absent; actual runtime branch selection remains explicit.','Energy classes at keys6/10/19 and other configurations are not forced into Magic or NoEnergy.','Themistypedinitialfallback-methodspec read at0x717307b410 wasdiscarded; onlycorrected0x717307b310 receiptisused.']}
out=root/'public/reference/native-hud-overhead/energy-visibility.json';out.write_text(json.dumps(report,indent=2)+'\n');small={'proofUrl':'/reference/native-hud-overhead/energy-visibility.json','proofSha256':sha(out),'heroes':heroes,'classes':[{'classFactoryKey':0,'nativeClass':'Magic','managedClass':'EnergyLogic','visible':True},{'classFactoryKey':1,'nativeClass':'NoEnergy','managedClass':'NoEnergy','visible':False}],'spriteStates':states,'ordinarySpriteUrl':atlas['png']['url'],'ordinarySpriteName':'Battle_blueHp','limits':report['limits']};module='''// Generated by tools/extraction/build_native_energy_hud_visibility.py; configured source policy, not observed actor state.
export const nativeEnergyHudPolicy = POLICY as const;
export function nativeConfiguredEnergyHudVisible(classFactoryKey: number): boolean | undefined {
  return nativeEnergyHudPolicy.classes.find(c => c.classFactoryKey === classFactoryKey)?.visible;
}
/** Native refresh path; Sprite3D setter stores raw fill and does not clamp. */
export function nativeEnergyHudRefreshRatio(current: number, total: number): number {
  return total >= 1 ? current / total : 0;
}

/** Selected configured source heroes, ordinary single-energy HUD only. Unknown/secondary cases remain unbound. */
export function nativeEnergyHudState(nativeHeroId: number, current: number, maximum: number, ordinarySingleEnergy = true) {
  const hero = nativeEnergyHudPolicy.heroes.find(h => h.heroId === nativeHeroId);
  if (!hero || !ordinarySingleEnergy) return undefined;
  const visible = hero.shouldShowEnergyHud;
  return {visible, fill: visible ? nativeEnergyHudRefreshRatio(current, maximum) : 0,
    spriteName: visible ? nativeEnergyHudPolicy.ordinarySpriteName : undefined,
    spriteUrl: visible ? nativeEnergyHudPolicy.ordinarySpriteUrl : undefined,
    managedClass: hero.managedClass, ordinarySingleEnergy: true as const};
}
'''.replace('POLICY',json.dumps(small,indent=2));(root/'src/native-energy-hud-policy.ts').write_text(module);print('heroes',heroes,'sprite',states[0]['states'][0]['spriteName'],'captures',len(captures))
