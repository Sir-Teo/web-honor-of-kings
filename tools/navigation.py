"""Extract the matching side-platform projections for the Canvas terrain."""
import json
from pathlib import Path

import numpy as np

root = Path('web/assets/terrain')
data=(root/'scene.bin').read_bytes()
platforms=[]
offset=0
for batch in json.loads((root/'scene.json').read_text()):
    count=batch['count']
    # The Canvas renderer only needs these two flat batches, not the full
    # WebGL scene. Fit UVs to map coordinates and retain the triangle mask.
    if batch['name'] in ('SideA_Albedo_high','SideB_Albedo_high'):
        verts=np.frombuffer(data,'<i2',count*5,offset).reshape((-1,5))
        xy=50+verts[:,[0,2]]/[256*1.11,-256*1.11]
        uv=np.c_[verts[:,3]/2048,1-verts[:,4]/2048,np.ones(count)]
        matrix=np.linalg.lstsq(uv,xy,rcond=None)[0]
        assert abs(uv@matrix-xy).max()<.005
        triangles=np.frombuffer(data,'<u2',batch['indices'],offset+count*10)
        platforms.append(dict(key=batch['key'],matrix=matrix.flatten().round(6).tolist(),
                              points=uv[:,:2].round(5).tolist(),indices=triangles.tolist()))
    offset+=count*10+2*batch['indices']
assert len(platforms)==2
(root/'platforms.js').write_text('export const platforms='+json.dumps(platforms,separators=(',',':'))+'\n')
