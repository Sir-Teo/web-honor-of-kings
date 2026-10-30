import unittest,json,hashlib
from pathlib import Path
from PIL import Image
from native_ui_vertex_effects import build,raster
ROOT=Path(__file__).resolve().parents[2]
class Effects(unittest.TestCase):
 def test_native_order_changes_color_distribution(self):
  q=[{'target':[0,0,8,8],'atlasBottomLeft':[0,0,8,8]}];color=dict(zip('rgba',[1]*4));g={'script':'GradientColor','data':{'direction':0,'m_fitRectTransform':0,'colorTop':dict(zip('rgba',[1,1,1,0])),'colorBottom':color,'colorLeft':color,'colorRight':color}};m={'script':'CUIMirror','data':{'m_MirrorType':2,'m_isSpecialMirror':0}}
  a=build(q,(8,8),color,[g,m],[0]*4,0);b=build(q,(8,8),color,[m,g],[0]*4,0)
  self.assertEqual(len(a),4);self.assertEqual([v['c']for v in a[0]],[v['c']for v in a[1]])
  self.assertNotEqual(a,b)
 def test_actual_bg_and_frame(self):
  j=json.loads((ROOT/'public/assets/native/equipment-chrome/manifest.json').read_text());p='Form_Battle_Equip/Center/Panel_Main/'
  for suffix in ['BG','Frame/Image']:
   r=j['paths'][p+suffix];self.assertEqual([e['script']for e in r['vertexEffectsInComponentOrder']],['GradientColor','CUIMirror']);self.assertTrue(r['canonicalIncludesImageColor']);self.assertTrue(r['canonicalIncludesVertexEffects']);self.assertFalse(r['canonicalIncludesCanvasGroupAlpha']);file=ROOT/'public'/r['canonicalPng'].lstrip('/');self.assertEqual(hashlib.sha256(file.read_bytes()).hexdigest(),r['canonicalPngSha256'])
  r=j['paths'][p+'BG'];im=Image.open(ROOT/'public'/r['canonicalPng'].lstrip('/'));self.assertEqual(im.getpixel((320,200))[:3],(21,38,59));self.assertLess(im.getpixel((320,200))[3],200);self.assertEqual(r['canvasGroups'][-1]['component']['data']['m_Alpha'],1)
 def test_nonuniform_vertex_interpolation_and_mirror(self):
  q=[{'target':[0,0,4,4],'atlasBottomLeft':[0,0,4,4]}];c=dict(zip('rgba',[.2,.4,.6,.5]));mesh=build(q,(4,4),c,[],[0]*4,0);im=raster(Image.new('RGBA',(4,4),'white'),(4,4),mesh);self.assertEqual(im.getpixel((2,2)),(51,102,153,128))
if __name__=='__main__':unittest.main()
