"""Approximate walkable ground from uncovered pixels in the shipped terrain texture."""
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import binary_closing, binary_dilation, binary_opening, label

root = Path('web/assets/terrain')
image = Image.open(root/'ground.webp').resize((200,200))
holes = np.asarray(image).max(axis=2)<27
blocked = binary_dilation(binary_closing(binary_opening(holes)))
blocked[:4,:] = blocked[-4:,:] = True
blocked[:,:4] = blocked[:,-4:] = True
# The corner platforms are separate SideA/B meshes, absent from ground.webp.
# Keep a solid perimeter for the pathfinder's unchecked neighbour lookups.
from fountain import inset, radius
y,x = (np.indices(blocked.shape)+.5)/2
platform = (x-inset)**2+(y-100+inset)**2 <= radius**2
blocked[platform | platform[::-1,::-1]] = False
blocked[0,:] = blocked[-1,:] = blocked[:,0] = blocked[:,-1] = True
rows = [''.join('#' if cell else '.' for cell in row) for row in blocked]
(root/'walk.js').write_text("export const rows=\u0060"+'\n'.join(rows)+"\u0060.split('\\n')\n")

# Project the bases of the interactive grass meshes onto a finer grid so
# narrow river patches stay separate from decorative foliage and terrain.

side=400
grass=np.zeros((side,side),bool)
data=(root/'scene.bin').read_bytes()
offset=0
for batch in json.loads((root/'scene.json').read_text()):
    count=batch['count']
    if 'InteractiveGrass' in batch['name']:
        verts=np.frombuffer(data,'<i2',count*5,offset).reshape((-1,5))
        x,height,z=verts[:,:3].T/(256*1.11)
        base=height<.32
        grass[((50-z[base])*4).astype(int),((50+x[base])*4).astype(int)]=True
    offset+=count*10+2*batch['indices']
patches,n=label(binary_opening(binary_closing(grass,iterations=2)))
patches[np.bincount(patches.ravel())[patches]<32]=0
patches,n=label(patches>0)
assert 0<n<256
spans=[]
for y,row in enumerate(patches):
    for start in np.flatnonzero((row!=0)&(row!=np.roll(row,1))):
        end=start+1
        while end<side and row[end]==row[start]:end+=1
        spans.append([int(row[start]),int(y*side+start),int(y*side+end)])
(root/'brush.js').write_text('export const side='+str(side)+'\nexport const spans='+json.dumps(spans,separators=(',',':'))+'\n')
print(n,'grass patches')
