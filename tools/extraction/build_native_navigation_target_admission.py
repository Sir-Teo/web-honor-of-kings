#!/usr/bin/env python3
"""Positive controller67 point-target subset; no off-mesh projection fallback."""
from pathlib import Path
import argparse,hashlib,json,sys
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
ap=argparse.ArgumentParser();ap.add_argument('--replay',action='store_true');a=ap.parse_args();ROOT=Path(__file__).resolve().parents[2];R=Path('/Users/teodev/Developer/hok-reference/recovered');sys.path.insert(0,str(R));from angela_death_static import read
sha=lambda b:hashlib.sha256(b).hexdigest();archive=R/'native-navigation/path-target-admission-fixtures-1029-t.json';d=json.loads(archive.read_text());assert len(d['fixtures'])==124
if a.replay:
 from native_navigation_target_admission_oracle import create_oracle
 run=create_oracle()
 for f in d['fixtures']:assert run.target_admission(f['currentRawInt3'],f['targetRawInt3'])==f['result']
code=[];cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
for name,r,n in [('controller stores returned target flag',0x3808bc0,0x38),('target wrapper selects primary instance and forwards E7',0x237f5b8,0x134),('enabled all-region target candidate',0x35b5ac0,0x1c0),('selected target return',0x35b5dc8,0x24),('positive return',0x35b6070,0x38),('physical arrival uses flag67',0x40fc124,0x19c)]:
 b=read(r,n);code.append({'name':name,'rva':hex(r),'length':n,'sha256':sha(b),'bytesHex':b.hex(),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(b,r)]})
deps=[]
for name in ['prepared-alternative-path.json','recovery-addendum.json','solo-primary-native-cache.json','path-follow.json']:
 p=ROOT/'public/reference/native-navigation'/name;deps.append({'url':'/reference/native-navigation/'+name,'sha256':sha(p.read_bytes())})
helpers=[{'path':n,'sha256':sha((ROOT/n).read_bytes())}for n in ['src/native-navigation-target-admission.ts','tools/extraction/native_navigation_target_admission_oracle.py']]
p={'schemaVersion':1,'authority':'Original35b5ac0 executes with captured finite primary mesh/transform/grid in isolated host memory; positive point-target subset only. No native target query or current path observed.','dependencies':deps,'contract':{'producer':'3808bc0→237f5b8 initializes output pose torequestedtarget, outputregion=-1, selects NavMeshInstance andcalls35b5ac0. Returnbit0is storedcontroller67 at3808bf0..bf8.','admission':'Captured primary key0 enabled/all-region/frame0 identity mesh firstcandidate; bothcurrent andtarget point-query admitted under129,EntityE7false,region0.','positiveBranch':'35b5c08 pointquery finds target. E7false makesw19=1 andbypasses extra destination A* reachability stage. It chooses thismesh, retains target pose/frame andreturns1 at35b607c.','output':'124 original cases acceptedtrue, targetXYZunchanged, regionOut remains-1. Thus this exact preparedsubset suppliescontroller67true; idleheader67false is not its admission.','physicalMeaning':'40fbf04 usescontroller67 in final-target/step-length branch. Do not substitute an idlefalseflag when composing an admittedpointtarget path.','unsupported':'Off-mesh points,EntityE7true,otherframes/meshes or sourcefallbackbranches remainunsupported; no nearestprojection or structurecenter replacement isportedinthis helper.'},'fixtures':d['fixtures'],'code':code,'helpers':helpers,'archiveSha256':sha(archive.read_bytes()),'admission':{'boundedPositivePointTargetFlag67Ported':True,'offMeshTargetFallbackPorted':False,'currentNativePathQueryObserved':False,'wholePhysical40fbf04Ported':False,'gameChangesMade':False}}
out=ROOT/'public/reference/native-navigation/path-target-admission.json';out.write_text(json.dumps(p,indent=2)+'\n');print(sha(out.read_bytes()))
