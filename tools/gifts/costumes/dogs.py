from heroes import *
DOG=base('Resistance Dog'); CAP=base("Durov's Cap"); RING=base('Diamond Ring','Black Hole')
BLK=['#040406','#0B0A0F','#1D1B24','#322E3B','#8B8296']
class Dog(Toy):
    """1 нос 2 рот 3 голова 5,6 лапы 7,8 ноги 9 тело"""
    def __init__(t,hood,body=None,arms=None,legs=None,face=None,sole=None):
        super().__init__(DOG,60); body=body or hood; arms=arms or hood; legs=legs or body
        t.face=t.split(3,['Group 1','Group 10','Group 17','Group 11']); t.hole=t.split(3,['Group 12','Group 13'])
        t.drop(7,'Group 17'); t.tint([3],hood,.03,.42); t.tint(t.hole,[hood[0],hood[1]],.0,1); t.tint([4],[hood[0]]*2); t.tint([9],body,.03,.42); t.tint([5,6],arms,.03,.42); t.tint([7,8],legs,.03,.42)
        if face:
            t.tint(t.face,face,.4,1); t.tint(2,[face[0]]*2); L=t.l(3); al=L['shapes']; L['shapes']=[g for g in al if g.get('nm')=='Group 15']; t.tint(3,face,.4,1); L['shapes']=al
        if sole: t.clip(7,'Group 24',[S(poly([(0,300),(260,300),(260,512),(0,512)]),sole)]); t.lines(7,skip=('Group 25',))
        t.H=[(3,t.gi(3,'Group 14')),(3,t.gi(3,'Group 10'))]
    def o_(t,i): return {3:'Group 14',7:'Group 24',8:'Group 31',9:'Group 1'}.get(i) or [g['nm'] for g in t.o(i)['shapes'] if any(x['ty']=='gf' for x in g['it'])][-1]
    def clip(t,i,sh,g=None,**k): x=t.gi(i,g if isinstance(g,str) else t.o_(i)) if not isinstance(sh,str) else t.gi(i,sh); sh=g if isinstance(g,list) else sh; return t.add(i,i,sh,t.H if i==3 else [(i,x)],'tps' if i==3 else 'affine',clip=x,reg=6,**k)
    def on(t,above,sh,**k):
        """warp=True — гнётся по капюшону; над мордой — следует за мордой; иначе за всей головой"""
        if k.pop('warp',False): return t.add(above,3,sh,t.H,'tps',reg=8,**k)
        k.pop('mode',0); return t.add(above,3,sh,t.H[1:] if above==t.face else t.H,'affine',**k)
    def foot(t,sh,**k): return t.add(7,7,sh,[(7,t.gi(7,'Group 24'))],**k)
    def cuff(t,fill,line,hand=None,y=430,fur=False,w=20):
        for i,x0,x1 in((6,185,300),(5,290,385)):
            if hand: t.clip(i,[S(poly([(150,y+8),(400,y+2),(400,512),(150,512)]),hand)]); t.lines(i)
            c=curve([(x0+(8 if i==6 else 4),y-w/2),((x0+x1)/2,y-w/2-5),(x1-(14 if i==6 else 6),y-w/2-4),(x1-(6 if i==6 else 2),y+w/2-4),((x0+x1)/2,y+w/2+2),(x0+(14 if i==6 else 8),y+w/2+2)],k=.1); t.add(i,i,[S(fluffy(c,20) if fur else c,fill,line,6)],[(i,t.gi(i,t.o_(i)))])
def cloud(x,y,k,m=1): return [ell(x+a*k*m,y+b*k,c*k,d*k) for a,b,c,d in((-27,3,19,14),(-4,-11,23,19),(24,-1,18,14),(0,8,36,11),(40,9,14,7))]
def dog_akatsuki():
    t=Dog(['#050507','#0D0C12','#1F1D27','#343041','#8E86A0'],face=['#6E7F8C','#BBD0DC','#FFFFFF']); R=GF(['#FF3B3B','#B80A18'],(200,0),(200,400)); C=lambda L:sum([[S(cloud(*c),'#FFFFFF','#FFFFFF',11),S(cloud(*c),'#D8141F'),S([curve([(c[0]-20*c[2],c[1]+4*c[2]),(c[0]-12*c[2],c[1]-9*c[2]),(c[0]+2*c[2],c[1]-9*c[2]),(c[0]+4*c[2],c[1]+3*c[2]),(c[0]-5*c[2],c[1]+3*c[2])],False),curve([(c[0]+12*c[2],c[1]+8*c[2]),(c[0]+20*c[2],c[1]-1*c[2]),(c[0]+29*c[2],c[1]+5*c[2])],False)],None,'#7A0610',4)] for c in L],[])
    t.clip(3,C([(150,96,1.05),(106,262,.95),(258,74,.85,-1)])); t.clip(6,C([(242,390,1)])); t.clip(5,C([(338,410,.85,-1)])); t.clip(8,C([(438,412,1.05)])); t.lines(8)
    t.clip(9,[S(curve([(228,300),(262,300),(258,470),(232,470)]),'#C8141F')]); 
    # протектор
    b=curve([(96,196,1),(170,140),(262,128),(352,128),(378,180,1),(340,156),(262,160),(180,172),(100,232,1)]); t.on(3,[S(b,GF(['#2B3A66','#141C38'],(250,120),(250,200)),'#0A0E1E',7)],warp=True)
    t.on(3,[S(curve([(196,138,1),(262,126),(336,126,1),(342,160,1),(262,166),(200,176,1)],k=.12),GF(['#F4F7FB','#9AA6B6'],(260,120),(270,172)),'#4A5464',6),S([curve([(266,154),(256,146),(268,136),(282,142),(280,158),(262,164),(246,152)],False),poly([(282,142),(296,150),(282,156)],False)],None,'#39424F',5),S(curve([(190,166),(262,146),(346,134)],False,k=.1),None,'#1A1F28',6),S([ell(208,146,4,4),ell(330,132,4,4),ell(210,167,4,4),ell(333,154,4,4)],'#39424F')],warp=True)
    # воротник
    t.add(4,3,[S(curve([(130,296,1),(120,326),(168,352),(250,358),(330,346),(372,316),(364,284,1)]),GF(['#C8141F','#6A0510'],(250,290),(250,360)),'#050507',9)],[(3,t.gi(3,'Group 14'))])
    t.foot([S(ell(80,440,40,48,-28),GF(['#FF3B3B','#A30712'],(80,440),(120,470),True),'#3A0006',8),S(ell(80,440,23,28,-28),None,'#3A0006',4)]+[S(curve([(80+26*np.cos(a),440+31*np.sin(a)),(80+36*np.cos(a+.5),440+42*np.sin(a+.5))],False),None,'#12060A',13) for a in(-1.2,.9,3)]+[S(ell(80,440,9,11,-28),'#12060A')])
    t.fit(.93,0,4); return t
def dog_spider():
    t=Dog(RED,BLUE,RED,BLUE,face=['#8CA0B4','#D6E4EE','#FFFFFF']); D='#4A0410'
    t.clip(3,[S(web(262,178,18,(40,72,110,152,198,246)),None,D,3.6)]); t.lines(3)
    for i,x in((6,238),(5,335)): t.clip(i,[S(web(x,300,12,(40,74,110,146,184)),None,D,3.2)]); t.lines(i)
    t.clip(8,[S(curve([(400,300,1),(430,520,1),(520,520,1),(520,300,1)]),GF(['#F0332F','#9A0A18'],(440,330),(440,500))),S(web(470,400,10,(26,54,84,116)),None,D,3.2)]); t.lines(8)
    t.on(3,[S([lens(176,118,58,40,1),lens(306,108,48,38,-1)],GF(['#FFFFFF','#D4E4FF'],(240,80),(240,160)),'#0B0B14',13),S([curve([(142,92),(136,114),(152,138)],False),curve([(336,84),(342,104),(328,126)],False)],None,'#A9BFE8',5,60)])
    e,L=spider_logo(80,440,1.25); t.foot([S(ell(80,440,42,50,-28),GF(['#3F6CF0','#14227A'],(60,400),(100,480)),'#0A1245',8),S(L,None,'#FF3B45',5),S(e,'#FF3B45')]); t.fit(.95,0,2); return t
FO='#8AA4C6'
def dog_frost():
    t=Dog(RED,RED,RED,['#6C7F9C','#8FA2BF','#CBD8E8','#F2F7FD','#FFFFFF'],face=['#8CA0B4','#D6E4EE','#FFFFFF']); fur=lambda y:GF(['#FFFFFF','#CFE0F5'],(250,y),(250,y+60))
    sn=lambda *a:S(sum([flake(*q) for q in a],[]),None,'#FFFFFF',4,85); t.clip(3,[sn((128,120,22,10),(112,228,18,20),(228,52,16,0),(318,100,15,10),(176,66,12,0))]); t.clip(6,[sn((232,366,17,5),(250,412,11,0))]); t.clip(5,[sn((334,384,15,10))]); [t.lines(i) for i in(3,)]
    t.cuff(fur(410),FO,GF(['#3F6CF0','#14227A'],(250,440),(250,500)),y=440,fur=True)
    t.clip(9,[S(fluffy(curve([(262,300),(292,300),(290,480),(262,480)],k=.05)),fur(380),FO,5)]); 
    # борода и усы поверх морды, под носом
    b=fluffy(curve([(142,232),(176,262),(232,276),(290,284),(342,262),(370,224),(372,282),(346,330),(306,372),(262,404),(222,376),(172,336),(142,290)]),30,.36)
    t.on(t.face,[S(b,GF(['#FFFFFF','#F3F8FF','#C9DBF2'],(250,230),(250,400)),FO,8),S([curve([(192,296),(206,328),(228,352)],False),curve([(330,296),(316,328),(298,348)],False),curve([(246,320),(252,350),(262,376)],False)],None,'#A9C0DE',5)])
    t.on(t.face,[S(curve([(268,298),(292,304),(316,298),(308,322),(290,328),(274,320)]),'#B3202C','#6E0F18',5),S([curve([(296,284,1),(258,270),(214,284),(176,272,1),(194,310),(250,318),(296,302,1)]),curve([(296,284,1),(326,270),(350,274),(376,256,1),(368,296),(332,312),(296,302,1)])],GF(['#FFFFFF','#DCE8F8'],(290,265),(290,320)),FO,7)])
    # меховой край капюшона
    t.on(t.face,[S(fluffy(curve([(118,262),(124,196),(170,152),(258,148),(330,138),(374,180),(392,248),(380,292),(356,262),(346,204),(318,176),(258,186),(186,190),(160,222),(156,272),(138,300)]),27,.36),GF(['#FFFFFF','#CFE0F5'],(250,140),(250,300)),FO,8)])
    t.on(t.face,[S(star(250,106,34,6,.52),GF(['#FFF6C0','#FFC22E'],(240,80),(262,136)),'#8A5200',6),S(flake(250,106,17,30),None,'#FFFFFF',4)])
    t.foot([S(ell(80,440,40,48,-28),GF([BLUE[3],BLUE[1]],(60,400),(100,480)),BLUE[0],7),S(flake(80,440,27,10),None,'#FFFFFF',6)]); t.fit(.95,0,2); return t
def dog_pika():
    Y=['#7A4A00','#A86A00','#FFC21A','#FFDC3A','#FFF7C0']; t=Dog(Y,face=['#B08A3A','#FFE9A0','#FFFBEA']); K='#2A1A10'
    for P,Q in(([(118,120,1),(64,40),(8,-66,1),(98,-34),(190,40,1)],[(0,-20,1),(24,-10),(62,-60,1),(0,-100,1)]),([(250,30,1),(318,-50),(408,-104,1),(394,-12),(340,90,1)],[(330,-72,1),(368,-64),(408,-40,1),(440,-110,1),(400,-130,1)])):
        t.add(3,3,[S(curve(P),GF(['#FFE14A','#F0A800'],(P[2][0],P[2][1]),(P[0][0],P[0][1])),Y[0],10)],t.H[:1],below=True)
        tip=(P[2][0],P[2][1]); m=1 if tip[0]<200 else -1; t.add(3,3,[S(curve([tip+(1,),(tip[0]+m*18,tip[1]+38),(tip[0]+m*32,tip[1]+58,1),(tip[0]+m*52,tip[1]+42),(tip[0]+m*62,tip[1]+20,1),(tip[0]+m*30,tip[1]+4)]),GF(['#4A3626','#1A0F08'],tip,(tip[0]+m*50,tip[1]+50)),K,8)],t.H[:1],below=True,name='tip')
    # порядок: кончик поверх уха
    L=[l for l in t.L if l['nm']=='tip']; [t.L.remove(l) for l in L]; k=next(k for k,x in enumerate(t.L) if x['ind']==3)+1; [t.L.insert(k,l) for l in L]
    e=lambda x,y,r:[S(ell(x,y,r,r*1.12),GF(['#3A2A22','#120A06'],(x,y-r),(x,y+r)),K,5),S(ell(x-r*.28,y-r*.42,r*.38,r*.38),'#FFFFFF'),S(ell(x+r*.3,y+r*.45,r*.18,r*.18),'#FFFFFF',None,0,70)]
    t.on(3,e(172,116,27)+e(306,106,25)); t.on(t.face,[S(ell(130,226,26,27),GF(['#FF6A4A','#E0281E'],(122,212),(140,250)),'#9A1408',6),S(ell(372,214,15,25),GF(['#FF6A4A','#E0281E'],(365,200),(378,236)),'#9A1408',6)])
    t.clip(6,[S([curve([(170,362),(200,368),(226,360)],False),curve([(178,404),(206,410),(230,400)],False)],None,'#8A4A10',13)]); t.clip(8,[S([curve([(380,420),(404,428),(410,452)],False)],None,'#8A4A10',13)]); t.lines(6); t.lines(8)
    bolt=poly([(372,452),(420,446),(404,404),(462,396),(440,346),(512,330),(498,222),(424,236),(432,290),(382,306),(394,356),(346,372)]); t.add(9,9,[S(bolt,GF(['#FFE14A','#FFC21A','#A85A10'],(470,230),(380,440)),Y[0],10)],below=True)
    t.foot([S(poly([(92,396),(52,446),(76,448),(62,488),(108,432),(84,430)]),GF(['#FFF7C0','#FFD21F'],(80,400),(80,480)),'#7A4A00',7)]); t.fit(.76,-12,8); return t
def dog_mario():
    t=Dog(RED,BLUE,RED,['#3A1A06','#5A2C0E','#8A4A1C','#B06A30','#F0C090'],face=['#8A6A50','#F0C8A0','#FFEAD0']); 
    t.clip(8,[S(curve([(360,360,1),(410,380),(436,470),(430,512,1),(340,512,1)]),GF(['#2546C4','#14227A'],(390,380),(390,490)))]); t.lines(8)
    t.clip(9,[S(ell(268,372,13,13),GF(['#FFF0A8','#F0A800'],(262,360),(274,386)),'#8A5200',5)]); t.cuff('#FFFFFF','#8E9AB0',GF(['#FFFFFF','#C9D3E4'],(250,430),(250,500)),y=430)
    # козырёк и эмблема
    t.on(t.face,[S(curve([(112,204,1),(150,150),(258,132),(352,132),(392,176,1),(350,180),(262,172),(176,184),(120,226,1)]),GF(['#FF5A4A','#C0101E','#7D0713'],(250,130),(250,215)),'#3E0208',9),S(curve([(150,172),(250,150),(346,150)],False),None,'#FFFFFF',7,35)])
    t.on(3,[S(ell(252,92,44,42,-4),GF(['#FFFFFF','#DDE4EE'],(240,60),(262,132)),'#7D0713',7),S(poly([(228,114),(233,72),(252,98),(270,70),(278,111)],False),None,'#D4121F',12)],mode='affine')
    # усы
    t.on(t.face,[S(curve([(298,282,1),(268,270),(232,282),(200,280),(174,256,1),(170,296),(198,326),(244,330),(298,308,1),(340,320),(378,302),(394,244,1),(368,268),(334,270)]),GF(['#5A3018','#1E0D05'],(290,270),(290,330)),'#120702',7)])
    t.foot([S(star(80,440,36,5,.5,-100),GF(['#FFF0A8','#FFC22E'],(70,400),(95,480)),'#8A5200',7),S([ell(72,438,4,9),ell(88,438,4,9)],'#2A1408')]); t.fit(.95,0,2); return t
def embers(t,above,n,seed,X=(80,430),Y=(200,460),below=False):
    r=np.random.default_rng(seed); a,b=t.j['ip'],t.j['op']
    for k in range(n): d=(b-a)*r.uniform(.35,.6); s0=a+r.uniform(0,(b-a)-d); t.spark(above,r.uniform(*X),r.uniform(*Y),r.uniform(-40,40),-r.uniform(90,190),s0,s0+d,r.uniform(5,9),below=below)
def stitches(t,ii,c='#FF2230'):
    """светящаяся строчка: пунктирные линии слоёв"""
    def go(it):
        for x in it:
            if x['ty']=='gr':
                s=[y for y in x['it'] if y['ty']=='st']
                if len(s)==1 and at(s[0]['w'],0)==5:
                    s[0]['c']=V(rgb(c)+[1]); s[0]['w']=V(6); [y.__setitem__('o',V(100)) for y in x['it'] if y['ty']=='tr']
                go(x['it'])
    [go(t.l(i)['shapes']) for i in ii]
def dog_demon():
    t=Dog(BLK,face=['#1A0206','#0A0103','#050002']); stitches(t,[3,5,6,7,8]); t.hide(1,2)
    t.on(t.face,[glow(264,232,130,'#FF1A1A',.5)],pulse=(60,100,2)); G=GF(['#FFF0D0','#FF5A3A','#E00818'],(0,0),(0,0))
    ey=lambda P,c:S(curve(P),GF(['#FFF6DC','#FF6A40','#F00A1C'],c,(c[0]+36,c[1]),True),'#7A0008',5)
    t.on(t.face,[ey([(178,196,1),(214,212),(238,238,1),(206,244),(184,226)],(212,226)),ey([(344,188,1),(312,206),(288,236,1),(322,238),(342,216)],(316,220)),S(poly([(188,268),(206,282),(220,268),(236,290),(252,274),(268,296),(284,274),(300,290),(314,268),(328,280),(342,258),(336,294),(316,312),(300,298),(286,318),(268,304),(250,320),(236,300),(220,310),(206,292)]),GF(['#FFE9B0','#FF4A2A','#E00818'],(265,290),(335,290),True),'#7A0008',4)])
    HC=GF(['#FF5A3A','#8A0612','#1A0408'],(100,-60),(140,80))
    for P,h in(([(126,92,1),(84,52),(72,-4),(98,-62,1),(112,-18),(142,10),(182,24,1)],(98,-62)),([(262,44,1),(312,24),(334,-16),(330,-72,1),(378,-30),(380,40),(330,150,1)],(330,-72))): t.add(3,3,[S(curve(P),GF(['#FF6A40','#A30A16','#22060C'],h,(h[0],h[1]+110)),'#050507',10),S(curve([(P[1][0]+14,P[1][1]+4),(P[2][0]+16,P[2][1]+6)],False),None,'#FF8A70',6,40)],t.H[:1],below=True)
    t.foot([S(ell(80,440,42,50,-28),'#12060A','#FF2230',7),S(star(80,442,32,5,.39,-96),None,'#FF2230',6)]); t.foot([glow(80,440,70,'#FF1A1A',.55)],pulse=(30,100,2)); embers(t,1,9,3); t.fit(.84,0,6); return t
def cracks(seed,starts,L=120,w=(13,7,2.6)):
    r=np.random.default_rng(seed); P=[]
    def go(p,a,n,k):
        q=[p]
        for _ in range(n):
            a2=a+r.uniform(-.75,.75); p=p+np.array([np.cos(a2),np.sin(a2)])*r.uniform(16,30); q.append(p)
            if k and r.random()<.42: go(p,a+r.choice([-1,1])*r.uniform(.7,1.2),int(r.integers(2,4)),k-1)
        P.append((np.array(q),k))
    for x,y,a in starts: go(np.array([x,y],float),np.radians(a),int(r.integers(5,8)),2)
    def wedge(q,m):
        d=np.gradient(q,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-6; n=np.c_[-d[:,1],d[:,0]]*np.linspace(1,.12,len(q))[:,None]*m/2; return poly(np.r_[q+n,(q-n)[::-1]])
    return [S([wedge(q,v*(1 if k==2 else .65)) for q,k in P],c,None,0,o) for v,c,o in((24,'#FF1A10',30),(15,'#D8120A',100),(9,'#FF7A1A',100),(4,'#FFF0B0',100))]
def magma(seed,box,n,w=1.):
    """трещины по границам ячеек, толщина плавает"""
    import cv2; r=np.random.default_rng(seed); x0,y0,x1,y1=box; P=[]
    for _ in range(4000):
        p=r.uniform((x0,y0),(x1,y1)); 
        if all(np.hypot(*(p-q))>n for q in P): P.append(p)
    P=np.float32(P); sub=cv2.Subdiv2D((int(x0-300),int(y0-300),int(x1-x0+600),int(y1-y0+600))); [sub.insert((float(a),float(b))) for a,b in P]; seen={}; E=[]
    for f in sub.getVoronoiFacetList([])[0]:
        for a,b in zip(f,np.roll(f,-1,0)):
            k=tuple(sorted([tuple(np.round(a).astype(int).tolist()),tuple(np.round(b).astype(int).tolist())]))
            if k in seen or k[0]==k[1]: continue
            seen[k]=1
            if r.random()<.16: continue
            a,b=np.array(k[0],float),np.array(k[1],float); L=np.hypot(*(b-a)); 
            if L>260: continue
            m=max(3,int(L/13)); t_=np.linspace(0,1,m)[:,None]; d=(b-a)/(L+1e-6); nn=np.array([-d[1],d[0]]); q=a+(b-a)*t_+nn*(r.uniform(-1,1,(m,1))*4.5*np.sin(np.pi*t_)); E.append((q,nn,r.uniform(.55,1.35,(m,1))))
    sh=lambda v:[poly(np.r_[q+nn*h*v/2,(q-nn*h*v/2)[::-1]]) for q,nn,h in E]
    return [S(sh(v*w),c,None,0,o) for v,c,o in((26,'#FF1A08',28),(16,'#B00C04',100),(10,'#FF5A10',100),(5,'#FFD060',100))]
def cap_molten():
    t=Toy(CAP,0); t.tint([2,3,4,6,7,8,9],['#030304','#08070A','#1B171C','#352C33','#A08A90'],.04,.6); t.tint(5,['#FF3A10','#FF9A2A','#FFF3C0'],.6,1)
    def z(i,name,sh,**k): x=t.gi(i,name); t.add(i,i,sh,[(i,x)],clip=x,**k)
    z(6,'Group 6',[glow(230,230,150,'#FF2A10',.45)],pulse=(40,100,2)); z(6,'Group 6',magma(5,(110,90,420,340),66)); t.lines(6)
    z(3,'Group 4',magma(9,(20,260,420,430),58,.85)); t.lines(3); z(7,'Group 4',magma(4,(370,100,490,350),58,.8)); t.lines(7)
    t.add(5,6,[glow(215,215,105,'#FF4A1A',.6)],[(6,t.gi(6,'Group 6'))],pulse=(20,90,2))
    embers(t,2,12,7,(60,440),(220,420)); return t
def ring_blood():
    t=Toy(RING,0); H=['#050002','#7A000C','#F00818','#FF2A22','#FFC8A0']
    t.tint([2],H,.0,.95); t.tint([1],['#14000A','#8A0012','#FF2A3A'],.0,.7); t.tint([8],['#140206','#4A0A14','#A01A2A','#FF8A8A','#FFFFFF'],.0,1); t.tint([6,11],['#050204','#14060A','#3A0A14','#6A1420'],.0,.5); t.tint([7],H,0,.9)
    t.tint([3,4],['#1C181D','#3A3036'],0,1); t.tint([9,12],['#020203','#0A080B','#1C181D','#3A3036','#9A8088'],.0,.7); t.tint([5],['#3A0006','#C00A1A','#FF6A5A','#FFFFFF'],.1,1); t.add(2,13,[glow(237,180,120,'#FF1020',.5)],below=True,pulse=(50,100,1)) if 0 else None
    embers(t,1,8,5,(150,340),(120,260)); return t
def pepe_dark():
    t=Toy(PEPE,60); t.tint([14,1,2,4,5,15,16],BLK,.08,.8); stitches(t,[14]); t.tint(10,['#1A0004','#4A040C','#8E0C18','#D0202C','#FF9A8A'],.1,.7); t.tint([11,12,13],['#000000']*2); t.tint([7,9],['#FF2230','#2A0308','#0C0103'],.22,.95); t.tint([6,8],['#1A0003','#C80A18','#FF3A2A','#FFF0D8'],0,1); t.tint(3,['#2A0004','#6A0410','#D00E1C','#FF3A34','#FFB8A0'],.1,.95)
    h=len(t.paths(3))-1; t.add(3,3,cracks(6,[(270,262,95),(200,300,10),(330,290,150)]),[(3,h)],clip=h); t.lines(3)
    for i in(7,9): x,y=((296,112) if i==7 else (178,132)); t.add(6 if i==7 else 8,i,[glow(x,y,78,'#FF1A1A',.6)],[(i,0)],pulse=(30,100,2))
    k=t.gi(4,'Group 10')+4; c=(78,452); t.add(4,4,[S([poly([(c[0]-17,c[1]-22),(c[0]+15,c[1]+22)],False),poly([(c[0]+15,c[1]-22),(c[0]-17,c[1]+22)],False)],None,'#FF2230',11)],[(4,k)])
    # корона
    cr=curve([(156,52,1),(128,-18,1),(176,10,1),(204,-42,1),(236,2,1),(282,-40,1),(288,12,1),(338,-6,1),(318,50,1),(240,32)],k=.05); t.add(6,14,[S(cr,GF(['#4A404C','#0B0A0F'],(230,-40),(230,60)),'#FF2230',7),S([ell(236,22,10,12),ell(190,28,7,9),ell(286,28,7,9)],GF(['#FFD0B0','#FF2230'],(236,10),(236,36)),'#5A0008',4)],PG(t)[:3],'affine')
    embers(t,6,9,8); t.fit(.88,0,6); return t
DOGS=dict(demon=dog_demon,akatsuki=dog_akatsuki,spider=dog_spider,pika=dog_pika,frost=dog_frost,mario=dog_mario)
ALL.update(cap=cap_molten,ring=ring_blood,dark=pepe_dark)
if __name__=='__main__':
    out=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'own')
    for n in sys.argv[1:] or DOGS: print((DOGS.get(n) or ALL[n])().save(os.path.join(out,('dog-' if n in DOGS else '')+n+'.tgs')))
