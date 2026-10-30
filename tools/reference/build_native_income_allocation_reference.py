"""Named, resident-equal allocation rows. No selected mode/recipient assertion."""
import hashlib,json,struct
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
 layouts=json.loads((REF/'recovered/minion-income-layouts-expanded.json').read_text())['layouts'];offsets={}
 for t,skip in [(13536,0),(13538,1),(13541,2)]:
  l=next(l for l in layouts if l['typeDefinitionIndex']==t);p=REF/f'android-runtime/field-offsets/minion-income-{t}-fieldoffsets.bin';b=p.read_bytes();a=struct.unpack('<'+'i'*(len(b)//4),b)
  assert [a[i+skip]-8 for i in range(len(l['fields']))]==[f['offset']for f in l['fields']]
  offsets[l['name']]={'typeDefinitionIndex':t,'registeredOffsetsSha256':sha(p),'fields':{f['name']:f['offset']for f in l['fields']}}
 sources=[];rows=[]
 for tid,key,stride in [(159,'697ba4fe1b1d5a25',392),(160,'46ea6092546b3a12',24)]:
  p=REF/f'volume-0/{key}.bin';b=p.read_bytes();resident=REF/f'android-runtime/field-offsets/minion-income-table{tid}-resident.bin';assert b==resident.read_bytes();count=struct.unpack_from('<I',b,24)[0];sources.append({'nativeTableId':tid,'sourceKey':key,'sha256':sha(p),'recordSize':stride,'recordCount':count,'nativeNamedLoaderRva':hex(0x53fb37c if tid==159 else 0x53fb40c)})
  if tid!=159:continue
  for i in range(count):
   start=152+i*stride;id,soul,target,income=struct.unpack_from('<IIHH',b,start);rule={'sourceRowIndex':i,'dwID':id,'dwSoulID':soul,'wTargetType':target,'wIncomeType':income,'iCanAllocRange':struct.unpack_from('<i',b,start+12)[0],'iCanAllocBloodRate':struct.unpack_from('<i',b,start+16)[0],'IncomeChangeRate':list(struct.unpack_from('<5i',b,start+20)),'iComputerChangeRate':struct.unpack_from('<i',b,start+384)[0],'bUseOneHunterOneAidRule':b[start+388],'attackRules':[]}
   for k in range(4):
    s=start+40+84*k;sub={'bAttakerType':b[s],'members':[]}
    for n in range(5):
     m=s+4+n*16;choose,divide,radius,rate,dead=struct.unpack_from('<HHiiB',b,m);sub['members'].append({'wMemberChooseType':choose,'wDivideType':divide,'iRangeRadius':radius,'iIncomeRate':rate,'bDeadAddIncome':dead})
    rule['attackRules'].append(sub)
   rows.append(rule)
 captures=[]
 for name in ['minion-income-rule-select','minion-income-recipient-select','minion-income-share-calc','minion-income-share-policy','minion-reward-distribution']:
  p=REF/f'android-runtime/field-offsets/{name}.bin';r=json.loads(p.with_suffix('.bin.json').read_text());assert len(p.read_bytes())==r['length'] and sha(p)==r['sha256'];captures.append({'name':name,'address':r['address'],'length':r['length'],'sha256':r['sha256']})
 out={'captures':captures,'schemaVersion':1,'sourceVersion':'official Android APK12.1.1.6','sources':sources,'enums':json.loads((REF/'recovered/minion-income-enums.json').read_text()),'enumAuthority':{'metadataSha256':sha(REF/'recovered/global-metadata-o0.dat'),'source':'Exact metadata field defaults decoded by retained recovered/decode_income_enums.py; enum names are not alone recipient eligibility proof.'},'registeredOffsets':offsets,'rows':rows,'sourceConsumers':{'initializerRva':'0x2b2bf6c','filter':'row+4 dwSoulID compared with incomingw2; row wIncomeType/TargetType index selection. Selected incoming expAllocID is not yet bound.','attackSelectorRva':'0x2b2be58','selector':'row+40+84*inputIndex, accepted when bAttakerType==1 or source-derived attacker category matches; otherwise null.','recipientDispatchRva':'0x2ce09e4','dispatch':'For up to5 members until wMemberChooseType0, calls recipient selector0x2df0518 with member type and raw rule.','shareCalculationRva':'0x2cdd8e8','share':'Uses selected recipient count, IncomeChangeRate[min(count,5)-1], wDivideType and iIncomeRate. wDivideType3 forces changeRate10000; wDivideType1 divides an intermediate amount by count. Remaining per-recipient modifiers and award setter remain open.'},'limits':['All214 rules retained; no dwSoulID row set chosen from a guessed/default mode.','Exact member/divide enum names and values are retained; recipient-selector semantics and incoming mode configuration remain separate. Numerical radii do not establish world-unit conversion.','No final last-hit or nearby share formula is claimed; reward getter amounts remain separate.','Only table159/160 full equality with retained6 is asserted; live auto-patch assets may differ elsewhere.']}
 (ROOT/'public/reference/native-entities/income-allocation-reference.json').write_text(json.dumps(out,indent=2)+'\n');print(len(rows),'rows; registered offset/equality assertions passed')
if __name__=='__main__':main()
