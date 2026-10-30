"""Additive current default-grid row admission; passive capture + original selector."""
import hashlib,json,struct
from pathlib import Path
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
from elftools.elf.elffile import ELFFile
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');BASE=REF/'recovered/arthur-solo'
def source(a,n):
 with (REF/'recovered/gamecore-live-executable/libGameCore-live-code.so').open('rb') as f:
  e=ELFFile(f);seg=next(s for s in e.iter_segments() if s['p_type']=='PT_LOAD' and s['p_vaddr']<=a<a+n<=s['p_vaddr']+s['p_filesz']);f.seek(seg['p_offset']+a-seg['p_vaddr']);return f.read(n)
sha=lambda b:hashlib.sha256(b).hexdigest()
names=['current-income-alloc-header-1029-hr','current-income-alloc-default-refs-1029-hs','current-income-alloc-fullrows-1029-ht'];caps=[];summaries=[]
for name in names:
 p=BASE/name;b=(p/'summary.json').read_bytes();s=json.loads(b);pt=(p/'pt-load-addendum.json').read_bytes();assert s['stableUsedBytes']and s['usedMappingsEqual']and not s['changedRanges'];assert s['frame5c']==428 and s['logical80']==28248 and not s['frameRunning48']
 for r in s['receipts']:
  x=(p/(r['name']+'.bin')).read_bytes();assert len(x)==r['length']and sha(x)==r['sha256']
 caps.append(dict(directory=str(p),summarySha256=sha(b),ptLoadSha256=sha(pt),stableUsedBytes=True,usedMappingsEqual=True,wholeMapsEqual=s['mapsEqual'],pid=s['pid'],root=s['root'],host=s['host'],hostGeneration=s['hostGeneration'],frame=428,logicalMs=28248,paused=True));summaries.append(s)
for c in caps[1:]:
 p=Path(c['directory'])/'scope-addendum.json';b=p.read_bytes();c['scopeAddendum']={'path':str(p),'sha256':sha(b),'receipt':json.loads(b)}
assert len({(c['root'],c['host'],c['hostGeneration'])for c in caps})==1
h=summaries[1]['incomeAllocationPhase1'];grid=h['phase2DefaultGridHeaders'];assert h['classGetterAdmitted']and h['selector570']==0 and h['manager']['virtual18RVA']=='0x2b2b520'and h['mapHeader550']['count']==0
assert grid['selectorCellRVA']=='0x4ab8190'and grid['actualSelectorRVA']=='0x2b2c480'
selector=source(0x2b2c480,0x90);p=BASE/names[1];assert selector==(p/'IncomeAlloc-current-selector-source.bin').read_bytes()==(p/'IncomeAlloc-current-selector-source-end.bin').read_bytes()
table=Path(grid['sourceTablePath']).read_bytes();assert sha(table)==grid['sourceTableSHA256']
rows=[]
for ref in grid['references']:
 id=ref['rowID'];p=BASE/names[2];b=(p/f'IncomeAlloc-row-{id}-full392.bin').read_bytes();end=(p/f'IncomeAlloc-row-{id}-full392-end.bin').read_bytes();assert len(b)==392 and b==end==table[ref['sourceByteOffset']:ref['sourceByteOffset']+392]
 assert struct.unpack_from('<IIHH',b)==(id,4,ref['targetType'],ref['incomeType'])
 rows.append(dict(rowId=id,soulId=4,targetType=ref['targetType'],incomeType=ref['incomeType'],gridOffset=ref['gridOffset'],sourceRowIndex=ref['sourceRowIndex'],sourceByteOffset=ref['sourceByteOffset'],rowPointer=ref['rowPointer'],full392Sha256=sha(b),pairedEqual=True,sourceEqual=True))
assert [r['rowId']for r in rows]==[402,404,419,421]
cases=[]
for row in rows:
 for unused_key in (0,123):
  u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0x2b2c000,0x1000);u.mem_write(0x2b2c480,selector);u.mem_map(0x100000,0x20000);manager=0x101000;ret=0x100000
  for reg,v in [(UC_ARM64_REG_SP,0x11f000),(UC_ARM64_REG_LR,ret),(UC_ARM64_REG_X0,manager),(UC_ARM64_REG_W1,unused_key),(UC_ARM64_REG_W2,row['incomeType']),(UC_ARM64_REG_W3,row['targetType'])]:u.reg_write(reg,v)
  u.emu_start(0x2b2c480,ret,count=100);out=u.reg_read(UC_ARM64_REG_X0);offset=out-(manager+0x10);assert offset==int(row['gridOffset'],16)
  cases.append(dict(incomeType=row['incomeType'],targetType=row['targetType'],incomingMapKey=unused_key,selector570=0,resultGridOffset=hex(offset)))
deps={}
for name in ['income-allocation-reference.json','minion-economy-level-policy.json','income-share-kernel.json']:
 p=ROOT/'public/reference/native-entities'/name;deps[str(p.relative_to(ROOT))]=sha(p.read_bytes())
manifest=BASE/names[2]/'selected-row-set-manifest.json';manifestBytes=manifest.read_bytes()
proof=dict(rowSetManifest={'path':str(manifest),'sha256':sha(manifestBytes),'orderedFullRowsSha256':sha(b''.join((BASE/names[2]/f"IncomeAlloc-row-{r['rowId']}-full392.bin").read_bytes() for r in rows))},schemaVersion=1,authority='Current source-owned allocation manager default-grid identity only; no calls/hooks/writes.',dependencies=deps,captures=caps,manager=dict(battleLogic=grid.get('battleLogic',h['battleLogic']),collectionEntry=1,pointer=grid['manager'],generation=h['manager']['generation'],classGetterRva='0x2b2b520',selectorCellRva='0x4ab8190',actualSelectorRva='0x2b2c480',selector570=0,alternateMapCount=0),source=dict(rva='0x2b2c480',length=144,sha256=sha(selector),residentEqualsOriginal=True),rows=rows,fixtures=dict(originalWholeSelector=True,calleeStubs=0,cases=cases),resolved=['At the captured paused current manager, selector570=0 selects inline defaultgrid+10, regardless incoming map key; no alternate map lookup is executed.','All four installed default-row references are generation-independent raw table references, not ActorHandles. Each complete392B row is paired-equal and source table159 equal:402/404/419/421 each dwSoulID4.','Current defaults agree with the separately prepared rule4 source profile; this is an installed-row identity observation, not an observed final award.'],limits=['Capture phases are sequential, non-atomic passive reads with paired endpoints and fresh source/PID/root/host/frame/used-mapping guards. HR whole maps differ outside used ranges; no atomic snapshot claim.','No expAllocID variable supplier/initializer history, complete normal mode equivalence or whole table159 runtime equality is asserted.','No payout, recipient selection, later modifiers, observers, award setter or actual kill distribution was executed or observed.','Other manager target/income cells and future frames remain outside this four-cell observation.'])
p=ROOT/'public/reference/native-entities/income-current-allocation.json';p.write_text(json.dumps(proof,indent=2)+'\n');print(sha(p.read_bytes()),len(cases))
