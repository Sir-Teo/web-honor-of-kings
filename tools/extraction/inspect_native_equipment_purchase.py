#!/usr/bin/env python3
"""Retain passive/source-bound equipment purchase traces; never invoke target code."""
import argparse,hashlib,json,struct
from pathlib import Path
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
from elftools.elf.elffile import ELFFile
p=argparse.ArgumentParser();p.add_argument('reference',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
r=a.reference/'recovered';bias=0x72faec6000;md=Cs(CS_ARCH_ARM64,CS_MODE_ARM)
def sha(raw):return hashlib.sha256(raw).hexdigest()
def asm(data,address):return [{'rva':hex(i.address),'bytes':i.bytes.hex(),'operation':i.mnemonic+' '+i.op_str}for i in md.disasm(data,address)]
def capture(name,expected_rva=None):
    path=r/(name+'.bin');data=path.read_bytes();receipt=json.loads(path.with_suffix('.bin.json').read_text())
    assert len(data)==receipt['length']and sha(data)==receipt['sha256']
    if expected_rva is not None:assert int(receipt['address'],16)-bias==expected_rva
    return {'path':str(path),'sha256':sha(data),'receipt':receipt,**({'instructions':asm(data,expected_rva)}if expected_rva is not None else{})},data
captures={};bytes_by_name={}
for name,va in [('equipment-status-command151-entry',None),('equipment-status-handler-body-pointer',None),
                ('equipment-status-handler-live',0x3e9557c),('equipment-status-handler-live-tail',0x3e9577c),
                ('equipment-component-function-slots-correct',None),('equipment-price-getter-live',0x36bd86c),
                ('equipment-class-descriptor-extended',None),('equipment-class-descriptor-vtable',None),
                ('equipment-class-factory-live',0x3c53820),('equipment-placement-constructor-live',0x39ba038),
                ('equipment-initializer-member-pair',None),('equipment-recipe-price-live',0x36c5dd8),
                ('equipment-recipe-price-body-live',0x36c5cd0),('equipment-can-buy-live',0x36bbfb8),
                ('equipment-can-buy-normal-entry',0x36c5790),('equipment-can-buy-normal-body',0x36c5234),
                ('equipment-can-buy-rule-helpers',0x36c4d10),('equipment-config-lookup-live',0x41252d0),
                ('equipment-max-own-limit-live',0x36c5b50)]:
    captures[name],bytes_by_name[name]=capture(name,va)
entry=struct.unpack('<2Q',bytes_by_name['equipment-status-command151-entry']);assert entry==(bias+0x3ebe680,0x100)
assert struct.unpack('<Q',bytes_by_name['equipment-status-handler-body-pointer'])[0]==bias+0x3e9557c
assert struct.unpack('<2Q',bytes_by_name['equipment-initializer-member-pair'])==(bias+0x3a6b4f8,0)
sources={};static={};relocations={}
for library,ranges in [('il2cpp',[(0x4dedfc8,28)]),('GameCore',[(0x3ebe680,12),(0x3ebe5a0,224),
        (0x39b9f80,100),(0x3a6b4f8,12),(0x3a6b4e4,20),(0x36ca540,4),(0x36ca1b4,72),
        (0x431dd68,104),(0x431eb14,24),(0x431e5f8,32),(0x43209cc,368)])]:
    path=r/('lib'+library+'-valid.so');sources[library]={'path':str(path),'sha256':sha(path.read_bytes())}
    with path.open('rb')as stream:
        e=ELFFile(stream)
        if library=='GameCore':relocations={x['r_offset']:x['r_addend']for s in e.iter_sections()if s['sh_type']=='SHT_RELA'for x in s.iter_relocations()}
        for va,length in ranges:
            sec=next(s for s in e.iter_sections()if s['sh_type']!='SHT_NOBITS'and s['sh_addr']<=va and va+length<=s['sh_addr']+s['sh_size'])
            data=sec.data()[va-sec['sh_addr']:va-sec['sh_addr']+length];static[library+':'+hex(va)]={'bytesSha256':sha(data),'instructions':asm(data,va)}
slots=[0x4bbfe90,0x4bbe3a8,0x4b387c8,0x4b38888,0x4b38ee8,0x4b38f58,0x4b38f68,
       0x4b6c200,0x4b74eb8,0x49f9f40,0x48bf120,0x48bf128,0x49994b8,0x4beef38,0x49993e8,0x4beedc8,0x4b387e8,0x4b38f28,0x4bef3e8]
bindings={hex(slot):hex(relocations[slot])for slot in slots}
assert relocations[0x48bf128]==0x36c5dd8 and relocations[0x4b38f58]==0x36c5cd0
assert relocations[0x49994b8]==0x431eb20 and relocations[0x4beef38]==0x431eb14
meta=(r/'global-metadata-o0.dat').read_bytes();so,_=struct.unpack_from('<II',meta,24);fo,_=struct.unpack_from('<II',meta,96)
fd,fdn=struct.unpack_from('<II',meta,64);pool,_=struct.unpack_from('<II',meta,72);constants=[]
for off in range(fd,fd+fdn,12):
    field,kind,index=struct.unpack_from('<iii',meta,off)
    if 251566<=field<=251572:
        ni=struct.unpack_from('<I',meta,fo+field*12)[0];name=meta[so+ni:meta.index(0,so+ni)].decode();encoded=meta[pool+index]
        assert encoded<128 and encoded%2==0
        constants.append({'name':name,'value':encoded//2,'fieldIndex':field,'constantOffset':pool+index,'encodedHex':f'{encoded:02x}'})
report={'schemaVersion':1,'authority':'Exact source instructions plus passive existing-process bytes; no target calls or purchases',
    'metadataSha256':sha(meta),'sources':sources,'captures':captures,'staticProcedures':static,'actualSourceRelocationBindings':bindings,
    'equipmentTypeEnum':{'type':'CoreDef.enEquipType','metadataTypeIndex':30694,'constants':constants},
    'opcode':151,'handlerChain':['SGW.GetEquipStatusList0x4dede70 writes0x97','dispatch entry151→0x3ebe680','slot0x4bbfe90→0x3ebe5a0','slot0x4bbe3a8→0x3e9557c'],
    'componentFactoryChain':['EquipComponent descriptor+0x160→0x39ba038','slot0x4b6c200→0x39b9f80','memberpair0x49e2390→0x3a6b4f8','slot0x4b74eb8→0x3a6b4e4','initializer0x49f9f40→0x36ca540→0x36ca1b4','constructor writes vtable0x48beef0'],
    'maxOwnGuard':{'configVtable':'0x4999370','maxOwnSlot':'0x148','getterBody':'0x431eb14','tableOffset':526,'nativeField':'wMaxOwnCount',
        'zeroBehavior':'No max-own limit violation; helper0x36c5134 branches to returnfalse when low16limit==0.',
        'nonzeroBehavior':'Count>=limit is a violation; compare/cset hs at0x36c5b9c/0x36c5ba4.',
        'countSelection':'bImmediatelyUse!=0 selects boughtCount; otherwise ownedCount. Virtual+0x78 body0x431e5f8 reads rawoffset489.',
        'qualification':'Other mutex, mode, hero, capacity, stock, currency and special-case checks remain separate.'},
    'recipeDeduction':{'priceEntry':'0x36bd86c','virtualSlot':'0x238','virtualEntry':'0x36c5dd8','actualBody':'0x36c5cd0',
        'recursiveHelper':'0x36c5de4','consumptionHelper':'0x43209cc',
        'observations':['Starts from item-provided price and can run price-type/special-case adjustments before standard recursion.',
                        'Iterates ordered prerequisite ushortIDs. Consumes a directly owned component when available; otherwise recurses into that component prerequisites.',
                        'Deduction helper bounds consumed count by available-minus-reserved count, subtracts unitPrice*count with msub, clamps negative price to0, decrements scratch counts and records consumed entries.',
                        'The repeated IDs in a recipe therefore share decreasing scratch availability rather than unlimited membership credit.'],
        'limits':['The source of every inventory unitPrice, special-case modifiers and actual purchase execution/validation still need complete interpretation.',
                  'A base-price preview using this structure must remain qualified; this report does not establish all actor/server purchase rules.']},
    'limits':['Current native battle root is null at legal gate; no actor purchase context was observed.',
              'Exact authored scene does not identify its active LevelConfigData/GamePlaySetting row.',
              'ActorProperty application/stacking and passive/active item execution remain separate from description display units.',
              'Pointer addresses depend on retained PID/lifetime; passive reads were not atomic.']}
a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({'output':str(a.output),'captures':len(captures),'maxOwnZeroMeansNoLimit':True,'opcode':151}))
