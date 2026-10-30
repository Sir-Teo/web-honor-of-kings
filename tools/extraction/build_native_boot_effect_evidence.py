#!/usr/bin/env python3
"""Validate retained source/registered offsets/passive code; export bounded boots proof.
No target execution or runtime reads. Run with the reference venv (Capstone).
"""
import argparse, hashlib, json, struct
from pathlib import Path
from capstone import Cs, CS_ARCH_ARM64, CS_MODE_ARM
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,required=True);p.add_argument('--output',type=Path,default=Path('public/reference/native-equipment/boot-effects.json'));a=p.parse_args()
r=a.reference/'android-runtime';base=0x72faec6000;md=Cs(CS_ARCH_ARM64,CS_MODE_ARM)
def sha(b):return hashlib.sha256(b).hexdigest()
def capture(name):
 f=r/(name+'.bin');b=f.read_bytes();j=json.loads(f.with_suffix('.bin.json').read_text());assert sha(b)==j['sha256'];return b,j
source=a.reference/'volume-0/d87f9dff4a929959.bin';raw=source.read_bytes();expected='7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052';assert sha(raw)==expected
manifest=json.loads((r/'boot-table79-chunks/manifest.json').read_text());resident=bytearray()
for c in manifest['chunks']:
 f=Path(c['capture']);b=f.read_bytes();j=json.loads(f.with_suffix('.bin.json').read_text());assert len(b)==c['length'] and sha(b)==j['sha256'];assert len(resident)==c['offset'];resident.extend(b)
assert bytes(resident)==raw
layout=json.loads((a.reference/'recovered/boot-effect-layout.json').read_text());fields=layout['layouts'][0]['fields'];offs=struct.unpack('<101i',capture('boot-skillcombine-field-offsets')[0]);assert all(offs[i+3]-f['offset']==8 for i,f in enumerate(fields))
assert struct.unpack('<8i',capture('boot-nested-13282-offsets')[0])==(0,0,0,8,12,16,92,168)
assert struct.unpack('<i',capture('boot-nested-13218-offsets')[0])==(8,)
table=json.loads((a.reference/'recovered/boot-effect-rows.json').read_text())['ResSkillCombineCfgInfo'];wanted={914110,914210,914220,914230,914240,914250,914260};combines={}
for i,row in enumerate(table['rows']):
 if row['iCfgID'] not in wanted:continue
 f=row['astSkillFuncInfo_bytes']['elements'][0];params=[n['iParam']for n in f['astSkillFuncParam_bytes']['elements']];growth=[n['iParam']for n in f['astSkillFuncGroup_bytes']['elements']];extras=[n['iParam']for n in f['astSkillFuncExtraParam_bytes']['elements']]
 assert f['nSkillFuncType']==6 and params[0]==0 and not any(params[2:]) and not any(growth+extras)
 assert all(q['nSkillFuncType']==-1 for q in row['astSkillFuncInfo_bytes']['elements'][1:])
 combines[row['iCfgID']]={'sourceRow':i,'prefab':row['strIdPrefab']['text'],'durationRaw':row['iDuration'],'overlayMax':row['iOverlayMax'],'functionType':6,'propertyType':15,'parameters':params,'growthParameters':growth,'extraParameters':extras,'flatMovementRaw':params[1]}
profilePath=Path('public/reference/native-equipment/profile.json');profileRaw=profilePath.read_bytes();profile=json.loads(profileRaw);boots=[]
for item in profile['rows']:
 for effect in item['effects']['nonzeroElements']:
  v=effect['value'];cid=v['dwID']
  if cid in combines:
   assert v['wUniquePassiveGroup']==1411
   boots.append({'id':item['id'],'name':item['name'],'buyPriceRaw':item['buyPriceRaw'],'effectCombineId':cid,'uniqueGroup':1411,'flatMovementRaw':combines[cid]['flatMovementRaw'],'sourceEquipRow':item['sourceRow'],'combine':combines[cid]})
assert len(boots)==7
out={'schemaVersion':1,'authority':'Exact resident named table79 byte equality, registered relative field offsets, passive native ARM64 callback and consumer decoding','codeVersion':'12.1.1.6','resourceQualification':'Runtime may contain startup-merged12.1.1.7 diff; these table79 bytes equal retained source exactly.','sourceTable':{'nativeTableId':79,'key':source.stem,'sha256':expected,'bytes':len(raw),'recordCount':13612,'recordSize':1048,'fullResidentEquality':True,'chunkManifest':str(r/'boot-table79-chunks/manifest.json')},'equipmentProfileSha256':sha(profileRaw),'registeredLayout':{'typeDefinitionIndex':13309,'allActualFields':len(fields),'registeredMinusCandidate':8,'nestedSkillFuncType':13282,'nestedIntParamType':13218},'boots':boots,'codeRanges':[],'dataCaptures':[]}
ranges=[('boot-movespeed-handler',None,None),('boot-movespeed-handler-tail',0x430fd20,0x430fd80),('boot-generic-property-handler',None,None),('boot-property-amount',None,None),('boot-function-param',None,None),('boot-param-growth-body',0x2eacb94,0x2eacbf8),('boot-property-flat-add',None,None),('boot-property-flat-remove',None,None),('boot-equipment-component-code',0x36c07e0,0x36c0880),('boot-equipment-component-code',0x36c2c88,0x36c331c),('boot-equip-enable-body',0x36c331c,0x36c3494),('boot-equip-disable-body',0x36c34c0,0x36c3704),('boot-equip-config-getters',0x431e6e8,0x431e710),('boot-equip-config-getters',0x431e800,0x431e894),('boot-equip-group-sort',None,None),('boot-equip-group-sort-small',None,None),('boot-equip-group-comparator',0x40d4718,0x40d47d0),('boot-equip-group-secondary-body',0x352e6dc,0x352e6f0)]
ins={}
for name,lo,hi in ranges:
 b,j=capture(name);start=int(j['address'],16)-base;lo=start if lo is None else lo;hi=start+len(b)if hi is None else hi;assert start<=lo<hi<=start+len(b)
 decoded=[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in md.disasm(b[lo-start:hi-start],lo)];ins.update({int(i['rva'],16):(i['mnemonic'],i['operands'])for i in decoded});out['codeRanges'].append({'name':name,'start':hex(lo),'endExclusive':hex(hi),'receipt':j,'instructions':decoded})
# Pin decisive instructions so stale or incorrect captures fail closed.
for addr,want in {0x36c0820:('ldrh','w23, [x0, #0x10]'),0x36c0828:('ldr','x8, [x8, #0xa0]'),0x36c086c:('mov','w4, w23'),0x36c0870:('mov','w5, w24'),0x36c3238:('ldrh','w8, [x19, #0x20]'),0x36c32b0:('b.ne','#0x36c3274'),0x36c32bc:('ldr','x8, [x8, #0x218]'),0x36c3280:('ldr','x8, [x8, #0x220]'),0x352e6e4:('add','w9, w0, #1'),0x352e6e8:('str','w9, [x8, #0x10]'),0x2eacbf0:('mov','w0, wzr')}.items():assert ins[addr]==want,(hex(addr),ins.get(addr),want)
for name in ['boot-table79-pointer','boot-table79-object','boot-skillcombine-field-offsets','boot-nested-13282-offsets','boot-nested-13218-offsets','boot-property-delegator-method0','boot-property-method0-attribute','boot-movespeed-handler-slot','boot-generic-property-handler-slot','boot-property-amount-slot','boot-function-param-slot','boot-param-growth-slot','boot-param-growth-calculate-slot','boot-property-flat-add-slot','boot-property-flat-remove-slot','boot-equip-config-vtable','boot-equip-effect-getter-slots','boot-equip-group-priority-getter-slot','boot-equip-group-add-slot','boot-equip-apply-vtable','boot-equip-enable-slot','boot-equip-disable-slot','boot-equip-group-sort-slot','boot-equip-group-sort-small-slot','boot-equip-group-comparator-slot','boot-equip-group-secondary-slot']:
 b,j=capture(name);out['dataCaptures'].append({'name':name,'receipt':j,'hex':b.hex()})
metadata=(a.reference/'recovered/global-metadata-o0.dat').read_bytes();assert sha(metadata)=='e3603340d4eeb0bbdfa168209cc195f15937382c7811251373381d904f30b204'
so,sl=struct.unpack_from('<II',metadata,24);fo,fl=struct.unpack_from('<II',metadata,96);fd,fdl=struct.unpack_from('<II',metadata,64);do,dl=struct.unpack_from('<II',metadata,72)
def mstring(i):return metadata[so+i:metadata.index(0,so+i)].decode()
defs={struct.unpack_from('<iii',metadata,o)[0]:struct.unpack_from('<iii',metadata,o) for o in range(fd,fd+fdl,12)}
out['metadataEnums']=[]
for fi,name,value in [(102208,'RES_SKILLFUNC_TYPE_ADDMOVESPD',6),(102825,'RES_FUNCEFT_MOVESPD',15)]:
 ni,ti,token=struct.unpack_from('<IiI',metadata,fo+fi*12);assert mstring(ni)==name
 di=defs[fi][2];encoded=metadata[do+di];assert encoded<128 and encoded//2==value and encoded%2==0
 out['metadataEnums'].append({'fieldIndex':fi,'name':name,'value':value,'metadataByteOffset':do+di,'encodedByte':hex(encoded)})
managed=json.loads((a.reference/'recovered/boot-combine-managed-table-methods.json').read_text())
with Path(managed['binary']).open('rb') as f:
 for m in managed['methods']:
  f.seek(int(m['sourceFileOffset'],16));assert sha(f.read(m['byteLength']))==m['bytesSha256']
assert any('mov w0, #0x4f' in line for line in managed['methods'][0]['assembly'])
assert any('mov w2, #0x418' in line for line in managed['methods'][0]['assembly'])
out['managedTableBinding']=managed
out['findings']=[{'claim':'SkillFunc handler attribute6 dispatches ADDMOVESPD to generic property15 with add flag1. Parameter0=0 selects flat-add branch. Amount300 is added to rotated-integer property+0x58 without scaling.','rvas':['0x430f728','0x430f730','0x430fd34','0x430f17c','0x430f1a4','0x2c2f98c']},{'claim':'Parameter1 is base amount. Selected rows have zero growth/other coefficients. Growth helper returns0 for zero group coefficient; external runtime override and overlay inputs remain possible.','rvas':['0x430e710','0x2eaccdc','0x2eacb94','0x2eacbf0']},{'claim':'Effect record group is ushort+16. Equipment callback+A0 supplies raw buy price as priority, not amount.','rvas':['0x36c0820','0x36c0828','0x36c086c','0x36c0870','0x431e6e8']},{'claim':'Group0 enables all. Nonzero groups sort ascending, disable every entry except final, and enable final. Active bit+17 prevents duplicate activation; removal clears it.','rvas':['0x36c3238','0x36c325c','0x36c3280','0x36c32bc','0x36c32e8','0x36c3354','0x36c345c','0x36c34f8','0x36c36ec']},{'claim':'Comparator: for same combineID and unequal active flags, inactive precedes active. Otherwise ascending signed raw price, then ascending unsigned insertion sequence. Sequence producer returns counter then increments. Later distinct equal-price effect wins until unsigned wrap.','rvas':['0x40d4718','0x40d47a8','0x352e6dc']}]
out['limits']=['FlatMovementRaw is native MOVESPD15 property basis; UI/world conversion and property aggregation are separately traced and not asserted here.','Amount is baseline for one overlay with no nonzero runtime override; arbitrary buff inheritance/dynamic override/actor state are not exhaustively reconstructed.','The unique-group proof covers this effect-combine path; unrelated passive/active effects retain their own groups and rules.','No claim about purchase eligibility, inventory mutex, recipe replacement or all combat stats.','No target function invoked and no battle/legal-gate UI changed.']
a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({'output':str(a.output),'boots':[(b['id'],b['flatMovementRaw'])for b in boots],'validatedFields':len(fields),'sourceSha256':expected}))
