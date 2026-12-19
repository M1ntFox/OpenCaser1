"""Гардероб: надевает векторные костюмы на Lottie-анимации подарков Telegram.
Рисунки задаются в координатах кадра REF (512x512), дальше двигаются вместе с игрушкой.

heroes.py — Пепе и медведь (Человек-паук, Гринч, Джокер, Дед Мороз, Дэдпул, Снегурочка)
dogs.py   — псы и тёмный набор; собрать заново: python tools/gifts/costumes/dogs.py demon spider ...
            готовые .tgs кладёт в tools/gifts/own, дальше tools/gifts/build.py
Нужны: pip install numpy opencv-python pillow rlottie-python
"""
import sys, tempfile, urllib.parse, urllib.request
import gzip,json,copy,re,os,tempfile
import numpy as np
def base(gift,model=None):
    """исходная анимация подарка (скачивается один раз во временную папку)"""
    q=urllib.parse.quote; f=os.path.join(tempfile.gettempdir(),'gift_'+re.sub(r'\W+','_',gift+'_'+(model or ''))+'.tgs')
    if not os.path.exists(f):
        u='https://api.changes.tg/'+(f'model/{q(gift)}/{q(model)}.tgs' if model else f'original/{q(gift)}.tgs')
        open(f,'wb').write(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=15).read())
    return f
rgb=lambda h:[int(h[i:i+2],16)/255 for i in(1,3,5)]
def bez(x1,y1,x2,y2,x):
    lo,hi=0.,1.
    for _ in range(30):
        m=(lo+hi)/2; bx=3*(1-m)**2*m*x1+3*(1-m)*m*m*x2+m**3
        if bx<x: lo=m
        else: hi=m
    m=(lo+hi)/2; return 3*(1-m)**2*m*y1+3*(1-m)*m*m*y2+m**3
one=lambda v:float(v[0] if isinstance(v,list) else v)
def at(p,t):
    """значение свойства в момент t (число, вектор или контур)"""
    if not p.get('a'): return p['k']
    K=p['k']; g=lambda k:k['s']
    if t<=K[0]['t']: return g(K[0])
    for a,b in zip(K,K[1:]):
        if t<b['t']:
            u=(t-a['t'])/(b['t']-a['t']); e=a.get('e') or b['s']
            if a.get('h'): return a['s']
            if 'o' in a: u=bez(one(a['o']['x']),one(a['o']['y']),one(a['i']['x']),one(a['i']['y']),u)
            mix=lambda x,y:(np.array(x,float)*(1-u)+np.array(y,float)*u).tolist()
            if isinstance(a['s'][0],dict): return {**a['s'][0],**{k:mix(a['s'][0][k],e[0][k]) for k in 'vio'}}
            return mix(a['s'],e)
    return K[-1].get('s') or K[-2].get('e')
def mat(ks,t):
    f=lambda k,d:np.array(at(ks[k],t) if k in ks else d,float).reshape(-1)
    p,a,s=f('p',[0,0]),f('a',[0,0]),f('s',[100,100])/100; r=np.radians(f('r',[0])[0]); c,n=np.cos(r),np.sin(r)
    L=np.array([[c,-n],[n,c]])@np.diag(s[:2]); M=np.eye(3); M[:2,:2]=L; M[:2,2]=p[:2]-L@a[:2]; return M
ap=lambda M,P:np.asarray(P,float)@M[:2,:2].T+M[:2,2]
ctrl=lambda q:np.stack([np.array(q['v'],float),np.array(q['v'],float)+np.array(q['i'],float),np.array(q['v'],float)+np.array(q['o'],float)],1) # n,3,2
def unctrl(C,c): C=np.round(C,2); return dict(v=C[:,0].tolist(),i=np.round(C[:,1]-C[:,0],2).tolist(),o=np.round(C[:,2]-C[:,0],2).tolist(),c=bool(c))
def sample(q,n=10):
    C=ctrl(q); m=len(C); t=np.linspace(0,1,n,endpoint=False)[:,None]; o=[]
    for i in range(m if q['c'] else m-1): a,b,c,d=C[i,0],C[i,2],C[(i+1)%m,1],C[(i+1)%m,0]; o.append((1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d)
    return np.concatenate(o)
# ---------- контуры ----------
def curve(pts,closed=True,k=.17):
    """гладкая линия через точки; точка с третьим элементом — острый угол"""
    P=np.array([p[:2] for p in pts],float); cr=[len(p)>2 for p in pts]; n=len(P); C=np.zeros((n,3,2))
    for i in range(n):
        a,b=P[(i-1)%n] if closed or i else P[i],P[(i+1)%n] if closed or i<n-1 else P[i]; d=b-a; la,lb=np.linalg.norm(P[i]-a),np.linalg.norm(b-P[i]); s=la+lb+1e-6
        if cr[i]: C[i]=[P[i],P[i]+(a-P[i])*.25,P[i]+(b-P[i])*.25]
        else: C[i]=[P[i],P[i]-d*k*2*la/s,P[i]+d*k*2*lb/s]
    return C,closed
def ell(x,y,rx,ry,rot=0):
    k=.5523; B=np.array([[[0,-1],[-k,-1],[k,-1]],[[1,0],[1,-k],[1,k]],[[0,1],[k,1],[-k,1]],[[-1,0],[-1,k],[-1,-k]]])*[rx,ry]; c,s=np.cos(np.radians(rot)),np.sin(np.radians(rot)); return B@np.array([[c,s],[-s,c]])+[x,y],True
def poly(pts,closed=True): P=np.array(pts,float); return np.repeat(P[:,None],3,1),closed
def flat(C,closed): return sample(dict(unctrl(C,closed)),14)
def fluffy(cv_,bump=24,amp=.42):
    """меховой край: волнистый контур"""
    C,cl=cv_; P=flat(C,cl); P=np.r_[P,P[:1]]; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; n=max(5,round(d[-1]/bump)); s=np.linspace(0,d[-1],n+1)[:-1]; Q=np.c_[np.interp(s,d,P[:,0]),np.interp(s,d,P[:,1])]
    ar=np.sum(Q[:,0]*np.roll(Q[:,1],-1)-np.roll(Q[:,0],-1)*Q[:,1]); sg=1 if ar>0 else -1; O=np.zeros((n,3,2))
    for i in range(n):
        nx,pv=Q[(i+1)%n],Q[i-1]; e=nx-Q[i]; f=Q[i]-pv; N=lambda v:np.array([v[1],-v[0]])*sg
        O[i]=[Q[i],Q[i]-f*.12+N(f)*amp*1.25,Q[i]+e*.12+N(e)*amp*1.25]
    return O,True
def flake(x,y,r,rot=0):
    o=[]
    for k in range(6):
        a=np.radians(rot+k*60); d=np.array([np.cos(a),np.sin(a)]); c=np.array([x,y]); o.append(poly([c,c+d*r],False))
        for s in(-1,1): b=a+s*.95; o.append(poly([c+d*r*.58,c+d*r*.58+np.array([np.cos(b),np.sin(b)])*r*.36],False))
    return o
def star(x,y,r,n=5,k=.45,rot=-90): return poly([(x+(r if i%2==0 else r*k)*np.cos(np.radians(rot+i*180/n)),y+(r if i%2==0 else r*k)*np.sin(np.radians(rot+i*180/n))) for i in range(2*n)])
# ---------- краски ----------
V=lambda k:{'a':0,'k':k}
def fl(c,o=100): return {'ty':'fl','c':V(rgb(c)+[1]),'o':V(o),'r':1}
def st(c,w,o=100): return {'ty':'st','c':V(rgb(c)+[1]),'o':V(o),'w':V(w),'lc':2,'lj':2}
class GF:
    def __init__(s,c,a,b,radial=False,al=None): s.c,s.a,s.b,s.r,s.al=c,a,b,radial,al
def gf(g,f):
    n=len(g.c); k=sum([[i/(n-1)]+rgb(c) for i,c in enumerate(g.c)],[])+(sum([[i/(len(g.al)-1),v] for i,v in enumerate(g.al)],[]) if g.al else []); a,b=f([g.a,g.b]); return {'ty':'gf','o':V(100),'r':1,'g':{'p':n,'k':V(k)},'s':V(a.tolist()),'e':V(b.tolist()),'t':2 if g.r else 1,'h':V(0),'a':V(0)}
I_={'ty':'tr','p':V([0,0]),'a':V([0,0]),'s':V([100,100]),'r':V(0),'o':V(100)}
def S(paths,fill=None,line=None,w=8,o=100):
    if isinstance(paths,tuple): paths=[paths]
    return dict(p=paths,f=fill,l=line,w=w,o=o)
def ramp(cs):
    xs=np.linspace(0,1,len(cs)); C=np.array([rgb(c) for c in cs]); return lambda l:[float(np.interp(l,xs,C[:,i])) for i in range(3)]
class Toy:
    def __init__(s,tgs,ref):
        s.j=json.loads(gzip.open(tgs).read()); s.ref=ref; s.L=s.j['layers']; s.n=500; s.top={}; s.orig=copy.deepcopy(s.L)
    def put(s,l,above,below=False):
        """каждый следующий рисунок над тем же слоем ложится поверх предыдущего"""
        z=above if below else s.top.get(above,above); s.L.insert(next(k for k,x in enumerate(s.L) if x['ind']==z)+(1 if below else 0),l)
        if not below: s.top[above]=l['ind']
    def l(s,i): return next(x for x in s.L if x['ind']==i)
    def o(s,i): return next(x for x in s.orig if x['ind']==i)
    def world(s,i,t):
        l=s.o(i); M=mat(l['ks'],t); return s.world(l['parent'],t)@M if l.get('parent') else M
    def paths(s,i):
        out=[]
        def go(it,T):
            tr=next((x for x in it if x['ty']=='tr'),None); M=T@mat({k:v for k,v in tr.items() if k in 'pasr'},0) if tr else T
            for x in it:
                if x['ty']=='gr': go(x['it'],M)
                if x['ty']=='sh': out.append((x['ks'],M))
        go(s.o(i)['shapes'],np.eye(3)); return out
    def tint(s,i,cs,lo=.12,hi=.8,skip=()):
        """перекрасить слой по яркости"""
        R=ramp(cs)
        def c3(c): l=.3*c[0]+.59*c[1]+.11*c[2]; return R(np.clip((l-lo)/(hi-lo),0,1))
        def go(o):
            if isinstance(o,list): [go(x) for x in o]; return
            if not isinstance(o,dict): return
            if o.get('ty') in('fl','st'): o['c']=V(c3(at(o['c'],0))+[1])
            elif o.get('ty') in('gf','gs'):
                p=o['g']['p']
                for k in ([o['g']['k']] if not o['g']['k'].get('a') else o['g']['k']['k']):
                    f='k' if 'k' in k else 's'
                    for q in range(p): k[f][q*4+1:q*4+4]=c3(k[f][q*4+1:q*4+4])
            [go(v) for v in o.values()]
        for x in([i] if isinstance(i,int) else i): go(s.l(x)['shapes'])
    def hide(s,*ii):
        for i in ii: s.l(i)['shapes']=[]
    def feats(s,host,parts,t):
        """точки опорных контуров в координатах слоя host в момент t"""
        B=np.linalg.inv(s.world(host,t)); P=[]
        for i,k in parts: ks,M=s.paths(i)[k]; q=at(ks,t); q=q[0] if isinstance(q,list) else q; P.append(ap(B@s.world(i,t)@M,sample(q,6)))
        return np.concatenate(P)
    def add(s,above,host,shapes,guide=None,mode='affine',clip=None,reg=2.,name='x',below=False,pulse=None):
        """слой с рисунками, привязанный к host. guide: [(слой, № контура)] — за деформацией чего следовать"""
        inv=np.linalg.inv(s.world(host,s.ref)); times=[s.ref]; ease=None
        if guide:
            g=next((s.paths(i)[k][0] for i,k in guide if s.paths(i)[k][0].get('a')),None)
            if g: times=[k['t'] for k in g['k']]; ease=g['k']
            P0=s.feats(host,guide,s.ref); F=[]
            for t in times:
                Q=s.feats(host,guide,t)
                if mode=='affine':
                    A=np.linalg.lstsq(np.c_[P0,np.ones(len(P0))],Q,rcond=None)[0]; F.append(lambda X,A=A:np.c_[X,np.ones(len(X))]@A)
                else:
                    U=lambda r2:r2*np.log(r2+1e-9)*.5; D=lambda A,B:((A[:,None]-B[None])**2).sum(-1)/1e4; n=len(P0); K=U(D(P0,P0))+np.eye(n)*reg*.02; Z=np.c_[np.ones(n),P0/100]; X_=np.linalg.solve(np.block([[K,Z],[Z.T,np.zeros((3,3))]]),np.r_[Q,np.zeros((3,2))])
                    F.append(lambda X,X_=X_:U(D(X,P0))@X_[:n]+np.c_[np.ones(len(X)),X/100]@X_[n:])
        else: F=[lambda X:X]
        def path(C,cl):
            L0=ap(inv,C.reshape(-1,2)); Q=[unctrl(f(L0).reshape(C.shape),cl) for f in F]
            if len(Q)==1: return {'ty':'sh','ks':V(Q[0])}
            K=[]
            for q,t,e in zip(Q,times,ease):
                k={'t':t,'s':[q]}; [k.__setitem__(x,e[x]) for x in('i','o') if x in e]; K.append(k)
            return {'ty':'sh','ks':{'a':1,'k':K}}
        fr=lambda X:F[0](ap(inv,X)); G=[]
        for sh in shapes: # первый рисунок — нижний
            it=[path(C,cl) for C,cl in sh['p']]
            if sh['l']: it.append(st(sh['l'],sh['w']))
            if sh['f'] is not None: it.append(gf(sh['f'],fr) if isinstance(sh['f'],GF) else fl(sh['f']))
            G.insert(0,{'ty':'gr','it':it+[{**I_,'o':V(sh['o'])}]})
        s.n+=1; l={'ddd':0,'ind':s.n,'ty':4,'nm':name,'sr':1,'ks':{'o':V(100),'r':V(0),'p':V([0,0,0]),'a':V([0,0,0]),'s':V([100,100,100])},'ao':0,'shapes':G,'ip':s.j['ip'],'op':s.j['op'],'st':0,'bm':0,'parent':host}
        if clip is not None:
            ks,M=s.paths(host)[clip]; assert np.allclose(M,np.eye(3)) or True
            def mv(q): return unctrl(ap(M,ctrl(q).reshape(-1,2)).reshape(-1,3,2),True)
            ks=copy.deepcopy(ks)
            if ks.get('a'):
                for k in ks['k']:
                    for z in('s','e'):
                        if k.get(z): k[z]=[mv(k[z][0])]
            else: ks['k']=mv(ks['k'])
            l['masksProperties']=[{'inv':False,'mode':'a','pt':ks,'o':V(100),'x':V(0),'nm':'m'}]; l['hasMask']=True
        if pulse:
            a,b=s.j['ip'],s.j['op']; m=pulse[2] if len(pulse)>2 else 2; T=np.linspace(a,b,2*m+1); l['ks']['o']={'a':1,'k':[{'t':float(round(x)),'s':[pulse[k%2]],'i':{'x':[.5],'y':[1]},'o':{'x':[.5],'y':[0]}} for k,x in enumerate(T)]}
        s.put(l,above,below)
        return s.n
    def gi(s,i,name):
        """номер первого контура внутри группы слоя"""
        n=0
        def cnt(it): return sum(cnt(x['it']) if x['ty']=='gr' else x['ty']=='sh' for x in it)
        for g in s.o(i)['shapes']:
            if g.get('nm')==name: return n
            n+=cnt(g['it']) if g['ty']=='gr' else 0
        raise KeyError(name)
    def drop(s,i,*names): s.l(i)['shapes']=[g for g in s.l(i)['shapes'] if g.get('nm') not in names]
    def split(s,i,names):
        """вынести группы слоя в новый слой поверх"""
        l=copy.deepcopy(s.l(i)); s.n+=1; l['ind']=s.n; l['shapes']=[g for g in l['shapes'] if g.get('nm') in names]; s.drop(i,*names); o=copy.deepcopy(l); o['shapes']=copy.deepcopy(l['shapes']); s.L.insert(next(k for k,x in enumerate(s.L) if x['ind']==i),l); s.orig.append(o); return s.n
    def spark(s,above,x,y,dx,dy,t0,t1,r=6,c='#FF4A2A',below=False):
        """искра: появляется, летит, гаснет"""
        e=lambda t,v:{'t':t,'s':v,'i':{'x':.6,'y':1},'o':{'x':.4,'y':0}}; es=lambda t,v:{'t':round(t),'s':[v,v,100],'i':{'x':[.6]*3,'y':[1]*3},'o':{'x':[.4]*3,'y':[0]*3}}; t0,t1=round(t0),round(t1); s.n+=1
        it=lambda C,f:{'ty':'gr','it':[{'ty':'sh','ks':V(unctrl(*C))},f,copy.deepcopy(I_)]}; G=gf(GF([c,c],(0,0),(r*2.6,0),True,[.55,0]),lambda X:np.array(X,float))
        l={'ddd':0,'ind':s.n,'ty':4,'nm':'spark','sr':1,'ks':{'o':V(100),'r':V(0),'p':{'a':1,'k':[e(t0,[x,y,0]),e(t1,[x+dx,y+dy,0])]},'a':V([0,0,0]),'s':{'a':1,'k':[es(t0,0),es(t0+(t1-t0)*.25,100),es(t0+(t1-t0)*.6,80),es(t1,0)]}},'ao':0,'shapes':[it(ell(0,0,r*.5,r*.5),fl('#FFE9B0')),it(ell(0,0,r*2.6,r*2.6),G)],'ip':t0,'op':t1,'st':0,'bm':0}
        s.put(l,above,below)
    def lines(s,i,above=None,skip=()):
        """повторить обводку и блики слоя поверх вставок"""
        l=copy.deepcopy(s.l(i)); s.n+=1; l['ind']=s.n
        def go(it): return [({**x,'it':go(x['it'])} if x['ty']=='gr' else x) for x in it if x['ty'] not in('fl','gf') and x.get('nm') not in skip]
        l['shapes']=go(l['shapes']); s.put(l,above or i); return s.n
    def fit(s,k,dx=0,dy=0,c=(256,490)):
        for x in s.L:
            if not x.get('parent'): x['parent']=999
        s.L.append({'ddd':0,'ind':999,'ty':3,'nm':'fit','sr':1,'ks':{'o':V(0),'r':V(0),'p':V([c[0]+dx,c[1]+dy,0]),'a':V([c[0],c[1],0]),'s':V([k*100,k*100,100])},'ao':0,'ip':s.j['ip'],'op':s.j['op'],'st':0,'bm':0})
    def save(s,f):
        def fin(o):
            # у последнего ключа не должно быть i/o, иначе rlottie гасит всю анимацию
            if isinstance(o,list): [fin(x) for x in o]
            elif isinstance(o,dict):
                if o.get('a')==1 and isinstance(o.get('k'),list) and len(o['k'])>1 and isinstance(o['k'][-1],dict) and 's' in o['k'][-1]: [o['k'][-1].pop(z,None) for z in 'io']
                [fin(x) for x in o.values()]
        fin(s.j)
        with gzip.open(f,'wb') as h: h.write(json.dumps(s.j,separators=(',',':')).encode())
        return f
def glow(x,y,r,c,a=.8): return S(ell(x,y,r,r),GF([c,c,c],(x,y),(x+r,y),True,[a,a*.35,0]))
def shots(tgs,ks=(0,.2,.4,.55,.75),size=300,bg=(240,242,250)):
    from rlottie_python import LottieAnimation; import cv2
    a=LottieAnimation.from_tgs(tgs); n=a.lottie_animation_get_totalframe(); o=[]
    for k in ks:
        x=np.asarray(a.render_pillow_frame(frame_num=int(k*n),width=512,height=512).convert('RGBA')).astype(np.float32); al=x[...,3:]/255; o.append(cv2.resize(np.clip(x[...,:3]+np.array(bg)*(1-al),0,255).astype(np.uint8),(size,size),interpolation=cv2.INTER_AREA))
    return np.hstack(o)
