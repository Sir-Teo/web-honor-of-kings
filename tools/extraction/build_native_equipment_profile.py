#!/usr/bin/env python3
"""Bind source equipment table249 to retained passive native bytes; no mode guess."""
import argparse, hashlib, json, struct
from pathlib import Path
from elftools.elf.elffile import ELFFile
from capstone import Cs, CS_ARCH_ARM64, CS_MODE_ARM
from build_native_roster_reference import compact

p=argparse.ArgumentParser();p.add_argument('reference_root',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
root=a.reference_root;recovered=root/'recovered'
def digest(data):return hashlib.sha256(data).hexdigest()
def capture(name):
    path=recovered/(name+'.bin');data=path.read_bytes();receipt=json.loads(path.with_suffix('.bin.json').read_text())
    assert digest(data)==receipt['sha256'] and len(data)==receipt['length']
    return data,{'path':str(path),'sha256':digest(data),'receipt':receipt}
captures={};raw={}
for name in ['equipment-table-root-pointer','equipment-table-vector','equipment-table249-pointer',
             'equipment-table612-pointer','equipment-table249-object','equipment-table612-object',
             'equipment-table249-resident','equipment-icon-prefix-pointer','equipment-icon-prefix-string']:
    raw[name],captures[name]=capture(name)
key='664a018b345c3281';source=(root/'volume-0'/(key+'.bin')).read_bytes()
assert raw['equipment-table249-resident']==source
assert struct.unpack_from('<II',source,20)==(584,660)
assert struct.unpack_from('<Q',raw['equipment-table249-object'],0x30)[0]==int(captures['equipment-table249-resident']['receipt']['address'],16)
assert struct.unpack_from('<I',raw['equipment-table249-object'],0x38)[0]==len(source)
assert struct.unpack_from('<Q',raw['equipment-table612-object'],0x30)[0]==0
prefix_raw=raw['equipment-icon-prefix-string'];length=struct.unpack_from('<I',prefix_raw,8)[0]
assert length*2+12<=len(prefix_raw)
prefix=prefix_raw[12:12+length*2].decode('utf-16-le')
assert prefix=='UGUI/SystemRes/012_Battle/Sprite/BattleEquip/'
roster_path=Path('public/reference/native-roster/roster.json');roster=json.loads(roster_path.read_text());table=roster['equipmentVariants'][0]
assert table['source']['sourceKey']==key and table['source']['sourceSha256']==digest(source)
decoded_path=recovered/'tdr-decoded-candidates.json';decoded=json.loads(decoded_path.read_text())['ResEquipInBattle']
assert decoded['sourceSha256']==digest(source) and len(decoded['rows'])==660
metadata_path=recovered/'global-metadata-o0.dat';metadata=metadata_path.read_bytes()
so,sl=struct.unpack_from('<II',metadata,24);fo,fl=struct.unpack_from('<II',metadata,96)
fd,fdlen=struct.unpack_from('<II',metadata,64);constant_data,_=struct.unpack_from('<II',metadata,72)
category_enum=[]
container_constants=[]
for offset in range(fd,fd+fdlen,12):
    field_index,type_index,data_index=struct.unpack_from('<iii',metadata,offset)
    if 118153<=field_index<=118166:
        name_index=struct.unpack_from('<I',metadata,fo+field_index*12)[0]
        name=metadata[so+name_index:metadata.index(0,so+name_index)].decode()
        raw_constant=metadata[constant_data+data_index];assert raw_constant<128 and raw_constant%2==0
        category_enum.append({'name':name,'value':raw_constant//2,'fieldIndex':field_index,
                              'metadataConstantOffset':constant_data+data_index,'encodedHex':f'{raw_constant:02x}'})
    if 242051<=field_index<=242061:
        name_index=struct.unpack_from('<I',metadata,fo+field_index*12)[0]
        name=metadata[so+name_index:metadata.index(0,so+name_index)].decode()
        encoded=metadata[constant_data+data_index];assert encoded<128 and encoded%2==0
        container_constants.append({'name':name,'value':encoded//2,'fieldIndex':field_index,
                                    'metadataConstantOffset':constant_data+data_index,'encodedHex':f'{encoded:02x}'})
assert len(category_enum)==14
instructions={};libraries={};md=Cs(CS_ARCH_ARM64,CS_MODE_ARM)
for name,ranges in [('il2cpp',[(0x5400658,104),(0x5417f80,104),(0x54aaffc,16),(0x6305634,56),(0x46fb21c,312),(0x5a138d0,68),
                             (0x4afb638,88),(0x4afb76c,148),(0x42dcde0,28),(0x485f434,104),
                             (0x5e052b8,28),(0x6331718,40),(0x46fcee8,64),(0x434e59c,100),
                             (0x4860ab4,72),(0x4860f4c,100),(0x4861a58,80),(0x4861fb8,80),(0x48621f0,80),(0x4862428,160)]),
                    ('GameCore',[(0x3f3bb48,36),(0x3f3bb6c,24),(0x3f3bbc0,32)])]:
    path=recovered/('lib'+name+'-valid.so');libraries[name]={'path':str(path),'sha256':digest(path.read_bytes())}
    with path.open('rb')as stream:
        elf=ELFFile(stream)
        for address,count in ranges:
            section=next(s for s in elf.iter_sections()if s['sh_type']!='SHT_NOBITS'and s['sh_addr']<=address and address+count<=s['sh_addr']+s['sh_size'])
            data=section.data()[address-section['sh_addr']:address-section['sh_addr']+count]
            instructions[name+':'+hex(address)]=[{'address':hex(i.address),'bytes':i.bytes.hex(),'operation':i.mnemonic+' '+i.op_str}for i in md.disasm(data,address)]
rows=[]
for row,full in zip(table['rows'],decoded['rows']):
    assert row['id']==full['wID']
    def ids(field):
        text=row[field].get('text','')
        if not text:return []
        assert all(value.isdecimal()for value in text.split(',')),(row['id'],field,text)
        return [int(value)for value in text.split(',')]
    rows.append({'id':row['id'],'name':row['name'].get('text'),'buyPriceRaw':row['raw']['dwBuyPrice'],
                 'salePriceRaw':row['raw']['dwSalePrice'],'usageMaskRaw':row['raw']['wUsageMask'],
                 'invalidRaw':row['raw']['bInvalid'],'forbidInShopRaw':row['raw']['bForbidInShop'],
                 'prerequisiteIds':ids('prerequisites'),'requiredEquipIds':ids('requiredEquip'),
                 'sourceIconName':row['iconPath'].get('text'),
                 'bagSpecialIconName':full['strIdBagSpecialIcon'].get('text'),
                 'dynamicIconPath':full['strIdDynamicIconPath'].get('text'),
                 'raw':{k:v for k,v in full.items() if isinstance(v,(int,float))},
                 'description':row['description'].get('text'),'description2':row['description2'].get('text'),
                 'additionalDescription':row['additionalDescription'].get('text'),
                 'matchesDefaultCategoryListAdmission':full['bIsBelongLevel']==0 and 1<=full['bLevel']<=3 and full['bInvalid']==0 and full['bIsAttachEquip']==0,
                 'passive':compact(full['astPassiveSkill_bytes']),
                 'effects':compact(full['astEffectCombine_bytes']),
                 'active':compact(full['astActiveSkill_bytes']),
                 'normalIconLogicalPath':prefix+row['iconPath']['text'] if row['iconPath'].get('text')else None,
                 'sourceRow':row['source']['row'],'sourceByteOffset':row['source']['byteOffset']})
report={'schemaVersion':1,'authority':'Static native callsites plus exact byte equality from passive live table249 buffer',
        'sceneRequested':'BattlePVP_16_Design','defaultTable':{'nativeTableId':249,'sourceKey':key,'sha256':digest(source),
        'recordSize':584,'recordCount':660,'bytes':len(source),'fullResidentBytesEqualSource':True},
        'alternative':{'nativeHerotestTableId':612,'runtimeResourceBuffer':None,'candidate450RowKey':'7fb95793cd97c71e',
                       'candidateKeyToHerotestIdAssociation':'not yet proven'},
        'sourceRoster':{'path':str(roster_path),'sha256':digest(roster_path.read_bytes())},
        'fullDecodedSource':{'path':str(decoded_path),'sha256':digest(decoded_path.read_bytes())},
        'categoryEnum':{'type':'Assets.Scripts.GameSystem.enEquipUsage','metadataSha256':digest(metadata),'constants':category_enum},
        'containerConstants':{'type':'SGW','constants':container_constants,
            'qualification':'Protocol constants include6common,1extended common and7real slots. Active map/container selection and unlimited-mode behavior remain separate.'},
        'priceUnits':{'basePriceDisplayScale':1,'sourceMethod':'CEquipInfo.Construct','sourceRva':'0x485f478',
            'observation':'Embedded ResEquipInBattle dwBuyPrice/dwSalePrice are copied unchanged to CEquipInfo base price fields. Current battle m_buyPrice is passed unchanged to integer grouping formatter.',
            'qualification':'Base raw prices are integer display coin values. Current purchase prices may differ through native status/discount rules; no deduction formula is inferred.'},
        'statDisplayUnits':{'sourceMethod':'CEquipInfo.GetEquipPropertyValueDesc','rva':'0x4860ab4',
            'integerFields':['dwPhyAttack','dwMagicAttack','dwMagicPoint','dwMagicRecover','dwPhyDefence','dwMagicDefence','dwHealthPoint','dwHealthRecover','dwAttackIntensity'],
            'percentFields':['dwAttackSpeed','dwCriticalHit','dwHealthSteal','dwCDReduce','dwMoveSpeed','dwMgcHemophagia'],
            'percentDisplayDivisor':100,'divisionConstantFloat64Hex':'0x4059000000000000',
            'moveSpeedReadRva':'0x4862428','moveSpeedDivideRva':'0x4862484',
            'qualification':'Native equipment description display units only. ActorProperty application, percentage stacking and passive/active effects remain separate engine behavior.'},
        'defaultCategoryListAdmission':{'sourceMethod':'CEquipSystem.LoadDefaultEquipInfos','rva':'0x4afb3d4',
            'predicate':'bIsBelongLevel==0 && bLevel>=1 && bLevel<=3 && bInvalid==0 && bIsAttachEquip==0',
            'categoryMembership':'Utility.CheckMask(wUsageMask, category): (mask >> category) & 1, for category0..31',
            'qualifiedRows':sum(r['matchesDefaultCategoryListAdmission']for r in rows),
            'qualification':'Native default catalog category-list admission, not final battle/shop purchase eligibility or recommendation list.'},
        'purchaseStatusBoundary':{'type':'stEquipInBattleStatus','metadataTypeIndex':28915,
            'nativeStatusFields':['m_buyPrice','m_leftRespawnTime','m_SwitchCD','m_BuyCampCD','m_equipID','m_leftCanBuyCnt','m_OwnedCount','m_BoughtCount','m_isCanBought_bool','m_bPriorityRcmd_bool','m_noCanBuyReason'],
            'statusRequestMethod':'SGW.GetEquipStatusList','rva':'0x4dede70','statusDecoderRva':'0x4e6b9a4',
            'qualification':'Native battle purchase status carries current price/availability/counts; base table values do not establish recipe discounts or actor purchase eligibility.'},
        'iconPrefix':prefix,'libraries':libraries,'captures':captures,'instructions':instructions,'rows':rows,
        'limits':['The default equipment source table is now exact, not a price-based guess.',
                  'The requested scene has not entered gameplay; its shop category/visibility filters, runtime Lua overrides and server rules are not established. wUsageMask is a shop-category mask, not a proven mode selector.',
                  'Rows preserve all660 entries; this is not a claim that all660 are purchasable in the requested mode.',
                  'Prices are source raw values; dynamic discounts, resale and recipe deduction semantics remain separate.',
                  'Recipe lists parse the exact serialized comma-separated numeric IDs, retaining duplicate ingredients and order; purchase calculations are not reproduced.',
                  'Normal icon path construction is source-backed. Bag-special/dynamic icon selection and final Unity object/texture binding remain separate.',
                  'Live app assets updated to .7; this observed equipment buffer still equals the original .6 source exactly.',
                  'Original table field layouts have separate registered-offset validation in native-roster/field-offset-validation.json.']}
a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
print(json.dumps({'output':str(a.output),'tableId':249,'rows':len(rows),'exactSource':key}))
