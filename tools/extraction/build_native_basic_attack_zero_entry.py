"""Explicit correction addendum; original ordinary lifecycle proof stays immutable."""
import json
from build_native_hou_yi_s2_slow import ROOT,sha,data
from build_native_hou_yi_passive_zero_startup import fixture

def main():
 old=ROOT/'public/reference/native-combat/basic-attack-lifecycle.json';oldBytes=old.read_bytes();p=json.loads(oldBytes);assert sha(oldBytes)=='b27a29ab721e8f861f3cabf0ca877fc5e921caf8db78f30f406285a5de885642'
 fixtures=[]
 for row in p['profiles']:
  assert row['moveWindowMs'][0]==0
  for current in[0,1]:
   f=fixture(True,current,0,row['moveWindowMs'][1],5000);f.update(skillId=row['skillId'],moveEndMs=row['moveWindowMs'][1],actionLengthMs=5000);fixtures.append(f)
 assert [bool(x['events'])for x in fixtures]==[False,True,False,True]
 deps=[{'url':'/reference/native-combat/basic-attack-lifecycle.json','sha256':sha(oldBytes)}]
 for n in ['hou-yi-release-boundary.json','hou-yi-passive-zero-startup.json']:
  q=ROOT/'public/reference/native-combat'/n;deps.append({'url':'/reference/native-combat/'+n,'sha256':sha(q.read_bytes())})
 out={'schemaVersion':1,'codeVersion':'12.1.1.6','scope':'Correction of ordinary14200/16900 A1B1 start0 Duration firstentry atchildcurrent0, plusbrowserwaitingstate; notnewglobalclockpolicy','dependencies':deps,'fixtures':fixtures,'correction':{'historicalProofPreserved':True,'previousHelper':'nativeOrdinaryBasicMovementClock returned update(delta0) atfreshchild0; browseradaptermarkedallnonupdatecasesasleft. Neitherexpressedfreshwaiting.','native':'Originalone-eventDurationrunnerdoesnotenterstart0atfreshprevious0/current0 whenwholeActionlength>0. Firstpositive1entersandupdatesrelative1.','helper':'Fresh0returnswaiting,notupdateorleave. Positiveclockandend-inclusive/strict-crossingleavebehaviorunchanged.','browser':'WaitingreturnspreservingmovementLeftfalse,hitConsumedfalse,positionandvelocityunchanged. Itmustnotinvokeanyspatial/hitpredicateatfresh0; firstpositivepasscanstillenter.'},'code':[{'rva':hex(0x2d1f39c),'length':0x394,'bytesHex':data(0x2d1f39c,0x394).hex(),'sha256':sha(data(0x2d1f39c,0x394))}],'fixtureContract':{'originalCompleteRunner':True,'stubs':['evententer/updatecallbacksrecorded','activeDurationvectorappendprepared'],'freshTrackPrevious0':True,'nativeTargetCalls':0},'limits':['Selectedordinaryfresh A1B1/start0 Action5000 only; independentbirth/reset/unitclock/currenttargetandreceiveradmissionremaincallerowned.','Thisdoesnotaddazero-framequeue/global66fallbackorchangealready-activeDurationzero-deltaupdates.','Browsernulltargetterminationandphysicalflightremovalpoliciesremainexplicit; noGameorHPmodified.']}
 q=ROOT/'public/reference/native-combat/basic-attack-zero-entry.json';q.write_text(json.dumps(out,indent=2)+'\n');print(sha(q.read_bytes()))
if __name__=='__main__':main()
