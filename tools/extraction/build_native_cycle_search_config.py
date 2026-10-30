"""Pin every selected base/alternate basic search field from original named table62."""
import json,struct,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sha=lambda b:hashlib.sha256(b).hexdigest()
p=ROOT/'public/reference/native-combat/attack-metric-profile.json';pr=p.read_bytes();profile=json.loads(pr);source=profile['skillSource'];b=(REF/'volume-0'/f"{source['key']}.bin").read_bytes();assert sha(b)==source['sha256']=='e55b7b39614455c4f30475a6f739241fadf25879e26bffbb316d1ac0777e8a33';stride=source['recordSize'];header=152
count=struct.unpack_from('<I',b,24)[0];assert stride==1088 and header+count*stride<=len(b);assert source['fieldOffsets']['iMaxAttackDistance']==0xf4 and source['fieldOffsets']['iGreaterAttackDistance']==0xf8
selected={14200,14201,14202,16600,16601,16900,16901};rows=[];export={}
for index in range(count):
 off=header+index*stride;row=b[off:off+stride];cid=struct.unpack_from('<i',row)[0]
 if cid not in selected:continue
 values={name:(row[o]if name.startswith('b')else struct.unpack_from('<i',row,o)[0])for name,o in source['fieldOffsets'].items()};rows.append({'skillId':cid,'sourceRowIndex':index,'sourceByteOffset':off,'rowSha256':sha(row),'rowHex':row.hex(),'fields':values});export[cid]={'configuredSearchRangeRaw':values['iMaxAttackDistance'],'greaterAttackDistanceRaw':values['iGreaterAttackDistance']}
assert set(export)==selected
for ids,expected in[([14200,14201,14202],(6500,8500)),([16600,16601],(2800,4000)),([16900,16901],(8250,9450))]:
 assert all(tuple(export[k].values())==expected for k in ids)
proof={'schemaVersion':1,'scope':'Original configured search/greaterrange fields for selected ordinary base/alternate basic skillrows; no effective extension/execution gate claim','sourceVersion':'12.1.1.6','dependency':{'path':str(p.relative_to(ROOT)),'sha256':sha(pr)},'sourceTable':{'nativeTableId':62,'key':source['key'],'sha256':sha(b),'headerBytes':header,'recordSize':stride,'recordCount':count,'fieldOffsets':source['fieldOffsets'],'registeredOffsetsSha256':source['registeredOffsetsSha256'],'residentEqualityLedger':source['nativeTable62EqualityLedger']},'rows':rows,'configured':export,'limits':['These are actualrowfields for eachalternate, notborrowedbasevalues.','Currentdynamicconfig/slotrangeextension andfallback request routesremainseparate.','GreaterAttackDistance isretainedasitsownfield; itisnotusedassearchrangeorclaimedattack-startdistance.','Cycle-selection itselfisprovedbyseparatebasic-attack-cycleledger; thisprofiledoesnotchoosecurrentactiveID.']}
out=ROOT/'public/reference/native-combat/cycle-search-config.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes())
ts='// Generated original configured values; effective extensions and attack execution remain separate.\nexport const NATIVE_CYCLE_SEARCH_CONFIG_PROOF = '+json.dumps({'url':'/reference/native-combat/cycle-search-config.json','sha256':digest},indent=2)+' as const;\nexport const NATIVE_CYCLE_BASIC_ATTACK_SEARCH_CONFIG: Readonly<Record<number, {configuredSearchRangeRaw:number;greaterAttackDistanceRaw:number}>> = '+json.dumps(export,indent=2)+';\n';(ROOT/'src/native-cycle-search-config.ts').write_text(ts);print(json.dumps({'path':str(out),'sha256':digest,'rows':len(rows),'configured':export}))
