# 2차 도트 그림(art-px2, 1배 PNG)을 잘라 proto/px에 넣는다. 8배 그림은 1배로 줄이고, 흰 배경은 투명하게 만든다
import numpy as np, glob, json, re
from PIL import Image
from scipy import ndimage
A='design/art-px2/'; O='design/proto/px/'
M=['wonee','liv','minami','may','zena']
def load(n):
    im=Image.open(A+n+'.png').convert('RGBA')
    if im.width>600: im=im.resize((im.width//8,im.height//8),Image.NEAREST)
    a=np.array(im)
    if a[0,0,3]==255:  # 흰 배경: 가장자리에 닿은 흰 덩어리만 지운다
        lab,_=ndimage.label(a[:,:,:3].min(2)>240)
        edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
        a[np.isin(lab,list(edge)),3]=0
    a[a[:,:,3]<128,3]=0; a[a[:,:,3]>0,3]=255
    return a
def tidy(c):  # 옆 칸에서 넘어온 작은 조각 지우기
    c=c.copy();lab,k=ndimage.label(c[:,:,3]>0,structure=np.ones((3,3)))
    if k>1:
        sz=ndimage.sum(c[:,:,3]>0,lab,range(1,k+1))
        for i,v in enumerate(sz,1):
            if v<sz.max()*0.05: c[lab==i,3]=0
    return c
def save(cells,names,pad=1,clean=False):
    if clean: cells=[tidy(c) for c in cells]
    bb=[Image.fromarray(c).getbbox() for c in cells]
    t=min(b[1] for b in bb); B=max(b[3] for b in bb)
    w=max(b[2]-b[0] for b in bb)+2*pad
    for c,b,n in zip(cells,bb,names):
        out=np.zeros((B-t+2*pad,w,4),np.uint8); x=(w-(b[2]-b[0]))//2
        out[pad:pad+B-t,x:x+b[2]-b[0]]=c[t:B,b[0]:b[2]]
        Image.fromarray(out).save(O+n+'.png')
def grid(n,cols,rows,names,clean=False):
    a=load(n);H,W=a.shape[:2]
    save([a[r*H//rows:(r+1)*H//rows,c*W//cols:(c+1)*W//cols] for r in range(rows) for c in range(cols)],names,clean=clean)
def blobs(n,names):  # 빈 세로줄 구간 중 가장 넓은 틈으로 나눈다
    a=load(n);col=a[:,:,3].max(0)>0;xs=np.nonzero(col)[0]
    lab,k=ndimage.label(~col[xs[0]:xs[-1]+1]); gaps=ndimage.find_objects(lab)
    gaps=sorted(gaps,key=lambda g:g[0].stop-g[0].start)[-(len(names)-1):] if len(names)>1 else []
    cuts=[xs[0]]+sorted(xs[0]+(g[0].start+g[0].stop)//2 for g in gaps)+[xs[-1]+1]
    assert len(gaps)==len(names)-1,(n,len(gaps))
    save([a[:,cuts[i]:cuts[i+1]] for i in range(len(names))],names)
grid('adult',5,1,['adult-'+m for m in M],clean=True)
grid('child',5,1,['child-'+m for m in M],clean=True)
grid('baby',5,1,['baby-'+m for m in M])
grid('egg',4,1,['egg-0','egg-1','egg-2','egg-3'])
P=['meal','snack','poop','med','heart','skull','note','zzz','stick','phones','flower','gift']
blobs('props',['prop-'+p for p in P])
E=['idle','happy','eat','sleep','sick','bored','glad','critical']
for m in M: grid('expr-'+m,4,2,[f'{m}-{e}' for e in E])
s=load('star'); lab,k=ndimage.label(s[:,:,3].max(0)>0)
Image.fromarray(s[:,ndimage.find_objects(lab)[-1][0]]).crop(Image.fromarray(s[:,ndimage.find_objects(lab)[-1][0]]).getbbox()).save(O+'star.png')
Image.open(A+'bg-stage.png').convert('RGB').save(O+'bg-stage.png')
R={}
for f in sorted(glob.glob(O+'*.png')):
    n=f.split('/')[-1][:-4]
    if n.startswith(('prop','egg','star','bg')):continue
    a=np.array(Image.open(f).convert('RGBA'))[:,:,3]>128;H,W=a.shape
    t=int(np.argmax(a.sum(1)>W*0.25));ys,xs=np.nonzero(a[t:t+int(H*0.3)])
    R[n]=[round(t/H,3),round(float(np.percentile(xs,8))/W,3),round(float(np.percentile(xs,92))/W,3)]
p='design/proto/index.html';s=open(p).read()
s=re.sub(r'const ANC_PX=\{.*?\};','const ANC_PX='+json.dumps(R)+';',s,count=1,flags=re.S)
open(p,'w').write(s)
