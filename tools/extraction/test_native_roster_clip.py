#!/usr/bin/env python3
"""Source-fixture checks for bounded full-roster animation extensions."""
import json,unittest
from pathlib import Path
from export_native_animations import decode_legacy
from decode_native_roster_clip import decode_roster_clip
root=Path('public/assets/native/full-roster');manifest=json.loads((root/'manifest.json').read_text())
def fixture(hid,name):
 model=next(m for m in manifest['models']if m['nativeHeroId']==hid);clip=next(c for c in model['clips']if c['name']==name);return json.loads(Path('public'+clip['rawUrl']).read_text())
class SourceClipTests(unittest.TestCase):
 def test_existing_legacy_transform_samples_do_not_change(self):
  d=fixture(106,'Atk1');old=decode_legacy(d);new=decode_roster_clip(d)
  self.assertEqual(old['times'],new['times']);self.assertEqual(len(old['tracks']),len(new['tracks']))
  for x,y in zip(old['tracks'],new['tracks']):
   for k in['path','attribute','width','values']:self.assertEqual(x[k],y[k])
 def test_exact_boundary_zero_words_are_retained_as_source_validation(self):
  for hid,name,frames in[(193,'Atk2',42),(538,'Run_Rest',62)]:
   d=fixture(hid,name)
   with self.assertRaisesRegex(ValueError,'Packed dense frame extent'):decode_legacy(d,{0:''})
   out=decode_roster_clip(d,{0:''});self.assertEqual(out['validation']['zeroPaddingWords'],frames)
   dense=(d['m_SelfClip']if d['m_SelfClipSize']else d['m_MuscleClip'])['m_Clip']['data']['m_DenseClip'];stride=len(dense['m_SampleOptArray'])//frames;dense['m_SampleOptArray'][stride-1]=1
   with self.assertRaisesRegex(ValueError,'Nonzero unhandled packed padding'):decode_roster_clip(d,{0:''})
 def test_generic_float_properties_keep_opaque_native_class_and_attribute_hash(self):
  d=fixture(537,'Idle');out=decode_roster_clip(d,{0:''});props=[t for t in out['property_tracks']+out['unresolved_tracks']if t.get('kind')=='property'];source=[b for b in d['m_ClipBindingConstant']['genericBindings']if b['typeID']!=4]
  self.assertEqual(len(props),4);self.assertEqual({p['target_class']for p in props},{137});self.assertEqual({p['attribute']for p in props},{str(b['attribute'])for b in source});self.assertTrue(all(p['width']==1 for p in props))
  source[0]['isPPtrCurve']=1
  with self.assertRaisesRegex(ValueError,'Unsupported generic non-float'):decode_roster_clip(d,{0:''})
if __name__=='__main__':unittest.main()
