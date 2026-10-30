#!/usr/bin/env python3
"""Create a small inspectable font/binding index from the complete manifest."""
import argparse,collections,hashlib,json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('manifest',type=Path);p.add_argument('output',type=Path);a=p.parse_args();data=json.loads(a.manifest.read_text());fonts=[]
for f in data['fonts']:
 row={k:f[k]for k in ['name','source','status','embeddedBytes','parsedNames','fontNamesDeclared','nativeMetrics','url','sha256','woff2']if k in f};row['nativeCharacterRects']=len(f['characterRects']);row['validation']={k:{j:v[j]for j in ['returncode','command']if j in v}for k,v in f.get('validation',{}).items()};fonts.append(row)
selected=[]
for label in data['labels']:
 if not label.get('fontAssetSourceResolved'):continue
 path=label.get('gameObjectPath')or'';font=label.get('fontName')or''
 if font in ['CustomFont_2','CustomFont_3','CustomFont_4_LBSRank','FloatText SDF']or(font in ['EN','EN_Bold','EN_Art']and(label.get('scope')=='retained battle prefab'or path.startswith('Form_HeroSelectNormal/'))):selected.append(label)
result={'schema':1,'sourceManifest':'/assets/native/fonts/manifest.json','sourceManifestSha256':hashlib.sha256(a.manifest.read_bytes()).hexdigest(),'apkVersion':data['apkVersion'],'apkSha256':data['apkSha256'],'counts':{'fontObjects':len(fonts),'embeddedOutlineFonts':sum(bool(f.get('url'))for f in fonts),'woff2Fonts':sum(bool(f.get('woff2'))for f in fonts),'uiAndTMPReferences':len(data['labels']),'resolvedReferences':sum(bool(x.get('fontAssetSourceResolved'))for x in data['labels']),'unresolvedReferences':sum(not x.get('fontAssetSourceResolved')for x in data['labels']),'selectedBindings':len(selected),'sdfFontAssets':len(data['sdfFontAssets']),'atlasTextures':len(data['atlasTextures'])},'fonts':fonts,'selectedBindings':selected,'sdfAssets':[{'name':s['name'],'source':s['source'],'sourceFontReference':s['sourceFontReference'],'sourceFontResolved':s['sourceFontResolved'],'legacyFontInfo':s['legacyFontInfo'],'legacyGlyphCount':len(s['legacyGlyphInfo']),'atlasTextures':s['atlasTextures']}for s in data['sdfFontAssets']],'unresolvedReferences':[x for x in data['labels']if not x.get('fontAssetSourceResolved')],'limits':data['limits']};a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n');print(json.dumps(result['counts']))
