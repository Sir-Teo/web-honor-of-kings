#!/usr/bin/env python3
"""Bind ResDimensionHeroCfg and the conditional original default142 skin gate.

Offline validation of retained source/metadata and passive read receipts only.
This does not invoke native lookup or claim an observed AGE cast/quality choice.
"""
import argparse
import hashlib
import json
import sqlite3
import struct
from pathlib import Path
from capstone import Cs, CS_ARCH_ARM64, CS_MODE_LITTLE_ENDIAN
from elftools.elf.elffile import ELFFile
p = argparse.ArgumentParser()
p.add_argument('--reference', type=Path, default=Path('/Users/teodev/Developer/hok-reference'))
a = p.parse_args()
ROOT = Path(__file__).resolve().parents[2]
REF = a.reference
REC = REF/'recovered'
CAP = REF/'android-runtime/field-offsets'
MASK = 0x00ffffffffffffff
GC_BIAS = 0x72faec6000
IL_BIAS = 0x714e820000
sha = lambda b: hashlib.sha256(b).hexdigest()
receipts = {}
def capture(name):
    path = CAP/(name+'.bin')
    receipt_path = path.with_suffix('.bin.json')
    receipt = json.loads(receipt_path.read_text())
    b = path.read_bytes()
    assert len(b)==receipt['length'] and sha(b)==receipt['sha256'] and receipt['pid']==3236
    receipts[name] = {'name':name,'address':receipt['address'],'length':len(b),'sha256':sha(b),
                      'receiptSha256':sha(receipt_path.read_bytes()),'timeUtc':receipt['timeUtc']}
    return b

def image_bytes(path, rva, size):
    with path.open('rb') as f:
        elf = ELFFile(f)
        segment = next(s for s in elf.iter_segments() if s['p_type']=='PT_LOAD' and s['p_vaddr']<=rva<rva+size<=s['p_vaddr']+s['p_filesz'])
        f.seek(segment['p_offset']+rva-segment['p_vaddr'])
        return f.read(size)

metadata = (REC/'global-metadata-o0.dat').read_bytes()
so = struct.unpack_from('<I',metadata,24)[0]
to = struct.unpack_from('<I',metadata,160)[0]
fo = struct.unpack_from('<I',metadata,96)[0]
def text(index):
    start=so+index
    return metadata[start:metadata.index(0,start)].decode()
t = struct.unpack_from('<8I8i8H2I',metadata,to+15329*88)
assert text(t[0])=='ResDimensionHeroCfg' and text(t[1])=='ResData'
offsets_bytes = capture('dimension-registered-offsets')
offsets = struct.unpack('<'+'i'*t[18],offsets_bytes)
provisional = json.loads((REC/'angela-projectile-visual/dimension-layout.json').read_text())['layouts'][0]
assert len(provisional['fields'])==t[18]
fields=[]
for i in range(t[18]):
    fi=t[8]+i
    ni,ti,token=struct.unpack_from('<IiI',metadata,fo+fi*12)
    candidate=provisional['fields'][i]
    assert text(ni)==candidate['name'] and offsets[i]==candidate['offset']+8
    fields.append({'name':text(ni),'metadataFieldIndex':fi,'metadataTypeIndex':ti,
                   'registeredManagedOffset':offsets[i],'rawRowOffset':offsets[i]-8})
assert fields[0]['name']=='dwID' and fields[0]['rawRowOffset']==0
assert fields[1]['name']=='dwHeroID' and fields[1]['rawRowOffset']==4

method_map = REC/'native-method-map-expanded.sqlite'
db=sqlite3.connect(method_map)
method=db.execute('select type_name,name,method_index,token,parameter_count from methods where rva=?',(0x53f0dac,)).fetchone()
assert method[:2]==('ResDimensionHeroCfgDatabin','FindByKey') and method[4]==2
callee_rva=struct.unpack('<Q',capture('dimension-managed-find-resource-pointer'))[0]-IL_BIAS
callee=db.execute('select type_name,name from methods where rva=?',(callee_rva,)).fetchone()
assert callee==('_DatabinTableFuncs','DT_FindByKey_Wrapper')
db.close()
loader=capture('dimension-managed-loader-runtime')
assert loader==image_bytes(REC/'libil2cpp-valid.so',0x53f0dac,len(loader))
cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
loader_asm=[f'{i.address:x}: {i.mnemonic} {i.op_str}' for i in cs.disasm(loader,0x53f0dac)]
assert '53f0dc4: mov w0, #0x35f' in loader_asm and '53f0de4: mov w2, #0x70' in loader_asm

holder=capture('dimension-wrapper-holder')
wrapper_pointer=capture('dimension-wrapper-pointer')
wrapper=capture('dimension-wrapper-header')
assert struct.unpack_from('<I',wrapper,0x20)[0]==863
assert struct.unpack_from('<Q',wrapper,0x18)[0]==112
native_path=capture('dimension-native-path').decode()
assert native_path=='Databin/Public_Client/Actor/ResDimensionHeroCfg.bytes'
assert struct.unpack_from('<I',wrapper,8)[0]==len(native_path)==53 # String length is not the table ID.
source_key='b4c49d14065425bb'
source=(REF/'volume-0'/f'{source_key}.bin').read_bytes()
resident=capture('dimension-resident-buffer')
assert resident==source and len(source)==1648
assert source[:4]==b'stdr' and struct.unpack_from('<II',source,20)==(112,10)
assert struct.unpack_from('<I',source,144)[0]==152+112*10
assert struct.unpack_from('<I',wrapper,0xb4)[0]==10
resident_address=int(receipts['dimension-resident-buffer']['address'],16)&MASK
index_array=capture('dimension-index-array')
assert len(index_array)==160
rows=[]
for i in range(10):
    native_row=capture('dimension-indexed-row-'+str(i))
    record=source[152+i*112:152+(i+1)*112]
    assert native_row==record
    indexed_key,row_pointer=struct.unpack_from('<IQ',index_array,i*16)[0],struct.unpack_from('<Q',index_array,i*16+8)[0]&MASK
    dw_id,dw_hero=struct.unpack_from('<II',record)
    assert indexed_key==dw_id and row_pointer==resident_address+152+i*112
    rows.append({'index':i,'sourceByteOffset':152+i*112,'dwID':dw_id,'dwHeroID':dw_hero,
                 'nativeRowPointer':hex(row_pointer),'rowSha256':sha(record)})

code=[]
live=REC/'gamecore-live-executable/libGameCore-live-code.so'
for name,rva,size in [('dimension-special-predicate',0x22f3390,0x90),('dimension-get-by-index-body',0x29c0868,12),
                      ('dimension-table-virtual-0x18-body',0x2955620,32),('dimension-table-virtual-0x20-body',0x295567c,52)]:
    b=capture(name)[:size]
    assert b==image_bytes(live,rva,size)
    code.append({'name':name,'rva':hex(rva),'length':len(b),'sha256':sha(b),'bytesHex':b.hex(),'runtimeEqualsRetainedLiveCode':True,
                 'assembly':[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in cs.disasm(b,rva)]})
assert struct.unpack('<Q',capture('dimension-get-by-index-pointer'))[0]-GC_BIAS==0x29c0868
assert struct.unpack('<Q',capture('dimension-table-virtual-0x20-pointer'))[0]-GC_BIAS==0x295567c
assert '295569c: add x8, x8, w19, uxtw #4' in code[-1]['assembly']
assert '29556a4: ldr x0, [x8, #8]' in code[-1]['assembly']
assert '22f33d8: ldr w8, [x0, #4]' in code[0]['assembly']
assert '22f33dc: cmp w8, w19' in code[0]['assembly']

subset_path=ROOT/'public/reference/native-projectiles/skin-track-subset.json'
subset=json.loads(subset_path.read_text())
manifest_path=ROOT/'public/assets/native/projectiles/angela-s1/manifest.json'
manifest=json.loads(manifest_path.read_text())
track=manifest['sourceAction']['triggerTrack']
assert track['kind']==11 and track['skinOrAvatarIds']==[14211]
hero_ids=sorted({row['dwHeroID'] for row in rows})
assert hero_ids==[581,582,583,584,585] and 142 not in hero_ids
fixtures=[]
for context_id,context_type in [(142,0),(142,4),(142,1),(581,0),(581,4),(581,1),(2,0)]:
    table_match=context_id in hero_ids
    fixtures.append({'contextId':context_id,'contextType':context_type,'tablePredicate':table_match,
                     'takeSpecialBranch':(context_type|4)==4 and table_match})
key=142*100
ordinary=[]
for kind,ids in [(11,[14211]),(11,[14208,14211]),(11,[14207,14208,14211]),(9,[14211])]:
    ordinary.append({'kind':kind,'ids':ids,'effectiveSkinKey':key,'allowed':key not in ids if kind&2 else key in ids})
proof={'schemaVersion':1,'authority':'Named shipped managed loader, registered field offsets, complete retained TDR/resident equality, every indexed row and positive native membership consumer. No target calls, writes, hooks or UI.',
       'scope':'Conditional original contextID142/localSkin0 default visual track admission; active AGE actor-context installation and selected quality remain separate.',
       'sourceVersion':'12.1.1.6','metadataSha256':sha(metadata),
       'namedTable':{'name':'ResDimensionHeroCfg','nativePath':native_path,'nativeTableId':863,'recordSize':112,'recordCount':10,
                     'sourceKey':source_key,'sourceSha256':sha(source),'sourceByteLength':len(source),'residentEqualsRetainedSource':True,
                     'nativeWrapperPointer':hex(struct.unpack('<Q',wrapper_pointer)[0]),'residentAddress':hex(resident_address),
                     'rawSourceHex':source.hex(),'wrapperHeaderHex':wrapper.hex(),'indexedEntriesHex':index_array.hex(),
                     'loader':{'type':method[0],'name':method[1],'rva':'0x53f0dac','methodIndex':method[2],'token':hex(method[3]),
                               'tableArgument':863,'copySizeArgument':112,'callee':'.'.join(callee),'calleeRva':hex(callee_rva),
                               'bytesHex':loader.hex(),'sha256':sha(loader),'runtimeEqualsOriginalLibrary':True},
                     'schema':{'typeDefinitionIndex':15329,'fields':fields,'registeredOffsetsHex':offsets_bytes.hex(),
                               'rawProjection':'Registered value-type offsets include the same8-byte prefix; all17 fields match candidate raw offsets+8. Native predicate independently reads raw+4, joined to dwHeroID.'}},
       'rows':rows,'predicate':{'rva':'0x22f3390','global':'0x49b0488','count':'Wrappervirtual18→2955620 initializes then reads+B4.','row':'Wrapper4aa8498→29c0868 dispatchesvirtual20→295567c; entrystride16, rowpointer+8 from wrapper+98 backing array.',
                              'test':'For each indexed row, compare uint32 at row+4(dwHeroID) with incoming contextId. Return true on equality; otherwise false after all10 rows.',
                              'heroIds':hero_ids,'doesNotCompare':'dwID at row+0 is not the tested field.'},
       'specialBranchFixtures':fixtures,'ordinaryDefaultFixtures':ordinary,
       'configuredDefaultAdmission':{'contextId':142,'localSkin':0,'effectiveSkinKey':14200,'tablePredicate':False,
                                     'specialBranchTakenForTypes0And4':False,'ordinaryBranch':True,'kind':track['kind'],'ids':track['skinOrAvatarIds'],'allowed':True,
                                     'sourceProgramKey':manifest['sourceAction']['programKey'],'sourceProgramSha256':manifest['sourceAction']['sha256'],'sourceTrackIndex':track['index'],
                                     'meaning':'For these explicit original default inputs, kind11/list[14211] is allowed by ordinary blacklist membership. This closes the DimensionHero special-branch blocker; it is not observation of an active default-skin cast.'},
       'predecessors':[{'path':'/reference/native-projectiles/skin-track-subset.json','sha256':sha(subset_path.read_bytes())},
                       {'path':'/assets/native/projectiles/angela-s1/manifest.json','sha256':sha(manifest_path.read_bytes())}],
       'code':code,'captures':list(receipts.values()),
       'limits':['Full resident equality ties these rows to retained original.6 despite other runtime resources receiving startup.7 updates; no.7 file is substituted.',
                 'Current/original table membership is established; later table replacement or unrelated provider overrides are not silently excluded.',
                 'Selected live AGE context construction/localSkin and selected particle quality/LOD remain unobserved. The requested contextID142/localSkin0 is an explicit profile input.',
                 'Mixed high-ID lists, avatar categories and other kind-bit combinations remain outside this ordinary low-ID subset.',
                 'Particle shader/lifetime/update/trajectory and rendering fidelity are separate from track eligibility. No application rendering/game code changed.']}
output=ROOT/'public/reference/native-projectiles/dimension-hero-admission.json'
output.write_text(json.dumps(proof,indent=2)+'\n')
print(f'{output}: native table863/112, all10 rows and source equality; context142 specialfalse, default kind11 allowed')
