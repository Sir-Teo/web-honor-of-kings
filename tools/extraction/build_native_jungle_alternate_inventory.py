#!/usr/bin/env python3
"""Exact alternate configured asset inventory; primary export tree is read-only."""
import json,hashlib
from pathlib import Path
from resolve_actorinfo_resources import resolve
from export_native_jungle_assets import inventory
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');W=REF/'recovered/jungle-alternate-assets-1029';W.mkdir(exist_ok=True);sha=lambda b:hashlib.sha256(b).hexdigest()
primaryFiles=[*sorted((ROOT/'public/assets/native/jungle').rglob('*')),ROOT/'src/native-jungle-profile.ts',ROOT/'src/native-jungle-asset-profile.ts',ROOT/'public/reference/native-entities/jungle-profile.json',ROOT/'public/reference/native-entities/jungle-resource-bindings.json',ROOT/'public/reference/native-entities/jungle-assets.json']
guard={str(p.relative_to(ROOT)):sha(p.read_bytes())for p in primaryFiles if p.is_file()};g=W/'primary-before.json'
if g.exists():assert json.loads(g.read_bytes())==guard,'Primary input changed since alternate run began'
else:g.write_text(json.dumps(guard,indent=2)+'\n')
source=ROOT/'public/reference/native-jungle-combat/alternate/behaviors.json';alt=json.loads(source.read_bytes());assert alt['sceneKey']=='1cd66375ce632345';blank=W/'empty-bindings.json';blank.write_text('{"scenes":[]}\n');bindings=ROOT/'public/reference/native-entities/jungle-alternate-resource-bindings.json';resolve(REF/'volume-0',blank,'/RawAssets/Shared/','Shared/',ROOT/'public/reference/native-actorinfo/resource-path-proof.json',bindings,[a['logicalActorInfoPath']for a in alt['actors'].values()]);br=json.loads(bindings.read_bytes());byPath={a['logicalActorInfoPath']:a for a in br['actorInfos']};units=[]
for key,a in alt['actors'].items():
 ai=byPath[a['logicalActorInfoPath']];assert ai['computedFullKey']==a['actorInfoKey'];row=dict(difficulty=a['difficulty'],actorInfoResolved=ai['resolved'],actorInfoPath=a['logicalActorInfoPath'],sourceTableRow=a['sourceTableRow'])
 if ai['resolved']:
  assert ai['sourceSha256']==a['actorInfoSha256'];slot=next(s for s in ai['lodSlots']if s['index']==4);assert slot['resolved']and slot['packageObjectAvailable']and slot['type']=='GameObject';row.update(actorInfoKey=ai['computedFullKey'],actorInfoSha256=ai['sourceSha256'],lod4=slot)
 units.append(dict(cfgId=a['cfgId'],availableConfigRows=[row]))
profile=dict(schemaVersion=1,authority='Exact alternate scene configured ActorMeta IDs and all retained table difficulties; no runtime map or difficulty admission.',sceneKey=alt['sceneKey'],profiles=[dict(units=units)],spawners=alt['spawners'],dependencies=[dict(path=str(source),sha256=sha(source.read_bytes())),dict(path=str(bindings),sha256=sha(bindings.read_bytes()))]);pp=W/'profile.json';pp.write_text(json.dumps(profile,indent=2)+'\n');inventory(REF/'volume-0',pp,bindings,W/'inventory.json');inv=json.loads((W/'inventory.json').read_bytes())
primary=json.loads((ROOT/'public/assets/native/jungle/manifest.json').read_bytes());reuse={};new=[]
for m in inv['models']:
 if m['id']in primary['models']:
  p=ROOT/'public/assets/native/jungle'/primary['models'][m['id']]['manifest'];manifest=json.loads(p.read_bytes());assert manifest['sourceLod4']==m['lod4'];assert len(manifest['objects'])==len(m['renderers']);reuse[m['id']]=dict(manifestUrl='/assets/native/jungle/'+primary['models'][m['id']]['manifest'],manifestSha256=sha(p.read_bytes()),sourceLod4=m['lod4'])
 else:new.append(m)
filtered=dict(inv);filtered['models']=new;(W/'export-inventory.json').write_text(json.dumps(filtered,indent=2)+'\n');(W/'reuse.json').write_text(json.dumps(reuse,indent=2)+'\n');print('alternate cfg',len(units),'allmodels',len(inv['models']),'reused',len(reuse),'new',len(new));print([(m['id'],m['rootName'],len(m['renderers']))for m in new])
