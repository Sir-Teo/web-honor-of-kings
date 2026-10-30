"""Original single-event runner exact first-entry thresholds; no target calls."""
import json,inspect
from build_native_hou_yi_s2_slow import ROOT,sha,data
import build_native_hou_yi_passive_zero_startup as zero

def main():
 # Reuse original runner setup while explicitly selecting5000ms for both eventfamilies.
 src=inspect.getsource(zero.fixture).replace('def fixture(', 'def boundary_fixture(').replace('actionLength if duration else 1000','actionLength')
 ns=dict(vars(zero));exec(src,ns);run=ns['boundary_fixture']
 fixtures=[]
 for duration,start,times in[(False,200,[199,200,201]),(False,0,[0,1]),(True,132,[132,133])]:
  for current in times:
   f=run(duration,current,start,2936 if duration else 0,5000);f.update(authoredEventStartMs=start,actionLengthMs=5000,sourceTrackPreviousMs=0);fixtures.append(f)
 assert [bool(f['events'])for f in fixtures]==[False,False,True,False,True,False,True]
 assert fixtures[-1]['events']==[['enter',133],['update',1]]
 deps=[]
 for n in['hou-yi-passive-zero-startup.json','hou-yi-strengthened-projectiles.json','basic-attack-cycle.json']:
  p=ROOT/'public/reference/native-combat'/n;deps.append({'url':'/reference/native-combat/'+n,'sha256':sha(p.read_bytes())})
 proof={'schemaVersion':1,'codeVersion':'12.1.1.6','scope':'Exact original Tick/Duration first-entry boundary underfreshprevious0,validordinary5000msActionandnon-networkconditions','dependencies':deps,'fixtures':fixtures,'conclusion':{'tickStart200':'current199false,current200false,current201enters;firstentryrequirescurrent>200 inthisordinaryprofile','fanoutTickStart0':'current0false,current1enters','durationStart132':'current132false,current133entersandordinaryupdatesrelative1','notIntegerPlusOneClock':'201isfirsteligibleintegeronlyifasked;actualmanagerclockcanjumpfrom198to264. Do notschedulewalltime201orclampovershoot.','alreadyEntered':'ThisdoesnotchangeinclusiveDurationendboundaryoractiveeventupdates;itisthefirstenterdecision.'},'code':[{'rva':hex(a),'length':n,'bytesHex':data(a,n).hex(),'sha256':sha(data(a,n))}for a,n in[(0x2d1f39c,0x394)]],'fixtureContract':{'originalCompleteRunner':True,'stubs':['evententer/updatecallbacksrecorded','activeDurationvectorappendprepared'],'freshTrackPrevious':0,'actionLength':5000,'targetCalls':0},'limits':['SourceActionlength5000exceedseachstart;specialeventatwholeactionendcanfollowanotherbranch.','ValidselectedTrackandnon-network/noexternalconditionsareprepared;actualSpawnBulletbirthorcallbackadmissionnotobserved.','SourceActionrateandintegerlogicalmanagerclockremainseparatefromauthoredfirsteligiblethreshold.']}
 p=ROOT/'public/reference/native-combat/hou-yi-release-boundary.json';p.write_text(json.dumps(proof,indent=2)+'\n');print(sha(p.read_bytes()))
if __name__=='__main__':main()
