"""New display-delta evidence; no writes to earlier proofs or live process."""
import argparse,json,struct
from elftools.elf.elffile import ELFFile
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha,lib
from native_display_delta_fixtures import display_delta,timestamp

def build(capture_name):
 cap=REF/'recovered/arthur-solo'/capture_name;s=json.loads((cap/'summary.json').read_text());assert s['stableUsedBytes']and s['usedMappingsEqual']
 for r in s['receipts']:
  p=cap/(r['name']+'.bin');b=p.read_bytes();assert len(b)==r['length']and sha(b)==r['sha256']
  if r['name'].startswith('source-'):
   a=int(r['name'].removeprefix('source-').removesuffix('-end'),16);assert b==data(a,len(b))
 for ob in s['displayObservations']:
  for k in ['previousReceipt','elapsedReceipt']:
   r=ob[k];b=(cap/(r['name']+'.bin')).read_bytes();assert len(b)==r['length']and sha(b)==r['sha256']
 # Named constant file belongs to this fresh collector. No encrypted-file default.
 thresholdFile=cap/'display-threshold10f3e78.bin';threshold=struct.unpack('<d',thresholdFile.read_bytes())[0]
 with lib.open('rb')as f:
  e=ELFFile(f);rs={r['r_offset']:r['r_addend']for section in e.iter_sections()if section.name=='.rela.dyn'for r in section.iter_relocations()}
 ranges=[('Whole display-delta producer',0x3e9426c,0xe0),('Display producer caller and argument forwarding',0x3f39ad0,0x6c),('Display frame run guard and world selection',0x3546958,0x90),('Display world delta then packet callback',0x3546a60,0x88),('Timestamp seconds from gettimeofday',0x4110358,0x44),('Double millisecond timestamp less initialbase',0x4110450,0x38),('Main published scale input store',0x3e93d8c,0x18)]
 for slot,target in s['dispatchSlots'].items():assert int(target,16)-int(s['bias'],16)==rs[int(slot,16)]
 code=[]
 for label,a,n in ranges:
  b=data(a,n);code.append(dict(label=label,rva=hex(a),length=n,sha256=sha(b),bytesHex=b.hex()))
 cases=[dict(previous=100,now=116.75,scale=v,override=o,fallback=16,step=66,threshold=threshold)for v in [0,0.125,0.3,0.5,0.75,1,1.25,1.5,2]for o in [False,True]]
 cases +=[dict(previous=threshold+v,now=max(1000,threshold+1000),scale=0.3,override=o,fallback=17,step=66,threshold=threshold)for v in [-1,0,1]for o in [False,True]]
 cases +=[dict(previous=100,now=100+v,scale=1,override=False,fallback=16,step=66,threshold=threshold)for v in [0,.001,.999,1,65.999,66,10000]]
 cases.append(dict(previous=0,now=1000,scale=s['displayScale'],override=bool(s['displayOverrideFlag']),fallback=s['displayFallback'],step=s['samples'][0]['step58'],threshold=threshold))
 fixtures=[display_delta(**c)for c in cases];sequences=[]
 for scale,override in [(1,False),(.3,False),(.3,True),(0,False),(1.5,False)]:
  previous=100;frames=[]
  for now in [116.75,133.5,150.25,167,183.75]:
   f=display_delta(previous,now,scale,override,16,66,threshold);frames.append(f);previous=f['previousAfter']
  sequences.append(dict(scale=scale,override=override,frames=frames))
 O=ROOT/'public/reference/native-combat'
 proof=dict(schemaVersion=1,scope='Separate native display-world delta producer; original arithmetic with fresh passive current inputs. No renderalpha or logical-to-display actor installer claim.',sourceVersion='12.1.1.6',observation=dict(privateDirectory=str(cap),summarySha256=sha((cap/'summary.json').read_bytes()),summary=s,initialThreshold=dict(rva='0x10f3e78',value=threshold,bytesHex=thresholdFile.read_bytes().hex(),sha256=sha(thresholdFile.read_bytes()))),sourceCode=code,slots={hex(a):hex(rs[a])for a in [0x4bbe210,0x4bdef68,0x4bdef38,0x4b27438,0x4bc52f0]},fixtures=fixtures,sequences=sequences,timestampFixtures=[timestamp(*v)for v in [(1000,12500,1000000),(1000,1000,999000),(1700000000,123456,1700000000000)]],dependencies=[dict(url=u,sha256=sha((ROOT/'public'/u.lstrip('/')).read_bytes()))for u in ['/reference/native-combat/frame-synchr-outer.json','/reference/native-combat/display-position.json','/reference/native-projectiles/hou-yi-lerp-phase.json']],limits=['Actual displayworld/adaptertype, actor logical→display replaytarget installer and selected LerpTransform arithmetic remain unbound. Displaydelta isnot interpolationalpha andnot Actor/AGE delta.', 'Current passive scale/override/previous-time observations have endpoint guard contract shown inrawsummary; mutable previous-time issequential,notatomic. Pausedlogicdoesnotprove displayclockstopped.', 'Helperadmitted elapsed≥0and≤INTMAX, nonnegativefiniteFP32scale, selectedsigned32, unsaturateduint32product; rollback/NaN/infinite/overflow/saturation excluded. Nativefirstbranch returnsfallbackwithoutreading arithmeticinputs.', 'Timestampserviceoriginalseconds+microseconds→double, times1000minusinitializerbase. Fusednativeprecision preservedinoriginalfixtures; helpertakesactualdoubletimestamp asprovider.', '32single-call and25sequence originaldeltafixtures usepreparedcurrentthreshold/time/scale/flag/Frame58/fallback; timestampcallback explicit. Threewhole originaltimestamp fixtures replacegettimeofdayonly. No targetcalls/hooks/writes/UI.', 'No Game/main/renderer edits; earlierproofsimmutable.'])
 out=O/'display-delta.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes());(ROOT/'src/native-display-delta-profile.ts').write_text('export const NATIVE_DISPLAY_DELTA_SOURCE='+json.dumps(dict(url='/reference/native-combat/display-delta.json',sha256=digest,initialThreshold=threshold,currentDisplayWorldBound=False,pausedObservedScale=s['displayScale'],pausedObservedOverride=s['displayOverrideFlag'],pausedObservedFallback=s['displayFallback'],renderInterpolationBound=False),separators=(',',':'))+' as const;\n');print(digest)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--capture',required=True);args=p.parse_args();build(args.capture)
