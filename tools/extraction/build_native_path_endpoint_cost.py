#!/usr/bin/env python3
"""Replay exact endpoint cost/projection leaves in isolated host memory."""
from pathlib import Path
import argparse,hashlib,json,sys
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
ap=argparse.ArgumentParser();ap.add_argument('--replay',action='store_true');a=ap.parse_args();ROOT=Path(__file__).resolve().parents[2];R=Path('/Users/teodev/Developer/hok-reference/recovered');sys.path.insert(0,str(R));from angela_death_static import read
sha=lambda b:hashlib.sha256(b).hexdigest();archive=R/'native-navigation/prepared-path-cost-fixtures-1028-o.json';data=json.loads(archive.read_text());assert len(data['fixtures'])==700 and not data['hostFailures']
if a.replay:
 from native_navigation_path_cost_oracle import create_oracle
 run=create_oracle()
 for f in data['fixtures']:assert run.path_edge_cost(f['sourceNode'],f['targetNode'],f['encodedWord'],f['startNode'],f['goalNode'],f['startRawInt3'],f['targetRawInt3'])==f['cost']
cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);code=[]
for name,r,n in [('endpoint-special cost branch',0x3df34f8,0x2a4),('unclamped XZ projection ratio',0x43510ec,0x58)]:
 b=read(r,n);code.append({'name':name,'rva':hex(r),'length':n,'sha256':sha(b),'bytesHex':b.hex(),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(b,r)]})
deps=[]
for name in ['prepared-path-source.json','solo-primary-native-cache.json']:
 p=ROOT/'public/reference/native-navigation'/name;deps.append({'url':'/reference/native-navigation/'+name,'sha256':sha(p.read_bytes())})
helpers=[{'path':n,'sha256':sha((ROOT/n).read_bytes())}for n in ['src/native-path-endpoint-cost.ts','tools/extraction/native_navigation_path_cost_oracle.py']]
p={'schemaVersion':1,'authority':'Exact original endpoint cost code executes in isolated host Unicorn using retained finite nodes/vertices; no native target execution.','dependencies':deps,'contract':{'directStartGoal':'If the neighbor pair is start↔goal, floor integer3D endpoint distance replaces raw edge cost.','ordinary':'No endpoint in either node: retain encodedWord&0x3fffffff.','endpointProjection':'Use source edge selected by encodedWord>>30.43510ec computes unclamped dotXZ(endpoint-a,b-a)/lengthSquaredXZ(b-a). Interpolate each XYZ with source signed64 nearest rounding, then measure full3D integer distance from endpoint to interpolated point.','startPriority':'If either node is start, project start. Only otherwise if either node is goal, project target.','domain':'Captured frame0 identity mesh, valid node/edge IDs and integer endpoint components within±100000; helper reports unsupported outside admission.'},'fixtures':data['fixtures'],'code':code,'helpers':helpers,'archiveSha256':sha(archive.read_bytes()),'admission':{'endpointCostAndProjectionPorted':True,'fullSearchEstablishedByThisLeaf':False,'currentNativeQueryObserved':False,'gameChangesMade':False}}
out=ROOT/'public/reference/native-navigation/path-endpoint-cost.json';out.write_text(json.dumps(p,indent=2)+'\n');print(sha(out.read_bytes()))
