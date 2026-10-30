#!/usr/bin/env python3
"""Recovery addendum scalar scene admission; historical mesh/proofs stay untouched."""
from pathlib import Path
import hashlib,json
ROOT=Path(__file__).resolve().parents[2];P=Path('/Users/teodev/Developer/hok-reference/recovered/angela-passive-mark');pre='solo-multimesh-admission-1028-m-';sp=P/(pre+'summary.json');j=json.loads(sp.read_text());sha=lambda b:hashlib.sha256(b).hexdigest()
assert j['navigationDc']==0 and j['navArrayCount74']==0 and [r['key']for r in j['rows']]==[0,5,6,13,14]
receipts=[]
for rp in sorted(P.glob(pre+'*.bin.json')):
 r=json.loads(rp.read_text());b=Path(r['output']).read_bytes();assert len(b)==r['length']and sha(b)==r['sha256'];receipts.append([rp.name,r['sha256']])
for r in j['rows']:
 b=(P/(pre+f'mesh{r["key"]}-head.bin')).read_bytes();e=(P/(pre+f'mesh{r["key"]}-head-end.bin')).read_bytes();assert b[:8]==e[:8]and b[12:]==e[12:]
 if r['key']in [0,5,6]:
  assert r['transform']['flagB9']==0 and r['transform']['functions']=={'0xb8':'0x389b424','0xc0':'0x389b534'}
  b=(P/(pre+f'mesh{r["key"]}-transform.bin')).read_bytes();e=(P/(pre+f'mesh{r["key"]}-transform-end.bin')).read_bytes();assert b[:8]==e[:8]and b[12:]==e[12:]
historical=Path('/Users/teodev/Developer/hok-reference/recovered/native-navigation/solo-primary-nodes-1028-k-b-mesh-head.bin').read_bytes();current=(P/(pre+'mesh0-head.bin')).read_bytes();assert historical==current[:len(historical)]
rows=[{k:r[k]for k in ['key','frame','localFlag','enabled','validForAll','priority204','bounds']}|{'identityTransform':r['transform']is not None and r['transform']['flagB9']==0}for r in j['rows']]
scene={'historicalCacheSha256':sha((ROOT/'public/reference/native-navigation/solo-primary-native-cache.json').read_bytes()),'frame':0,'regionMask':0,'includeMask':129,'navigationDc':0,'arenaAbsLimitRaw':100000,'candidateOrder':[0,5,6],'excludedByRegionMask':[13,14],'rows':rows,'historicalKey0HeaderStillByteEqual':True,'privateHeaderSummarySha256':sha(sp.read_bytes()),'receiptCount':len(receipts),'orderedReceiptDigestsSha256':sha(json.dumps(receipts,separators=(',',':')).encode())}
p=ROOT/'src/native-navigation-recovery-profile.ts';p.write_text('// Generated recovery addendum; historical fixed-mesh profile remains unchanged.\nexport const NATIVE_NAV_RECOVERY_SCENE='+json.dumps(scene,separators=(',',':'))+' as const;\n');print(sha(p.read_bytes()),p.stat().st_size)
