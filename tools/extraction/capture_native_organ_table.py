#!/usr/bin/env python3
"""One source-bound table78 + registered ResOrganCfgInfo capture. Passive reads only."""
import argparse,hashlib,json,struct,subprocess
from pathlib import Path
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('--maps',type=Path,required=True);p.add_argument('--pid',type=int,required=True);p.add_argument('--gamecore-base',type=lambda s:int(s,0),required=True);p.add_argument('--il2cpp-base',type=lambda s:int(s,0),required=True);p.add_argument('--adb',type=Path,required=True);a=p.parse_args();assert not a.output.exists();a.output.mkdir(parents=True)
sha=lambda b:hashlib.sha256(b).hexdigest();mask=lambda p:p&0x00ffffffffffffff
maps=a.maps.read_text();regions=[]
for l in maps.splitlines():
 z=l.split();lo,hi=[int(q,16)for q in z[0].split('-')];regions.append((lo,hi,z[1],z[-1]if len(z)>5 else''))
for base,name in[(a.gamecore_base,'libGameCore'),(a.il2cpp_base,'libil2cpp')]:assert any(lo<=base<hi and name in n for lo,hi,_,n in regions),(name,'bias not covered by supplied maps')
records=[];anchors=[]
def read(name,address,n,anchor=True):
 address=mask(address);assert address and 0<n<=1048576 and any(lo<=address<address+n<=hi and 'r'in mode for lo,hi,mode,_ in regions),(name,hex(address),n,'unmapped read')
 out=a.output/(name+'.bin');subprocess.run(['python3','tools/extraction/read_android_process_bytes.py','--adb',str(a.adb),'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid',str(a.pid),'--address',hex(address),'--length',str(n),'--output',str(out)],check=True,capture_output=True);b=out.read_bytes();records.append({'name':name,'address':hex(address),'bytes':n,'sha256':sha(b)})
 if anchor:anchors.append((name,address,b))
 return b
def q(name,address):return mask(struct.unpack('<Q',read(name,address,8))[0])
def source(path,rva,n):
 with open(path,'rb')as f:
  e=ELFFile(f);s=next(s for s in e.iter_segments()if s['p_type']=='PT_LOAD'and s['p_vaddr']<=rva<rva+n<=s['p_vaddr']+s['p_filesz']);f.seek(s['p_offset']+rva-s['p_vaddr']);return f.read(n)
result={'schemaVersion':1,'status':'stopped','mapsSha256':sha(a.maps.read_bytes()),'pid':a.pid,'gameCoreBias':hex(a.gamecore_base),'il2cppBias':hex(a.il2cpp_base),'limits':['Non-atomic passive reads, no calls/initialization/writes.','Source table equality and registered offsets do not prove selected active PvP context or actor overrides.']}
try:
 for libraryBase,libraryRva,libraryName in [(a.gamecore_base,0x387b944,'GameCore'),(a.il2cpp_base,0x53f7004,'IL2CPP')]:
  assert any(lo<=libraryBase+libraryRva<libraryBase+libraryRva+32<=hi and 'x'in mode for lo,hi,mode,_ in regions),(libraryName,'selected bias does not place source method in executable PT_LOAD mapping; raw-file alias is not a load bias')
 ilGuard=read('il2cpp-loaded-organ-loader-guard',a.il2cpp_base+0x53f7004,32);assert ilGuard==source(a.reference/'recovered/libil2cpp-valid.so',0x53f7004,32),'IL2CPP loaded method bytes differ; wrong bias/version or active patch'
 for name,rva,n in [('table-count-by-id-source',0x3f3bbc0,32),('table-find-source',0x3f3bb48,36),('organ-base-install-source',0x37cc6b0,28),('organ-base-setter-source',0x4098250,160),('organ-lookup-source',0x4098304,96),('organ-native-manager-lookup-source',0x2be64ac,56)]:
  b=read(name,a.gamecore_base+rva,n);assert b==source(a.reference/'recovered/gamecore-live-executable/libGameCore-live-code.so',rva,n),(name,'code changed')
 staticCell=q('organ-static-alias',a.gamecore_base+0x49b1300);assert staticCell==a.gamecore_base+0x4b30120;staticTable=q('organ-static-table-pointer',staticCell);staticHeader=read('organ-static-table-header',staticTable,0x40);staticId=struct.unpack_from('<I',staticHeader,0x20)[0];staticData=mask(struct.unpack_from('<Q',staticHeader,0x30)[0]);staticSize=struct.unpack_from('<I',staticHeader,0x38)[0];expected=(a.reference/'volume-0/19449db6ab285176.bin').read_bytes();assert staticId==78 and staticSize==len(expected);staticBytes=read('organ-static-table-resident',staticData,staticSize);assert staticBytes==expected;result['sourceStaticTable']={'id':staticId,'bytes':staticSize,'sha256':sha(staticBytes),'fullByteEquality':True,'installerRva':'0x37cc6b0','aliasRva':'0x49b1300','staticCellRva':'0x4b30120'}
 cell=a.gamecore_base+0x4aa33b8;vector=q('table-vector-pointer',cell);array=q('table-array-pointer',vector);entry=q('table78-entry-pointer',array+78*8)
 mgrAlias=q('data-manager-alias',a.gamecore_base+0x49b0008);assert mgrAlias==a.gamecore_base+0x4a87190;manager=q('data-manager-pointer',mgrAlias);installed=q('data-manager-organ-wrapper',manager+0x78);assert installed==entry,'DT array entry differs from source DataMgr+78 wrapper'
 wrapper=read('organ-wrapper-fields',entry,0x20);table=mask(struct.unpack_from('<Q',wrapper,8)[0]);override=mask(struct.unpack_from('<Q',wrapper,0x10)[0]);suppressBase=wrapper[0x18];assert table==staticTable,'wrapper base differs from exact source static table';result['currentWrapper']={'baseEqualsSourceStaticTable':True,'overridePointer':hex(override),'suppressBase':suppressBase,'ordinaryUnchangedBaseEligible':override==0 and suppressBase==0}
 obj=read('table78-object',table,0x40);tid=struct.unpack_from('<I',obj,0x20)[0];data=mask(struct.unpack_from('<Q',obj,0x30)[0]);size=struct.unpack_from('<I',obj,0x38)[0];sourceTable=a.reference/'volume-0/19449db6ab285176.bin';expected=sourceTable.read_bytes();assert tid==78 and size==len(expected),(tid,size,len(expected));resident=read('table78-resident',data,size);assert resident==expected,'whole resident/source mismatch';result['table']={'id':tid,'bytes':size,'sha256':sha(resident),'sourceKey':sourceTable.stem,'fullByteEquality':True}
 # MetadataReg registered field-offset count/pointer are source-bound startup fields.
 count=struct.unpack('<Q',read('registered-fieldoffset-count',a.il2cpp_base+0xefd0d18,8))[0];assert count==58029
 array=q('registered-fieldoffset-array',a.il2cpp_base+0xefd0d20);ptr=q('organ-offset-pointer',array+13261*8)
 meta=(a.reference/'recovered/global-metadata-o0.dat').read_bytes();types=struct.unpack_from('<I',meta,160)[0];row=struct.unpack_from('<8I8i8H2I',meta,types+13261*88);n=row[18];layout=next(l for l in json.loads((a.reference/'recovered/entity-tdr-layouts.json').read_text())['layouts']if l['name']=='ResOrganCfgInfo');fields=layout['fields'];assert all(0<=f['metadataFieldIndex']-row[8]<n for f in fields);raw=read('organ-registered-offsets',ptr,n*4);offsets=list(struct.unpack('<'+'i'*n,raw));assert all(x['offset']+8==offsets[x['metadataFieldIndex']-row[8]]for x in fields),'registered-relative offset mismatch';result['registeredOffsets']={'typeDefinitionIndex':13261,'fieldCount':n,'uniformBias':8,'allFieldsMatch':True,'fields':[{'name':f['name'],'rawOffset':f['offset'],'registeredOffset':offsets[f['metadataFieldIndex']-row[8]]}for i,f in enumerate(fields)]}
 result['status']='observed'
except Exception as ex:result['error']={'type':type(ex).__name__,'message':str(ex)or repr(ex)}
checks=[]
for name,addr,b in anchors:
 try:after=read(name+'-end',addr,len(b),False);checks.append({'name':name,'stable':after==b})
 except Exception as ex:checks.append({'name':name,'stable':False,'error':str(ex)or repr(ex)})
result['anchorChecks']=checks;result['allUsedAnchorsStable']=bool(checks)and all(q['stable']for q in checks);result['reads']=records;(a.output/'organ-table.json').write_text(json.dumps(result,indent=2)+'\n');print(result['status'],'allUsedAnchorsStable',result['allUsedAnchorsStable'],result.get('error',''))
