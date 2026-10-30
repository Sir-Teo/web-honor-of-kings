"""Independent immutable Watch event transport/indicator callback ledger, no camera motion claim."""
import json,itertools,struct
from pathlib import Path
from elftools.elf.elffile import ELFFile
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha,lib
from native_hou_yi_16930_camera_event_fixtures import watch_event,indicator_event,rs
O=ROOT/'public/reference/native-combat';flight=json.loads((O/'hou-yi-16930-flight.json').read_text());programs=flight['programs']
tracks=[]
def find(v):
 if isinstance(v,dict):
  if v.get('eventClass')in['AGE::WatchCameraFollowBulletDuration','AGE::SkillIndicatorCameraAgeEventTick','AGE::SkillIndicatorCameraAgeFailDuration','AGE::SetMiniCameraDuration']:tracks.append(v)
  else:
   for x in v.values():find(x)
 elif isinstance(v,list):
  for x in v:find(x)
find(programs)
fixtures=[watch_event(p,c,s,t,n,b)for p,c,s,t,n,b in itertools.product(['enter','leave'],[False,True],[False,True],[False,True],[0,7],[False,True])]
indicator=[indicator_event(k,s,p)for k,s,p in itertools.product(['event','fail'],[0,3],[0,1,2,0xffffffff])]
code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)))for n,a,l in[('Watch descriptor getter/maker binding',0x2acd988,0x70),('Watch factory',0x3a0df10,0xc4),('Watch constructor and Enter',0x2acdcac,0x1ec),('Watch Leave and Reset',0x2acdea4,0xf8),('Watch subscription initialization',0x2acdbb4,0x68),('target virtualID getter',0x2fa2dc8,8),('Watch exact placement',0x3a78650,0x1c)]]
il=REF/'recovered/libil2cpp-valid.so';ilcode=[];slots={};wanted=[0xe9d1428,0xe9d1448,0xe9d3768,0xe9d3778,0xe9d37f8]
with il.open('rb')as f:
 e=ELFFile(f)
 for n,a,l in [('indicator actual host admission',0x6295748,0x110),('fail actual host admission',0x6295a9c,0x110),('indicator completion forwarding',0x5bef52c,0x20),('fail completion forwarding',0x5bef5d8,0x20)]:
  seg=next(s for s in e.iter_segments()if s['p_type']=='PT_LOAD'and s['p_vaddr']<=a<a+l<=s['p_vaddr']+s['p_filesz']);f.seek(a-seg['p_vaddr']+seg['p_offset']);b=f.read(l);ilcode.append(dict(name=n,rva=hex(a),length=l,bytesHex=b.hex(),sha256=sha(b)))
 for s in e.iter_sections():
  if s['sh_type']=='SHT_RELA':
   for r in s.iter_relocations():
    if r['r_offset']in wanted:slots[hex(r['r_offset'])]=hex(r['r_addend'])
p=dict(schemaVersion=1,scope='Selected authored camera tracks plus original Watch event forwarding and actual managed indicator completion; concrete camera consumers separate.',tracks=tracks,watchFixtures=fixtures,indicatorFixtures=indicator,sourceCode=code,managedCode=ilcode,nativeSlots={hex(s):hex(rs[s])for s in[0x49bdc90,0x4b6f8e8,0x49e81c0,0x4b7af40,0x4a06ff0,0x4705620,0x4705628,0x4705630,0x4ab2fc0,0x4ad03f0,0x4ad0400,0x4ae9590,0x4baafc0]},managedSlots=slots,fixtureSource=dict(path=str(ROOT/'tools/extraction/native_hou_yi_16930_camera_event_fixtures.py'),sha256=sha((ROOT/'tools/extraction/native_hou_yi_16930_camera_event_fixtures.py').read_bytes())),nativeImageSha256=sha(lib.read_bytes()),managedImageSha256=sha(il.read_bytes()),dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((O/(n+'.json')).read_bytes()))for n in['hou-yi-16930-flight','hou-yi-16930-cleanup']],limits=['Tracks20..23 belong to child9cef8032ce9a85d0, not root0f72e931bd67af13. Exact same-time ordering/condition4 dispatch remains an independent action-phase admission.','Original Watch Enter/Leave instructions run against explicit source/target/context generation-valid handles; bag lookup and Action actor lookup are prepared supplied boundaries. Subscription38 is supplied; actual registered subscriber and native-to-managed transport dispatch are separate. No native invocation or live camera observation.','Watch target is Action virtualobject2, not ActorRoot2 assumed by numeric alias; getter reads that object30. Enter caches target ID even when subscription0. Leave needs source validity only, uses cached ID and honors event40 suppression. No continuous Update callback action.','Indicator managed actual handlers require valid source ActorLinker and ActorHelper.IsHostCtrlActor, then system singleton. Helpers begin after actual callback admission and return FinishEventComponent request arguments, not accepted camera offset/release. Exact native indicator producer/slot/default binding is not closed here.','Watch spectator and host MiniCamera concrete camera motion/lifecycle are in separate proofs; no gameplay camera transform change, inferred start-time blending, overwrite arbitration or actual frame/pool claim.'])
out=O/'hou-yi-16930-camera-event.json';out.write_text(json.dumps(p,indent=2)+'\n');digest=sha(out.read_bytes());(ROOT/'src/native-hou-yi-16930-camera-event-profile.ts').write_text('export const NATIVE_HOU_YI_16930_CAMERA_EVENT_SOURCE='+json.dumps(dict(url='/reference/native-combat/hou-yi-16930-camera-event.json',sha256=digest))+' as const;\nexport const NATIVE_HOU_YI_16930_CAMERA_EVENT_TRACKS='+json.dumps(tracks)+' as const;\n');print(digest,len(fixtures),len(indicator))
