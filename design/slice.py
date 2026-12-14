# 시트 이미지를 칸별로 자르고 흰 배경을 투명하게 만든다
import numpy as np
from PIL import Image
from scipy import ndimage
A='design/art/'; O='design/proto/img/'
M=['wonee','liv','minami','may','zena']
def clear(im):
    a=np.array(im.convert('RGB')).astype(int)
    white=(a.min(axis=2)>232)
    lab,_=ndimage.label(white)
    edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    bg=np.isin(lab,list(edge))
    alpha=np.where(bg,0,255).astype(np.uint8)
    # 외곽 경계 부드럽게
    alpha=ndimage.uniform_filter(alpha.astype(float),3).astype(np.uint8)
    rgba=np.dstack([a.astype(np.uint8),alpha])
    return Image.fromarray(rgba,'RGBA')
def sheet(name,cols,rows,names,pad=6):
    im=clear(Image.open(A+name+'.webp')); W,H=im.size
    cells=[]
    for r in range(rows):
        for c in range(cols):
            cells.append(im.crop((c*W//cols,r*H//rows,(c+1)*W//cols,(r+1)*H//rows)))
    boxes=[x.getbbox() for x in cells]
    l=min(b[0] for b in boxes)-pad;t=min(b[1] for b in boxes)-pad
    R=max(b[2] for b in boxes)+pad;B=max(b[3] for b in boxes)+pad
    for x,n in zip(cells,names):
        x.crop((max(l,0),max(t,0),R,B)).save(O+n+'.webp',quality=88)
sheet('egg',4,1,['egg-0','egg-1','egg-2','egg-3'])
sheet('baby',5,1,['baby-'+m for m in M])
sheet('child',5,1,['child-'+m for m in M])
sheet('members-final',5,1,['adult-'+m for m in M])
sheet('props',5,1,['prop-beret','prop-crown','prop-cat','prop-stick','prop-phones'])
E=['idle','happy','eat','sleep','bored','glad','sick','critical']
for m,f in zip(M,['wonee','liv','minami','may','zena']):
    sheet('expr-'+f,4,2,[f'{m}-{e}' for e in E])
s=clear(Image.open(A+'star.webp')); s.crop(s.getbbox()).save(O+'star.webp',quality=88)
Image.open(A+'bg-stage.webp').convert('RGB').save(O+'bg-stage.jpg',quality=85)
