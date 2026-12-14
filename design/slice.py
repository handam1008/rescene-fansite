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
    # 옆 칸에서 넘어온 가는 조각 지우기 (칸 가장자리에 붙은 작은 덩어리)
    for k,x in enumerate(cells):
        a=np.array(x);al=a[:,:,3]>0
        lab,n=ndimage.label(al)
        if n>1:
            sizes=ndimage.sum(al,lab,range(1,n+1));big=sizes.max()
            for i,sz in enumerate(sizes,1):
                ys,xs=np.nonzero(lab==i)
                if sz<big*0.05 and (xs.min()<=1 or xs.max()>=al.shape[1]-2): a[lab==i,3]=0
            cells[k]=Image.fromarray(a,'RGBA')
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
# 소품 위치용: 그림마다 머리 꼭대기와 머리 너비 (index.html의 ANC에 넣음)
import glob,json,re
A={}
for f in sorted(glob.glob(O+'*.webp')):
    n=f.split('/')[-1][:-5]
    if n.startswith(('prop','egg','star')):continue
    a=np.array(Image.open(f).convert('RGBA'))[:,:,3]>128;H,W=a.shape
    t=int(np.argmax(a.sum(1)>W*0.25));ys,xs=np.nonzero(a[t:t+int(H*0.3)])
    A[n]=[round(t/H,3),round(float(np.percentile(xs,8))/W,3),round(float(np.percentile(xs,92))/W,3)]
p='design/proto/index.html';s=open(p).read()
s=re.sub(r'const ANC=\{.*?\};','const ANC='+json.dumps(A)+';',s,count=1)
open(p,'w').write(s)
