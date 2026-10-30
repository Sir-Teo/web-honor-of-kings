#!/usr/bin/env python3
"""Real shop-source geometry and boundary checks for native Simple/Sliced export."""
import hashlib,json,unittest
from pathlib import Path
from native_ui_nine_slice import patches
root=Path(__file__).resolve().parents[2]
class NativeNineSlice(unittest.TestCase):
 @classmethod
 def setUpClass(cls):cls.report=json.loads((root/'public/assets/native/equipment-chrome/manifest.json').read_text())
 def test_real_buy_borders_and_outer_uv(self):
  path='Form_Battle_Equip/Center/Panel_Main/Panel_InfoRoot/Panel_BuyEquip/buyBtn';node=self.report['paths'][path];sprite=self.report['sprites'][node['spriteIdentity']];self.assertEqual(node['effectivePixelsPerUnit'],1);self.assertEqual(node['nineSlice']['adjustedBorderLeftBottomRightTop'],[25,5,29,5]);self.assertEqual(node['nineSlice']['targetBandsX'],[0,25,187,216]);self.assertEqual(len(node['quads']),9);self.assertEqual(sprite['border'],{'x':25.0,'y':5.0,'z':29.0,'w':5.0})
 def test_small_rect_proportionally_shrinks_real_buy_border(self):
  node=self.report['paths']['Form_Battle_Equip/Center/Panel_Main/Panel_InfoRoot/Panel_BuyEquip/buyBtn'];s=self.report['sprites'][node['spriteIdentity']];_,g=patches(s,(40,8));b=g['adjustedBorderLeftBottomRightTop'];self.assertAlmostEqual(b[0],40*25/54);self.assertAlmostEqual(b[2],40*29/54);self.assertAlmostEqual(b[1],4);self.assertAlmostEqual(b[3],4);self.assertAlmostEqual(sum([b[0],b[2]]),40)
 def test_ppu_and_no_center_preserve_edges(self):
  s=next(s for s in self.report['sprites'].values()if s['border']=={'x':25.0,'y':5.0,'z':29.0,'w':5.0});q,g=patches(s,(216,48),ppu=2,fill_center=False);self.assertEqual(g['adjustedBorderLeftBottomRightTop'],[12.5,2.5,14.5,2.5]);self.assertEqual(len(q),8);self.assertNotIn([1,1],[x['cell']for x in q])
 def test_all_actual_quads_and_artifact_hashes(self):
  for s in self.report['sprites'].values():
   self.assertEqual(s['source']['sha256'],s['sourceActualSha256']);self.assertEqual(hashlib.sha256((root/'public'/s['png'].lstrip('/')).read_bytes()).hexdigest(),s['sha256'])
  for n in self.report['paths'].values():
   png=(root/'public'/n['canonicalPng'].lstrip('/')).read_bytes();self.assertEqual(hashlib.sha256(png).hexdigest(),n['canonicalPngSha256']);self.assertEqual(list(__import__('struct').unpack('>II',png[16:24])),n['canonicalRasterSize'])
   for q in n['quads']:self.assertGreater(q['target'][2],0);self.assertGreater(q['target'][3],0)
 def test_unresolved_panels_have_no_invented_image(self):
  self.assertEqual(len(self.report['unresolved']),2);self.assertTrue(any('No CUIImage'in x['reason']for x in self.report['unresolved']))
if __name__=='__main__':unittest.main()
