"""OrganCfg bOrganType→static1ac→prepared base timeout; immutable addendum."""
from pathlib import Path
import json,hashlib,sys,struct
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');O=ROOT/'public/reference/native-combat';sha=lambda b:hashlib.sha256(b).hexdigest()
sys.path.insert(0,str(REF/'recovered'));from angela_death_static import read,cs
base=ROOT/'public/reference/native-entities/structure-combat.json';baseData=json.loads(base.read_bytes())
decodedPath=REF/'recovered/entity-tdr-rows.json';decoded=json.loads(decodedPath.read_bytes())['ResOrganCfgInfo'];raw=(REF/'volume-0'/f"{decoded['sourceKey']}.bin").read_bytes();assert sha(raw)==decoded['sourceSha256'];assert decoded['recordSize']==280
life=O/'structure-counter-lifecycle.json';counter=json.loads(life.read_bytes());assert counter['sourceTimeouts']['sourceBaseByVirtualF8']=={'1':1500,'4':1500,'2':2200}
globalRaw=(REF/'volume-0/d35a73e1a13e5716.bin').read_bytes();assert sha(globalRaw)==counter['sourceTimeouts']['sourceSha256']

def fixture(rowBytes):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2a1c000,4096),(0x3dd1000,4096),(0x3dce000,8192),(0x49af000,4096),(0x4aa8000,4096),(0x10000000,0x10000)]:u.mem_map(a,n)
 for a,n in[(0x2a1ca64,12),(0x3dd1ac4,16),(0x3dcef90,0x9c)]:u.mem_write(a,read(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 row=0x10000000;static=0x10001000;staticHandle=0x10002000;actor=0x10003000;ctl=0x10004000;stub=0x10005000;sp=0x1000f000
 u.mem_write(row,rowBytes);Q(staticHandle,static);Q(ctl+0x10,actor);Q(actor+0xc8,static)
 u.reg_write(UC_ARM64_REG_X20,row);u.reg_write(UC_ARM64_REG_X19,staticHandle);u.emu_start(0x2a1ca64,0x2a1ca70,count=10)
 installed=u.mem_read(static+0x1ac,1)[0];u.reg_write(UC_ARM64_REG_X0,ctl);u.reg_write(UC_ARM64_REG_LR,stub);u.emu_start(0x3dd1ac4,stub,count=10);kind=u.reg_read(UC_ARM64_REG_W0)
 Q(0x49afff8,0x10006000);Q(0x4aa8318,stub);u.mem_write(stub,bytes.fromhex('c0035fd6'));seen=[]
 def hook(uc,a,n,_):
  if a==stub:
   key=struct.unpack('<i',uc.mem_read(uc.reg_read(UC_ARM64_REG_X1),4))[0];seen.append(key)
   found=next(x for x in counter['sourceTimeouts']['rows']if x['globalKey']==key)
   ptr=0x10007000;uc.mem_write(ptr,globalRaw[found['sourceOffset']:found['sourceOffset']+8]);uc.reg_write(UC_ARM64_REG_X0,ptr)
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X20,ctl);u.reg_write(UC_ARM64_REG_W21,kind);u.reg_write(UC_ARM64_REG_SP,sp);u.emu_start(0x3dcef90,0x3dcf02c,count=100)
 return dict(installedStatic1ac=installed,originalGetterVirtualF8=kind,requestedGlobalKey=seen[0],installed724=struct.unpack('<I',u.mem_read(ctl+0x724,4))[0])
rows=[];byCfg={}
for s in baseData['structures']:
 k=str(s['cfgId']);difficulty=s['difficulty'];offset=s['sourceByteOffset'];idx=s['sourceRow'];d=decoded['rows'][idx]
 assert d['iCfgID']==s['cfgId'] and d['iDifficultyLevel']==difficulty
 assert struct.unpack_from('<ii',raw,offset)==(s['cfgId'],difficulty)
 kind=d['bOrganType'];assert raw[offset+0x7c]==kind
 f=fixture(raw[offset:offset+280]);assert f['installedStatic1ac']==f['originalGetterVirtualF8']==kind
 assert f['installed724']==counter['sourceTimeouts']['sourceBaseByVirtualF8'][str(kind)]
 entry=dict(cfgId=s['cfgId'],difficulty=difficulty,sourceRow=idx,sourceByteOffset=offset,sourceRowSha256=sha(raw[offset:offset+280]),bOrganType=kind,timeoutGlobalKey=f['requestedGlobalKey'],preparedTimeout724=f['installed724'])
 if k in byCfg:assert byCfg[k]==entry
 else:byCfg[k]=entry;rows.append(dict(**entry,fixture=f))
assert all(x['difficulty']==1 for x in rows)
ranges=[('Type2 static provider source selection',0x2a1bd4c,0xe0),('Named organ row lookup and unchanged row pointer',0x2a1c83c,0x44),('Direct original bOrganType copy after unrelated calls',0x2a1ca34,0x3c),('Runtime organ type getter',0x3dd1ac4,0x1c),('Timeout initializer getter and selector',0x3dcef50,0xdc)]
proof=dict(schemaVersion=1,sourceVersion='12.1.1.6',scope='Configured original selected cfg+difficulty→ordinary installed organ type→source-base timeout. No current native override/mode admission.',dependencies=[dict(url='/'+str(p.relative_to(ROOT/'public')),sha256=sha(p.read_bytes()))for p in[base,life]],sourceTable=dict(key=decoded['sourceKey'],sha256=sha(raw),stride=280,decodedRowsSha256=sha(decodedPath.read_bytes()),field=dict(name='bOrganType',sourceOffset='0x7c',runtimeStaticOffset='0x1ac')),configuredByCfg=byCfg,rows=rows,sourceCode=[dict(name=l,rva=hex(a),length=n,sha256=sha(read(a,n)),bytesHex=read(a,n).hex())for l,a,n in ranges],binding='ActorType2 dispatch→2a1c83c namedOrgan row lookup returns originalcfg row inx20. Optionalstat override resultx0 selects numeric HP/ATT/DEF/RES input pointers; x20 remains row. At2a1ca64 LDRB[x20+7c]→2a1ca6c STRB[*(x19)+1ac]. This typecopy does not use optionalstat override x0. Organ getter3dd1ac4 readsController10→ActorRootc8→static1ac; its virtualf8 result selects379/380/381 andsuccessfulrow+4 writes724. Existingcounterproof pinsvtable+f8 andrelocations.',hostExecution=dict(fixtures=len(rows),original='Exact3instruction typecopy, wholegetter, complete timeout selector/store branch.',stubs='OnlyGlobalInfo lookup returns exact authored keyedrow bytes; sourcebase table choice explicit. PreparedActorRoot/static/controller pointers; no wholeactor loader execution or live selectedactor claim.',targetCalls=0),admission=dict(configuredTimeoutMap=True,runtimeStaticTypeWriter=True,effectiveCurrentTimeout=False,currentNativeMode=False),limits=['Mapkeys are selected retained originalcfg rows atdifficulty1, not universaldifficulty fallbacks.','Nativewrapper/config/table overrides or missinglookups can change installed724; preparedbrowser sourcebase choice is explicit.','OrdinarycontextD4false/commoncell/visibility remain separatebrowserchoices.','No counterlifecycleproof changes, Game/view edits or native calls/writes/hooks/UI.'])
out=O/'structure-counter-config.json';out.write_text(json.dumps(proof,indent=2)+'\n')
(ROOT/'src/native-structure-counter-config-profile.ts').write_text('// Generated by build_native_structure_counter_config.py\nexport const NATIVE_STRUCTURE_COUNTER_CONFIG_SOURCE = '+json.dumps(dict(url='/reference/native-combat/'+out.name,sha256=sha(out.read_bytes())))+' as const;\nexport const NATIVE_STRUCTURE_CONFIGURED_TIMEOUT_BY_CFG = '+json.dumps(byCfg,indent=2)+' as const;\n')
print(sha(out.read_bytes()),len(rows))
