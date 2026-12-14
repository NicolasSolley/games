"""Periodic height fields baked into 8-bit material maps, in game units."""
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree
rng=np.random.default_rng(162)
N=256
y,x=np.indices((N,N))/N
def noise(w,h=None):
    return map_coordinates(rng.standard_normal((h or w,w)),[y*(h or w),x*w],order=3,mode='grid-wrap')
def fracture(n):
    points=cKDTree(rng.random((n,2)),boxsize=1)
    d,_=points.query(np.stack((x+.009*noise(18),y+.009*noise(18)),axis=-1)%1,k=2)
    return np.exp(-((d[:,:,1]-d[:,:,0])*210)**2)
def bake(a,offset,depth):
    slope=(a-np.roll(a,1,1))*.7+(a-np.roll(a,1,0))*.3
    return np.clip(offset+a+slope*depth,80,255).astype('uint8')
fine=noise(180)
chips=fracture(24)*np.maximum(.1,noise(4)+.45)
cloud=noise(4)*13+noise(9)*8+noise(22)*7+noise(53)*5
edge=np.minimum.reduce([x,1-x,y,1-y])
tile=bake(cloud+fine*6-37*chips-61*np.exp(-edge*72)+13*np.exp(-((edge-.022)*115)**2),202,1.42)
grain=noise(6,82)*11+noise(11,155)*6+noise(4,7)*12+noise(16,42)*7
wood=bake(grain+11*np.sin((y+noise(4)*.018)*226.1947)-np.exp(-edge*110)*58,202,1)
rock=bake(cloud+noise(17,7)*18+fine*6-22*fracture(39),196,1.3)
with open('surfaces.bin','wb') as f:
 for material in (tile,wood,rock):f.write(material.tobytes())

# A cylindrical backdrop. Each octave repeats over one revolution.
from PIL import Image
H,W=256,2048
y,x=np.indices((H,W))/H
x=x/8
def rgba(rgb,alpha):
    layer=np.empty((H,W,4),dtype=np.uint8)
    layer[:,:,:3]=np.clip(rgb,0,255)
    layer[:,:,3]=np.clip(alpha*255,0,255)
    return Image.fromarray(layer)
clouds=noise(22,11)+.52*noise(66,33)+.27*noise(190,80)+.13*noise(550,220)
sun=np.exp(-((x-.527)**2*2500+(y-.29)**2*40))
out=rgba([255,247,211],.79*sun+.31*np.clip(clouds-.2,0,1)*np.clip(2.2-y*3,0,1))
for i in range(3):
    line=.44+.095*i
    for k in range(8):
        line+=map_coordinates(rng.normal(size=10<<k),[x[0]*(10<<k)],mode='grid-wrap')*.068*.57**k
    relief=y-line
    shade=(np.roll(line,4)-line)*900+noise(100,22)*5
    tint=np.array([101,139,147])-i*np.array([24,14,14])
    out=Image.alpha_composite(out,rgba(tint+shade[...,None],(relief>=0)*(.48+.14*i)*np.clip((.88-y)*4,0,1)))
out.save('horizon.webp',quality=90)
