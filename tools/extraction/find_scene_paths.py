#!/usr/bin/env python3
"""Bounded literal search for scene/artist names in retained resource bytes."""
import argparse,hashlib,json,re
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('output',type=Path);a=p.parse_args();manifest=json.loads((a.volume/'manifest.json').read_text());pattern=re.compile(b'ART_Valley_01_High_Artist|SceneMesh_Export|ART_PGD_32Phase5_High_Artist|PVP_16_Design',re.I);hits=[]
for item in manifest['files']:
 if item['kind']=='tdr':continue
 b=(a.volume/item['file']).read_bytes()
 for match in pattern.finditer(b):
  assert hashlib.sha256(b).hexdigest()==item['sha256'];off=match.start();hits.append({'source':{k:item[k]for k in ['key','file','sha256','kind','bytes']},'offset':off,'literal':match.group().decode(),'contextHex':b[max(0,off-40):off+120].hex()})
a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps({'search':'literal UTF8 bytes, case insensitive; TDR excluded because separately decoded','hits':hits},indent=2)+'\n');print('hits',len(hits),[(h['source']['key'],h['literal'])for h in hits],flush=True)
