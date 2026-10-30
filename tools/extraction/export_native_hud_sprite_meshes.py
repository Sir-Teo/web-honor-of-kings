#!/usr/bin/env python3
"""Render bounded HUD sprites using native mesh triangles and UV transforms."""
import argparse,hashlib,json,math
from pathlib import Path
import UnityPy
from PIL import Image,ImageDraw
from UnityPy.helpers.MeshHelper import MeshHandler
from UnityPy.export.Texture2DConverter import parse_image_data
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import hash_bytes,browser_safe

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
 p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('controls',type=Path);p.add_argument('output',type=Path);a=p.parse_args();a.output.mkdir(parents=True,exist_ok=True);enable_volume_variant();trees=load_packaged_type_trees(a.volume/'7e9a5d098c1ae3fa.bin');cache={};selected={}
 for c in json.loads(a.controls.read_text())['controls']:
  for v in c.get('visuals',[]):
   path=v['path'];yes=path.endswith(('/AtkBtn/Present','/LastHitBtn/Present','/AttackOrganBtn/Present'))or path.startswith('Form_Battle_Part_Joystick/Joystick/AxisRoot/Axis')or '/SkillBtn1/'in path and path.endswith(('/LearnBtn/AddImg','/Present/SkillFrame'))
   if yes:
    candidates=v['imageBinding']['candidates'];assert len(candidates)==1;candidate=candidates[0];identity=candidate['sprite']['fileKey']+':'+candidate['sprite']['pathId'];selected.setdefault(identity,{'candidate':candidate,'paths':set()})['paths'].add(path)
 def load(key):
  if key not in cache:
   env=UnityPy.load(str(a.volume/(key+'.bin')));attach_packaged_type_trees(env,trees);cache[key]=next(iter(env.files.values()))
  return cache[key]
 manifest={'schemaVersion':1,'controlsSha256':sha(a.controls),'sprites':[],'limits':['Static Sprite triangle rendering, not complete CUIImage shader, nine-slice, tint, dynamic icon or active runtime layout emulation.','LOD3 sprite association retains the source exporter authority; exact Sprite-to-Texture PPtr is independently resolved here.','Rasterization uses bilinear atlas sampling at original logical sprite dimensions; source vertices, UVs and index triangles remain separately inspectable.']}
 for identity,row in selected.items():
  cand=row['candidate'];source=cand['sprite'];f=load(source['fileKey']);o=f.objects[int(source['pathId'])];d=o.read_typetree();rd=d['m_RD'];s=o.parse_as_object();mh=MeshHandler(s.m_RD,o.version);mh.process();vertices=mh.m_Vertices;triangles=[list(t)for group in mh.get_triangles()for t in group];ref=rd['texture'];tk=hash_bytes(f.externals[ref['m_FileID']-1].guid)if ref['m_FileID']else source['fileKey'];tf=load(tk);td=tf.objects[int(ref['m_PathID'])].read_typetree();stream=td['m_StreamData'];streamkey=hash_bytes(('/'+stream['path'].replace('\\','/').lower()).encode());raw=(a.volume/(streamkey+'.bin')).read_bytes();assert stream['offset']+stream['size']<=len(raw);tex=parse_image_data(raw[stream['offset']:stream['offset']+stream['size']],td['m_Width'],td['m_Height'],td['m_TextureFormat'],(2022,3,0,0),13,None,True).convert('RGBA')
  ppu=d['m_PixelsToUnits'];w,h=round(d['m_Rect']['width']),round(d['m_Rect']['height']);pivot=d['m_Pivot'];positions=[(x*ppu+pivot['x']*w,h-(y*ppu+pivot['y']*h))for x,y,z in vertices];uv=mh.m_UV0;uvt=rd['uvTransform'];assert all(abs(z)<1e-6 for x,y,z in vertices);assert rd['settingsRaw']==64 and rd['downscaleMultiplier']==1.0
  # These Sprite buffers ship zero UV0; uvTransform maps local XY directly to atlas pixels.
  assert not uv or not any(u or v for u,v in uv)
  atlaspx=[(x*uvt['x']+uvt['y'],y*uvt['z']+uvt['w'])for x,y,z in vertices];uvs=[(x/tex.width,y/tex.height)for x,y in atlaspx]
  tr=rd['textureRect'];extentResidual=[min(x for x,y in atlaspx)-tr['x'],min(y for x,y in atlaspx)-tr['y'],max(x for x,y in atlaspx)-(tr['x']+tr['width']),max(y for x,y in atlaspx)-(tr['y']+tr['height'])];assert max(abs(x)for x in extentResidual)<.5
  inverse=(uvt['x']/ppu,0,uvt['y']-pivot['x']*w*uvt['x']/ppu,0,uvt['z']/ppu,tex.height-uvt['w']-(h-pivot['y']*h)*uvt['z']/ppu)
  transformed=tex.transform((w,h),Image.Transform.AFFINE,inverse,resample=Image.Resampling.BILINEAR);mask=Image.new('L',(w,h));draw=ImageDraw.Draw(mask)
  for tri in triangles:assert len(tri)==3 and all(0<=i<len(vertices)for i in tri);draw.polygon([positions[i]for i in tri],fill=255)
  output=Image.new('RGBA',(w,h));output.paste(transformed,(0,0),mask);name=d['m_Name']+'-'+source['pathId'];png=name+'.png';output.save(a.output/png);geometry=name+'.json';record={'name':d['m_Name'],'paths':sorted(row['paths']),'source':source,'sourceActualSha256':sha(a.volume/(source['fileKey']+'.bin')),'texture':{'fileKey':tk,'pathId':str(ref['m_PathID']),'sha256':sha(a.volume/(tk+'.bin')),'width':tex.width,'height':tex.height,'streamKey':streamkey,'streamSha256':hashlib.sha256(raw).hexdigest()},'rect':d['m_Rect'],'pivot':pivot,'pixelsToUnits':ppu,'settingsRaw':rd['settingsRaw'],'downscaleMultiplier':rd['downscaleMultiplier'],'textureRect':rd['textureRect'],'textureRectOffset':rd['textureRectOffset'],'atlasRectOffset':rd['atlasRectOffset'],'uvTransform':uvt,'textureRectExtentResidualPixels':extentResidual,'vertices':vertices,'storedUV0':uv,'derivedUV':uvs,'positionsTopLeftPixels':positions,'triangles':triangles,'png':png,'pngSha256':sha(a.output/png),'geometry':geometry};(a.output/geometry).write_text(json.dumps(browser_safe(record),indent=2)+'\n');manifest['sprites'].append(record);print(d['m_Name'],len(vertices),len(triangles),w,h)
 (a.output/'manifest.json').write_text(json.dumps(browser_safe(manifest),indent=2)+'\n')
if __name__=='__main__':main()
