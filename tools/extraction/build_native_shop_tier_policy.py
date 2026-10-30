#!/usr/bin/env python3
"""Generate bounded native normal-shop tier layout policy; no UI changes."""
import json,hashlib,struct
from pathlib import Path
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');rec=ref/'recovered';layoutpath=root/'public/reference/native-equipment-layout/layout.json';layout=json.loads(layoutpath.read_text());prefix='Form_Battle_Equip/Center/Panel_Main/Panel_EquipItemSimple/ScrollRect/Panel_ItemContentSimple';nodes={n['path']:n for n in layout['nodes']}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def selected(path):
 n=nodes[path];return {'path':path,'source':n['source'],'rect':n['rect'],'sourceLocalSize':n['referenceBounds']['unscaledLocalSize']}
groups=[]
for i in range(5):
 p=prefix+'/Panel_ItemList'+str(i);n=nodes[p+'/List'];listdata=next(c for c in n['components']if c['script']=='CUIListScript');assert listdata['data']['m_listType']==2 and listdata['data']['m_elementSpacing']=={'x':0.,'y':6.}and listdata['data']['m_elementLayoutOffset']==0 and not listdata['data']['m_useFixedGridSize'];groups.append({'index':i,'group':selected(p),'list':selected(p+'/List'),'titleImage':selected(p+'/TitleImage'),'titleText':selected(p+'/TitleImage/TitleText'),'template':selected(p+'/List/ScrollRect/Content/ListElement_Template'),'listComponent':listdata})
assert all(x['template']['sourceLocalSize']=={'x':94.,'y':92.}for x in groups)
meta=(rec/'global-metadata-o0.dat').read_bytes();lo,ll=struct.unpack_from('<II',meta,8);ld,lds=struct.unpack_from('<II',meta,16);literals=[]
for i,usage in enumerate(struct.unpack('<7Q',(rec/'shop-tier-title-slots.bin').read_bytes())):
 assert usage>>29==5;index=(usage&0x1fffffff)>>1;size,off=struct.unpack_from('<II',meta,lo+8*index);literals.append({'slotRva':hex(0xf297db8+8*i),'encodedUsage':hex(usage),'literalIndex':index,'value':meta[ld+off:ld+off+size].decode()})
titlepath=root/'public/reference/native-equipment-layout/tier-title-localization.json';titleledger=json.loads(titlepath.read_text());titleentries={e['key']:e for e in titleledger['entries']};languagepath=Path(titleledger['source']['file']);assert sha(languagepath)==titleledger['source']['sha256'];language=languagepath.read_bytes()
for key,entry in titleentries.items():
 h=0
 for code in struct.unpack('<'+'H'*(len(key.encode('utf-16-le'))//2),key.encode('utf-16-le')):h=(h*31+code)&0xffffffffffffffff
 assert h==int(entry['hashHex'],16);stored,offset=struct.unpack_from('<QI',language,entry['indexByteOffset']);assert stored==h and offset==entry['textByteOffset'];assert language[offset:language.index(0,offset)].decode()==entry['text']
assert [literals[i]['value']for i in [0,6,3]]==['Equip_Title_chuji','Equip_Title_zhongji','Equip_Title_gaoji'];slotdata=struct.unpack('<2Q',(rec/'shop-sort-comparator-slots.bin').read_bytes());assert [(x&0x1fffffff)>>1 for x in slotdata]==[220036,220037]
policy={'schemaVersion':1,'authority':'Retained serialized normal-shop geometry, metadata literal/method slots and shipped ARM64 consumers; no shop instance mutation.','sourceLayoutSha256':sha(layoutpath),'sourceProfileSha256':sha(root/'public/reference/native-equipment/profile.json'),'content':selected(prefix),'sourceGroups':groups,'regularCategory':{'values':'nonzero usage/category; recommendation0 separate','panelIndices':[0,1,2],'tierField':'bLevel','tierIndexFormula':'bLevel-1','membership':'Utility.CheckMask(wUsageMask,category)','packedSortValue':'wID | (bShowID << 16)','showIdComparator':{'rva':'0x62ff36c','methodIndex':220036,'encodedMethodUsage':hex(slotdata[0]),'rule':'Compare byte16 of packed values ascending; equal bytes return1 (not0)','tieOrder':'Native sort algorithm order for equal bShowID remains unproved; no price/ID tie-break is invented.'},'recommendationComparator':{'rva':'0x62ff3bc','methodIndex':220037,'rule':'Compare dwShowPriority ascending, missing rows0; equal return1','boundary':'Separate recommendation lists, not ordinary per-tier comparator'},'titles':[{'index':i,'key':literals[n]['value'],'english':titleentries[literals[n]['value']]['text'],'localization':titleentries[literals[n]['value']]}for i,n in enumerate([0,6,3])],'aidCategoryOverride':{'category':7,'whenSecondArgumentNonzero':True,'keys':['Equip_Title_chuji','Equip_Title_gaoji','Equip_Title_fumo'],'titles':[{'key':key,'english':titleentries[key]['text'],'localization':titleentries[key]}for key in ['Equip_Title_chuji','Equip_Title_gaoji','Equip_Title_fumo']],'conditionQualification':'Native second argument reads static field0 from class slot0xf190500; semantic name/current value unresolved. No unconditional Aid override helper.'}},'layout':{'listType':2,'elementWidth':94,'elementHeight':92,'spacingX':0,'spacingY':6,'initialLayoutOffset':0,'groupLeft':166,'groupRight':0,'listLeftWithinGroup':0,'listRightWithinGroup':83,'listWidthFormula':'contentWidth-249','groupTopFormula':'sum previous active group content heights','groupGap':0,'hideEmptyGroups':True,'contentTailPadding':20,'columnsFormula':'max(1,floor((listWidth+spacingX)/(integerElementWidth+spacingX)))','nonemptyHeightFormula':'ceil(count/columns)*92 + (ceil(count/columns)-1)*6','emptyHeight':0,'minimumNonemptyHeight':92,'gridElementCenterFormula':'(47 + column*94, -46 - row*98) in content top-left coordinates','contentMinHeight':'No independent fixed per-tier minimum proved; positive-count first row gives92. Empty group is hidden.','qualification':'Normal source VerticalGrid2, fixedGridfalse, layoutOffset0; integer-truncated element extents. Runtime content width is an input, not fixed7columns.'},'titleLocalizationSource':{'url':'/reference/native-equipment-layout/tier-title-localization.json','sha256':sha(titlepath),'source':titleledger['source'],'hashRule':titleledger['hashRule']},'literalSlots':literals,'sourceCodeFiles':[{'path':str(rec/n),'sha256':sha(rec/n)}for n in ['shop-grouping-code-annotated.json','shop-list-grid-code-annotated.json','shop-tier-extra-code.json']],'receipts':[str(rec/n)for n in ['shop-tier-title-slots.bin.json','shop-sort-comparator-slots.bin.json']],'limits':['Caller supplies already-admitted category rows; actor/map-specific battle filtering and recommendation population remain separate.','Equal-showID final native ordering is unproved; JavaScript Array.sort evaluates exact comparator but its tie behavior need not match the native sorting algorithm.','English tier labels are exact native localization records; authored初级 on all5 panels remains initialization rather than actual dynamic labels.','Special Aid title override and recommendation panels3/4 are retained as boundaries, not silently treated as ordinary3tiers.']}
report=root/'public/reference/native-equipment-layout/tier-policy.json';report.write_text(json.dumps(policy,indent=2,ensure_ascii=False)+'\n');small={k:policy[k]for k in ['authority','sourceLayoutSha256','sourceProfileSha256','regularCategory','layout','titleLocalizationSource','limits']};small['proofUrl']='/reference/native-equipment-layout/tier-policy.json';small['proofSha256']=sha(report)
module='''// Generated by tools/extraction/build_native_shop_tier_policy.py. No purchase eligibility implied.
export const nativeShopTierPolicy = POLICY as const;
export interface NativeShopTierRow { id: number; raw: Record<string, number> }
export function nativeShopTierIndex(row: NativeShopTierRow): number {
  const level = row.raw.bLevel;
  if (!Number.isInteger(level) || level < 1 || level > 3) throw new Error('Ordinary native shop tier requires bLevel1..3');
  return level - 1;
}
/** Exact native comparison, including its nonzero equal-key result. */
export function nativeShopShowIdCompare(a: NativeShopTierRow, b: NativeShopTierRow): number {
  const x = a.raw.bShowID & 255, y = b.raw.bShowID & 255;
  return x === y ? 1 : x < y ? -1 : 1;
}
/** Native comparator; equal-showID Array.sort order is explicitly not native-sort parity. */
export function sortNativeShopTier<T extends NativeShopTierRow>(rows: readonly T[]): T[] {
  return [...rows].sort(nativeShopShowIdCompare);
}
/** Input rows have already passed the caller's native category/admission boundary. */
export function groupNativeShopTiers<T extends NativeShopTierRow>(rows: readonly T[]): T[][] {
  const groups: T[][] = [[], [], []];
  for (const row of rows) groups[nativeShopTierIndex(row)].push(row);
  return groups.map(sortNativeShopTier);
}
export function layoutNativeShopTiers(counts: readonly number[], contentWidth: number) {
  if (counts.length !== 3 || counts.some(n => !Number.isInteger(n) || n < 0) || !Number.isFinite(contentWidth) || contentWidth <= 249) throw new Error('Invalid native tier counts/content width');
  const listWidth = contentWidth - 249, columns = Math.max(1, Math.floor(listWidth / 94));
  let top = 0;
  const groups = counts.map((count, index) => {
    const rows = Math.ceil(count / columns), height = rows ? rows * 92 + (rows - 1) * 6 : 0;
    const result = {index, count, visible: count > 0, top, anchoredY: -top, height, groupLeft: 166, groupWidth: contentWidth - 166, listLeft: 166, listWidth, columns, rows};
    top += height;
    return result;
  });
  return {groups, contentHeight: top + 20, columns};
}
'''.replace('POLICY',json.dumps(small,indent=2,ensure_ascii=False));(root/'src/native-shop-tier-policy.ts').write_text(module);print('groups',len(groups),'source width',policy['content']['sourceLocalSize']['x'])
