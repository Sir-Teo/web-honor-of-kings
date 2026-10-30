"""Actual frozen U1 Actionbag key and exact original Variant/sharedptr getter."""
from pathlib import Path
import sys,json,hashlib,struct
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform');from core_code import data,rel
from unicorn import *
from unicorn.arm64_const import *
R=Path(__file__).resolve().parents[2];C=Path('/Users/teodev/Developer/hok-reference/recovered/arthur-solo/u1-frozen-typed-context-1029-cg');cap=json.loads((C/'summary.json').read_bytes());v=cap['frozenActionInfo'];assert cap['stableUsedBytes']and cap['usedMappingsEqual']and v['variantTypeInfoMatches']and v['contextSlotC8']==3;rows=b''.join((C/f'frozen-action-bag-rows-{n}.bin').read_bytes()for n in range(0,v['count']*144,256));sha=lambda b:hashlib.sha256(b).hexdigest()
regions=[(0x2d23bac,0x12c),(0x40c7a90,0xe0),(0x2346ddc,0xa8),(0x2346fa4,0x44),(0x3ab3da0,0x48),(0x23339fc,0x28),(0x21bbde0,0x88),(0x236b5d8,0xe0),(0x3aba244,0x94),(0x3aadae8,0x13c)]
def fixture(keyHash=None):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def put(a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
  u.mem_write(a,b)
 Q=lambda a,x:put(a,struct.pack('<Q',x));W=lambda a,x:put(a,struct.pack('<I',x&0xffffffff))
 for a,n in regions:put(a,data(a,n))
 put(0x100000,bytes(4096));put(0x200000,bytes(0x20000));put(0x300000,bytes(4096));ret=0x100000;bag=0x200000;array=0x201000;key=0x202000;out=0x203000;ctx=0x204000;ti=0x205000;ticell=0x206000
 bh=(C/'frozen-action-bag-header.bin').read_bytes();put(bag,bh);Q(bag+0x14,array);put(array,rows);put(key,(C/'SkillUseContext-key-value.bin').read_bytes());put(ctx,(C/'frozen-key49b0070-context.bin').read_bytes());Q(array+2*144+0x10,ctx);Q(array+2*144+0x38,ti);Q(ticell,ti);Q(0x4a57378,ticell)
 if keyHash is not None:Q(key,keyHash)
 for a,t in[(0x4bd9c48,0x40c7a90),(0x4a51418,0x2346ddc),(0x4a51448,0x2346fa4),(0x4b85e28,0x3ab3da0),(0x4b867c8,0x3aba244),(0x4a4f4d0,0x23339fc),(0x4a3b8e8,0x21bbde0),(0x4a535f8,0x236b5d8),(0x4b855e8,0x3aadae8),(0x49dee80,rel[0x49dee80])]:Q(a,t)
 before=struct.unpack('<I',u.mem_read(ctx+8,4))[0]
 for r,x in[(UC_ARM64_REG_X0,bag),(UC_ARM64_REG_X1,key),(UC_ARM64_REG_X2,out),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,x)
 try:u.emu_start(0x2d23bac,ret,count=10000)
 except Exception:print('PC',hex(u.reg_read(UC_ARM64_REG_PC)));raise
 ob=bytes(u.mem_read(out,24));return dict(keyHash='captured'if keyHash is None else hex(keyHash),accepted=bool(u.reg_read(UC_ARM64_REG_W0)&1),outputPointer=hex(struct.unpack_from('<Q',ob)[0]),outputGeneration=struct.unpack_from('<I',ob,8)[0],contextSlotC8=struct.unpack('<I',u.mem_read(ctx+0xc8,4))[0],contextReferenceDelta=struct.unpack('<I',u.mem_read(ctx+8,4))[0]-before)
fs=[fixture(),fixture(0),fixture(2**64-1)];assert fs[0]['accepted']and fs[0]['outputPointer']=='0x204000'and fs[0]['outputGeneration']==v['contextGeneration']and fs[0]['contextReferenceDelta']==1;assert not fs[1]['accepted']and not fs[2]['accepted']
p=dict(scope='Actual paused16630Actionbag exactkey49b0070→expectedtypedsharedptr→generationvalidslot3context; sourceGetter composed hostoracle.',capture=dict(directory=str(C),summarySha256=sha((C/'summary.json').read_bytes()),frozenActionInfo=v),fixtures=fs,findings=['All6capturedkeys are mode0 hasheduint64 andsorted; whole40c7a90+2346ddc+2346fa4 finds actualrow2.','ExpectedTypeInfo fromsource21bbde0 alias4a57378 exactequals actualVariantdescriptor; IsType236b5d8 takespointer-equalitytrue.','Variantinlineflag24=0; original3aba244+3aadae8 returnsinlineSharedPtraddress;2d23bac copieshandle andincrementsgeneration-validcontextrefcount.','Actualcopiedcontext+c8=3 bindsroot7defaultslotchoice tocurrentultimate, independentlyofcasterfieldnaming.'],limits=['Hostpointersrelocated; expectedTypeInfo andcell are explicitinitializedpointeradmission fromcapturedCG, no lazyinitializerexecuted.','Actualcapturedkeylookupandtypedhandlevalidated, but baginsertionproducer/callerreason andcontextbirth remainseparate.','No actualrootCDstartfunctioncalled; root7request andCDstartarithmeticprovedindependently.'],engine='HostUnicorn originalcompletebinarylookup/keycomparison/Varianttypecheck/SharedPtrgetter',outputStubs=0,targetCalls=0,code=[dict(rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex())for a,n in regions]);out=R/'public/reference/native-combat/arthur-u1-typed-context-lookup.json';out.write_text(json.dumps(p,indent=2)+'\n');print(sha(out.read_bytes()),fs)
