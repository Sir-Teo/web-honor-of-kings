"""Selected shipped GradientColor/CUIMirror rules on Image Simple/Sliced quads.
Vertex coordinates are top-left pixels; colors are quantized Color32 at effect boundary.
"""
import copy,math
from PIL import Image

def build(quads,size,color,components,border,image_type):
 w,h=size;rgba=[round(max(0,min(1,color[k]))*255)for k in 'rgba'];mesh=[]
 for q in quads:
  x,y,qw,qh=q['target'];a,b,aw,ah=q['atlasBottomLeft']
  mesh.append([{'p':[px,py],'uv':[u,v],'c':rgba[:]}for px,py,u,v in [(x,y,a,b+ah),(x+qw,y,a+aw,b+ah),(x+qw,y+qh,a+aw,b),(x,y+qh,a,b)]])
 for comp in components:
  d=comp['data'];kind=comp['script']
  if not d.get('m_Enabled',1):continue
  if kind=='GradientColor':
   assert d['direction']in[0,1,2]
   vs=[v for q in mesh for v in q];xs=[v['p'][0]for v in vs];ys=[v['p'][1]for v in vs]
   x0,x1,y0,y1=(0,w,0,h)if d['m_fitRectTransform']else(min(xs),max(xs),min(ys),max(ys))
   for v in vs:
    tx=(v['p'][0]-x0)/(x1-x0)if x1!=x0 else 0;ty=(y1-v['p'][1])/(y1-y0)if y1!=y0 else 0
    def lerp(a,b,t):return [a[k]+(b[k]-a[k])*max(0,min(1,t))for k in 'rgba']
    cy=lerp(d['colorBottom'],d['colorTop'],ty);cx=lerp(d['colorLeft'],d['colorRight'],tx);factor=cy if d['direction']==0 else cx if d['direction']==1 else[a*b for a,b in zip(cx,cy)]
    v['c']=[round(max(0,min(1,a/255*b))*255)for a,b in zip(v['c'],factor)]
  elif kind=='CUIMirror':
   t=d['m_MirrorType'];assert t in[0,1,2]and not d['m_isSpecialMirror']
   def scale(p,extent,b):
    # SlicedScale 0x447578c: retain near border; compress middle/far edge.
    if image_type==0:return p/2
    if extent/2<b and p>=extent/2:return extent/2
    if p<=b+1:return p
    if p<=extent/2+1 or p>=extent-1:return p/2
    return p/2-b/2
   for q in mesh:
    for v in q:
     if t in[0,2]:v['p'][0]=scale(v['p'][0],w,border[0])
     if t in[1,2]:v['p'][1]=h-scale(h-v['p'][1],h,border[1])
   for axis in ([0]if t==0 else[1]if t==1 else[0,1]):
    reflected=copy.deepcopy(mesh)
    for q in reflected:
     for v in q:v['p'][axis]=size[axis]-v['p'][axis]
    mesh+=reflected
 return mesh

def raster(atlas,size,mesh):
 canvas=Image.new('RGBA',size);dest=canvas.load()
 for q in mesh:
  # Native effects preserve axis-aligned rectangles, with UV/color attributes attached.
  tl,tr,br,bl=sorted(q,key=lambda v:(v['p'][1],v['p'][0]))[0:2]+sorted(q,key=lambda v:(-v['p'][1],-v['p'][0]))[0:2]
  x,y=tl['p'];qw=tr['p'][0]-x;qh=bl['p'][1]-y
  if qw<=0 or qh<=0:continue
  u,v=tl['uv'];du=tr['uv'][0]-u;dv=bl['uv'][1]-v
  sample=atlas.transform(size,Image.Transform.AFFINE,(du/qw,0,u-x*du/qw,0,-dv/qh,atlas.height-v+y*dv/qh),Image.Resampling.BILINEAR).load()
  for py in range(max(0,math.ceil(y-.5)),min(size[1],math.ceil(y+qh-.5))):
   fy=(py+.5-y)/qh
   for px in range(max(0,math.ceil(x-.5)),min(size[0],math.ceil(x+qw-.5))):
    fx=(px+.5-x)/qw
    # Native triangles TL/TR/BL then TR/BR/BL. Affine colors on each triangle.
    if fx+fy<=1:weights=(1-fx-fy,fx,0,fy)
    else:weights=(0,1-fy,fx+fy-1,1-fx)
    colors=[sum(a['c'][i]*b for a,b in zip([tl,tr,br,bl],weights))for i in range(4)]
    dest[px,py]=tuple(round(a*b/255)for a,b in zip(sample[px,py],colors))
 return canvas
