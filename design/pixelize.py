# 시제품용 그림을 도트 그림으로 변환: proto/img/*.webp -> proto/px/*.png
# 줄이기 → 색 줄이기 → 외톨이 픽셀 정리 → 바깥 테두리 1칸을 진한 갈색으로
from PIL import Image
import numpy as np, glob, os
from collections import Counter
INK=(59,36,24,255)
def H(n):
    for k,v in (('baby',44),('child',54),('egg',40),('prop',28),('star',44)):
        if n.startswith(k):return v
    return 64
def clean(a):
    h,w,_=a.shape;out=a.copy()
    for y in range(h):
        for x in range(w):
            if a[y,x,3]==0:continue
            nb=[tuple(a[y+dy,x+dx]) for dy,dx in((1,0),(-1,0),(0,1),(0,-1)) if 0<=y+dy<h and 0<=x+dx<w and a[y+dy,x+dx,3]]
            me=tuple(a[y,x])
            if int(a[y,x,0])+int(a[y,x,1])+int(a[y,x,2])<270:continue  # 눈·선은 지키기
            if nb and me not in nb:out[y,x]=Counter(nb).most_common(1)[0][0]
    return out
for f in glob.glob('proto/img/*.webp'):
    n=os.path.basename(f)[:-5];im=Image.open(f).convert('RGBA')
    h=H(n);w=max(1,round(im.width*h/im.height))
    s=im.resize((w,h),Image.BOX)
    # 눈·선처럼 진한 부분은 줄이면 흐려지니, 칸 안에 진한 픽셀이 꽤 있으면 진하게 남김
    big=np.array(im);dk=((big[...,:3].sum(2)<200)&(big[...,3]>200)).astype(np.uint8)*255
    dk=np.array(Image.fromarray(dk).resize((w,h),Image.BOX))>70
    al=np.array(s.getchannel('A'))>110
    rgb=Image.new('RGB',s.size,(255,255,255));rgb.paste(s,mask=s.getchannel('A'))
    q=np.array(rgb.quantize(colors=24,method=Image.MEDIANCUT,dither=Image.Dither.NONE).convert('RGBA'))
    q[~al]=0
    lite=np.array(rgb).astype(int).sum(2)>330
    q[dk&al&lite]=INK
    q=clean(q)
    # 바깥 테두리
    m=q[...,3]>0;edge=m&~(np.roll(m,1,0)&np.roll(m,-1,0)&np.roll(m,1,1)&np.roll(m,-1,1))
    q[edge]=INK
    Image.fromarray(q).save(f'proto/px/{n}.png')
