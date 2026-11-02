#!/usr/bin/env python3
"""Typed AddBuffStaticFlagTick factory and original Buff158 OR callback."""
from pathlib import Path
import json,struct,hashlib
ROOT=Path(__file__).resolve().parents[2];base=ROOT/'tools/extraction/build_native_critical_hit.py';text=base.read_text();env={'__file__':str(base),'__name__':'buff_static_flags_setup'}
exec(compile(text[:text.index("if __name__=='__main__':")],str(base),'exec'),env)
from unicorn.arm64_const import *
VM,data,dis,rel,REF=map(env.get,['VM','data','dis','rel','REF']);sha=lambda b:hashlib.sha256(b).hexdigest();MASK=0x00ffffffffffffff;BASE=0x72faec6000
q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&MASK

def callback_fixture(flag,initial=0,valid=True,present=True,reference=False):
 v=VM();v.code(0x2ac0b28,0xec);v.code(0x2ac0c34,12);v.slot(0x4ab25e8,0x2ac0b28)
 event,config,handle,context,buff=range(0x200000,0x205000,0x1000);v.q(event+0x10,config);v.w(config+0x48,flag);v.u.mem_write(config+0x4c,bytes([int(reference)]));v.q(handle,context);v.q(context+0x1d0,0x205000);v.q(buff+0x158,initial);v.w(buff+8,2);v.w(buff+0xc,7);v.q(0x49b0c48,0x206000);v.q(0x206000,0x207000);queries=[]
 def lookup(m):
  queries.append(dict(bag=hex(m.u.reg_read(UC_ARM64_REG_X0)),key=hex(m.u.reg_read(UC_ARM64_REG_X1))))
  out=m.u.reg_read(UC_ARM64_REG_X2);m.u.mem_write(out,bytes(24));m.q(out,buff if present else 0);m.w(out+8,7 if valid else 8)
 def resolve(m):m.reg(UC_ARM64_REG_X0,config+0x48)
 v.stub(0x4ad0068,lookup);v.stub(0x4a96878,resolve)
 v.reg(UC_ARM64_REG_X0,event);v.reg(UC_ARM64_REG_X1,handle);v.start(0x2ac0c34)
 result=struct.unpack('<Q',v.u.mem_read(buff+0x158,8))[0];signedflag=flag if flag<0x80000000 else flag-2**32
 expected=(initial|(signedflag&0xffffffffffffffff))if valid and present else initial;assert result==expected
 return dict(input=dict(flagSigned32=signedflag,initialHex=hex(initial),validGeneration=valid,present=present,reference=reference),buff158Hex=hex(result),bit0=bool(result&1),queries=queries)

def constructor_fixture():
 v=VM();v.code(0x2ac0ae4,0x30)
 for address in[0x2a33d0c,0x1f6be8c]:v.ensure(address,4);v.u.mem_write(address,bytes.fromhex('c0035fd6'))
 v.reg(UC_ARM64_REG_X0,0x200000);v.start(0x2ac0ae4);vt=struct.unpack('<Q',v.u.mem_read(0x200000,8))[0];assert vt==0x4703028
 return dict(installedVtableRva=hex(vt),qualification='Original ctor body; base constructor and debug identity are inert endpoints.')

if __name__=='__main__':
 runtime=REF/'android-runtime';namesPath=REF/'recovered/native-class-name-index/names.json';names=json.loads(namesPath.read_bytes());registryPath=runtime/'age-native-class-registry-map.bin';registry=registryPath.read_bytes();assert sha(registry)==names['registrySha256'];registryReceipt=json.loads(registryPath.with_suffix('.bin.json').read_bytes());assert sha(registry)==registryReceipt['sha256']
 pages={};receipts=[]
 def retained(address,length):
  page=address&~65535
  if page not in pages:
   path=runtime/('movement-native-class-name-page-'+hex(page)+'.bin');b=path.read_bytes();receipt=json.loads(path.with_suffix('.bin.json').read_bytes());assert len(b)==65536 and sha(b)==receipt['sha256']and int(receipt['address'],16)==page;pages[page]=b;receipts.append(dict(receipt=receipt))
  assert address+length<=page+65536
  return pages[page][address-page:address-page+length]
 classes=[]
 for name,hashValue,address in [('AGE::AddBuffStaticFlagTick',0xaaa1e4a0,0x7373c70b10),('AGETemplate::AddBuffStaticFlagTick',0x50154e01,0x7373e065d0)]:
  record=next(c for c in names['classes']if c['name']==name);assert int(record['hash'],16)==hashValue and int(record['descriptor'],16)==address
  matches=[p&MASK for h,_,p in struct.iter_unpack('<IIQ',registry)if h==hashValue];assert matches==[address]
  descriptor=retained(address,0x168);n,flags=struct.unpack_from('<II',descriptor,8);nameBytes=descriptor[16:16+n]if flags<2 else retained(q(descriptor,16),n);assert nameBytes.decode()==name and struct.unpack_from('<I',descriptor,0x18)[0]==hashValue
  classes.append(dict(name=name,hash=hex(hashValue),descriptor=hex(address),descriptorBytesHex=descriptor.hex(),factory160Rva=hex(q(descriptor,0x160)-BASE)if q(descriptor,0x160)else None))
 assert classes[0]['factory160Rva']=='0x39df044'
 links={0x4b6da10:0x39def8c,0x49e45f0:0x3a70dd0,0x4b772f8:0x3a70dc0,0x4a02fa0:0x2ac0ae4,0x47030d8:0x2ac0c34,0x4ab25e8:0x2ac0b28};assert all(rel[k]==v for k,v in links.items())
 fixtures=[callback_fixture(*args)for args in[(1,0),(4,1),(0,5),(8,2),(0xffffffff,0),(0x80000000,1),(1,4,False),(1,4,True,False),(1,4,True,True,True)]]
 ranges=[('typed factory trampoline',0x39df044,12),('typed pooled factory andconstructorpair',0x39def8c,0xa8),('placement wrapper',0x3a70dc0,0x1c),('concreteconstructor',0x2ac0ae4,0x30),('virtualB0 trampoline',0x2ac0c34,12),('wholeAddBuffStaticFlagTick callback',0x2ac0b28,0xec),('destructor VTidentity control',0x2ac0c40,0x2c)]
 proof=dict(schemaVersion=1,authority='Retained typed class registry/descriptors and original AddBuffStaticFlagTick callback host execution; no target calls or new capture.',nativeImage=dict(sourceSha256=env['manifest']['sourceSha256'],derivedSha256=env['manifest']['derivedSha256']),registry=dict(path=str(registryPath),sha256=sha(registry),receipt=registryReceipt,namesSha256=sha(namesPath.read_bytes()),classes=classes,usedPageReceipts=receipts),constructorFixture=constructor_fixture(),callbackFixtures=fixtures,relocations=[dict(slotRva=hex(k),targetRva=hex(v))for k,v in links.items()],code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),assembly=dis(a,l))for n,a,l in ranges],contract=dict(identity='TypedAGEhashAAA1E4A0 descriptor7373C70B10 factory160→39DF044→39DEF8C usesconstructorpair49E45F0→3A70DD0→3A70DC0→placement4A02FA0=2AC0AE4. ConstructorinstallsVT4703028;virtualB0slot47030D8→2AC0C34→2AC0B28.',writer='Callbackqueries ActionContext1D0 bag through4AD0068 withopaque key from49B0C48. WithvalidreturnedBuffhandle, reads signed32eventconfig48 (literal orreference), signextends64, ORswithBuff158 andstores64. It doesnot clearbits. Invalidgeneration/nullhandle leave158unchanged.',scope='This establishes a positivepossible158writer, notthatany selectedArcane boot program contains or executesit. The root-owned exactAGE analysis determines selectedtracks/order. Constructor/resetzero alone remainsinsufficient toclaim end158zero.',identityControls='2AC0C40 isdestructor VTassignment, notadditionalflagwriter. Prior36AFC58/36AFF24 candidates concernexecution-handle metadata158, notBuff158; thosecandidates are notused aswriter evidence.'),fixtureContract=dict(actual=['wholeoriginal2AC0B28 literal/reference branch andvalidityguards','sourcevirtualB0 trampoline','original concreteconstructor VTstore'],endpoints=['Baglookup returns explicitpreparedBuffhandle; actualbagproducer/key semantic binding isnotexecuted','Reference resolver returns explicitconfig48 pointer; arbitrarypropertyexpressionevaluation excluded','Buffrefcount2 prevents disposal; nocallbackcleanup destructor sideeffects','Constructorbase/debug functions inert; objectallocation lifecycle excluded'],targetCalls=0),limits=['No currentnativeeventexecution, selectedprogrammembership orgenericflag0proof.','No generalclear/remove lifecycle: thiseventonlyORsflags.','Retained descriptorpages authenticate historicalinitializedregistration; notcurrentprocessmemory.','Opaquebagkey storage/publisher andpossibleotherwritepaths remainseparate.'])
 out=ROOT/'public/reference/native-equipment/buff-static-flags.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),fixtures=len(fixtures))))
