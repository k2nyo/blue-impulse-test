// ブルーインパルス 2日間の飛行。位置は x=東, z=南, y=高さ(m)、原点はリングの中心付近。
// 推定: サンライズの場所と高さ、課目の間の飛び方。フェニックスの経路は飛行計画の図
const D=Math.PI/180,G=9.8,TAU=Math.PI*2,mod=a=>((a%TAU)+TAU)%TAU;
export const DT=.1,LIFE=56;
const CX=-1.055,CZ=-1.432;
const F=h=>[Math.sin(h),-Math.cos(h)],Rt=h=>[Math.cos(h),Math.sin(h)];
// 直線と円弧をつないだ道。k=曲がり(右が＋)
class Path{constructor(x,z,h,segs){this.S=[];let s=0;for(const [l,k] of segs){this.S.push({s,l,k,x,z,h});[x,z,h]=this.adv(x,z,h,l,k);s+=l;}this.L=s;this.end=[x,z,h];this.beg=[this.S[0].x,this.S[0].z,this.S[0].h];}
 adv(x,z,h,l,k){if(!k)return[x+F(h)[0]*l,z+F(h)[1]*l,h];const r=1/k,a=Rt(h),b=Rt(h+l*k);return[x+(a[0]-b[0])*r,z+(a[1]-b[1])*r,h+l*k];}
 at(s){if(s<=0)return this.adv(...this.beg,s,0);if(s>=this.L)return this.adv(...this.end,s-this.L,0);let i=this.S.length-1;while(this.S[i].s>s)i--;const q=this.S[i];return this.adv(q.x,q.z,q.h,s-q.s,q.k);}
 k(s){if(s<0||s>this.L)return 0;let i=this.S.length-1;while(this.S[i].s>s)i--;return this.S[i].k;}
 ks(s){let a=0;for(let i=-14;i<=14;i++)a+=this.k(s+i*15)*(15-Math.abs(i));return a/225;}}
// (東,北)の点を向きhで通る道。その点の手前にbackの直線を足す
const go=(e,n,h,back,segs)=>new Path(CX+e-F(h)[0]*back,CZ-n-F(h)[1]*back,h,[[back,0],...segs]);
// 中心(e,n)・半径rの円を、方位azの所から回り始める。q=1右回り、-1左回り
const orbit=(e,n,r,az,q,back,laps,out)=>go(e+Math.sin(az*D)*r,n+Math.cos(az*D)*r,(az+90*q)*D,back,[[TAU*laps*r,q/r],[out,0]]);
const delta=(n,s)=>({1:[0,0],2:[-s,s],3:[s,s],4:[0,2*s],5:[-2*s,2*s],6:[2*s,2*s]})[n];
const five=(n,s)=>({1:[0,0],2:[-s,s],3:[s,s],4:[-2*s,2*s],6:[2*s,2*s]})[n];
const sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const LI=1500,SW=32*D,ALL=[1,2,3,4,5,6];
// 6つの輪の中心(真ん中の輪から見た距離m, 方位)。1番機の輪は機内映像で確認、ほかの機番の割り当ては推定。12日の動画の6輪。13日は同じ並びを53度回したもの
const RINGS={2:[0,0],1:[768,23],3:[930,96],4:[1265,179],5:[1489,238],6:[1073,316]};
const K={
 phoenix:o=>({n:'フェニックス・ローパス',d:'6機が不死鳥の形で会場の真上をまっすぐ',v:140,y:380,who:ALL,lead:3400,p:()=>go(0,0,SW,3400,[[3000,0]]),off:n=>({1:[0,0],2:[-17,15],3:[17,15],5:[-36,24],6:[36,24],4:[0,44]})[n],smoke:()=>[-20,20]}),
 delta:o=>({n:'デルタ360°ターン',d:'6機が三角形のまま、会場を大きく左回り',v:185,y:723,who:ALL,lead:2600,p:()=>orbit(o.e,o.n,o.r,o.az,-1,2600,o.laps,1500),off:n=>delta(n,28),smoke:()=>[0,TAU*o.laps*o.r/185],c:[o.e,o.n]}),
 sakura:o=>({n:'サクラ',d:'6機が同時に、左回りの輪を1つずつ描く',v:134,who:ALL,lead:LI,y:n=>1602+[0,0,20,-20,30,-30,10][n],p:n=>{const [d,a]=o.fix?.[n]||RINGS[n],b=(a+o.rot)*D;return orbit(o.e+Math.sin(b)*d,o.n+Math.cos(b)*d,719,74+o.rot,-1,LI,1.02,500);},smoke:()=>[0,34.4],c:[o.e,o.n],big:1}),
 cupid:o=>({n:'レベルキューピッド',d:'2機で水平に大きなハートを描く',v:145,who:[5,6],lead:LI,y:n=>n===5?1168:1188,p:n=>{const r=669,q=n===5?-1:1,h=o.h*D;return go(o.e+Rt(h)[0]*q*4,o.n-Rt(h)[1]*q*4,h,LI,[[r*230*D,q/r],[r*(1+Math.cos(50*D))/Math.sin(50*D),0],[300,0]]);},smoke:()=>[0,28.4],c:[o.e+Math.sin(o.h*D)*-150,o.n-Math.cos(o.h*D)*150],big:1}),
 t720:o=>({n:'720°ターン（ソロ）',d:'5番機が左に1周、続けて右に1周の8の字',v:147,y:o.y,who:[5],lead:LI,p:()=>go(o.e,o.n,o.h*D,LI,[[TAU*o.r,-1/o.r],[TAU*o.r,1/o.r],[700,0]]),smoke:()=>[0,TAU*2*o.r/147],c:[o.e,o.n],big:1}),
 cot:o=>({n:'チェンジオーバーターン',d:'5機が縦一列から傘の形に開き、また詰まって右回り',v:148,y:526,who:[1,2,3,4,6],lead:LI,p:()=>orbit(308,121,1500,137,1,LI,1.55,1500),
  off:(n,s)=>{const u=(s-LI)/(TAU*1500),k=sm((u+.02)/.2),g=60*(1-sm((u-.62)/.3))+16*sm((u-.62)/.3),f=five(n,g),q={1:0,2:1,3:2,4:3,6:4}[n]*38;return[f[0]*k,q*(1-k)+f[1]*k];},smoke:()=>[-3,97],c:[308,121]}),
 t360:o=>({n:'360°ターン（ソロ）',d:'5番機がリングを囲んで右回りに1周',v:153,y:500,who:[5],lead:LI,p:()=>orbit(-103,77,803,135,1,LI,1.3,1500),smoke:()=>[-3,43],c:[-103,77]}),
 sunrise:o=>({n:'レベルサンライズ',d:'5機が会場の手前で放射状に大きく開く',v:140,who:[1,2,3,4,6],lead:2300,y:()=>700,climb:1,p:n=>{const f=five(n,16),a={1:0,2:-30,3:30,4:-60,6:60}[n]*D,h=345*D;return go(-34+Rt(h)[0]*f[0]-F(h)[0]*f[1]*0,-637-Rt(h)[1]*f[0],h,2300,[...(a?[[Math.abs(a)*600,Math.sign(a)/600]]:[]),[2700,0]]);},smoke:()=>[-13,28]})};
// t は煙を出し始める(形を描き始める)日本時刻
const hms=(h,m,s)=>h*3600+m*60+s;
function make(n,base,L){const ev=L.map(([k,t,o])=>{const m=K[k](o||{});m.k=k;m.P={};for(const i of m.who)m.P[i]=m.p(i);m.T=m.P[m.who[0]].L/m.v;m.T0=m.lead/m.v;return{m,t:t-m.T0-base,s:t-base};});const z=ev.at(-1);return{n,base,len:Math.ceil(z.t+z.m.T+110),ev};}
export const DAYS={
 // 4月13日(開幕日)は悪天候で中止。発表されていた時間帯と道筋、4月10日の予行と同じ7課目を、7月12日の形で並べた再現
 a13:make('4月13日',hms(12,0,0),[['delta',hms(12,1,5),{e:-199,n:-360,r:1641,az:20,laps:1.17}],['sakura',hms(12,4,21.7),{e:-498,n:-838,rot:0}],['cupid',hms(12,6,44.5),{e:-475,n:-1015,h:35}],['t720',hms(12,8,1.9),{e:-306,n:-833,h:20,y:834,r:677}],['cot',hms(12,9,53)],['t360',hms(12,12,13)],['sunrise',hms(12,13,54.3)]]),
 d12:make('7月12日',hms(14,57,0),[['delta',hms(14,58,5),{e:-199,n:-360,r:1641,az:20,laps:1.17}],['sakura',hms(15,1,21.7),{e:-498,n:-838,rot:0}],['cupid',hms(15,3,44.5),{e:-475,n:-1015,h:35}],['t720',hms(15,5,1.9),{e:-306,n:-833,h:20,y:834,r:677}],['cot',hms(15,6,53)],['t360',hms(15,9,13)],['sunrise',hms(15,10,54.3)]]),
 d13:make('7月13日',hms(14,57,20),[['phoenix',hms(14,58,8)],['delta',hms(14,59,46),{e:-199,n:-360,r:1641,az:18,laps:1.42}],['sakura',hms(15,2,57.5),{e:-864,n:-216,rot:53,fix:{4:[1343,166]}}],['cupid',hms(15,5,14.4),{e:-192,n:-250,h:1}],['t720',hms(15,6,27.9),{e:-305,n:-503,h:-10,y:1259,r:665}],['cot',hms(15,8,34)],['t360',hms(15,11,3)],['sunrise',hms(15,12,42)]])};
// ---- 通し: 関空を離れてから、街を回って会場へ行き、関空に帰るまで。[東km,北km,曲がりの半径m]の角をつないだ道 ----
// 12日の順番と時刻は公開記事の目撃時刻(分単位)に、無理のない速さで合わせた推定。13日は同じ道の推定(75秒早い)。滑走路の向き(24側)、高さ、目印との横の距離も推定
class Route{constructor(c,o){const S=[];let x=c[0][0]*1e3,n=c[0][1]*1e3,h0;const hd=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]);let cut=0;h0=hd(c[0],c[1]);
  for(let i=1;i<c.length;i++){const l=Math.hypot(c[i][0]-c[i-1][0],c[i][1]-c[i-1][1])*1e3;if(i===c.length-1){S.push([l-cut,0]);break;}let d=hd(c[i],c[i+1])-hd(c[i-1],c[i]);d-=Math.round(d/TAU)*TAU;const R=c[i][2]||2500,q=R*Math.tan(Math.abs(d)/2);if(l-cut-q<0)console.warn('道が短い',i,l-cut-q);S.push([l-cut-q,0],[R*Math.abs(d),Math.sign(d)/R]);cut=q;}
  this.P=new Path(CX+x,CZ-n,h0,S);Object.assign(this,o);const L=this.P.L;
  // 目印にいちばん近づく所を順に探し、そこを通る時刻を決める
  let s0=0;this.key=[[0,o.t0]];this.pass=[];for(const m of o.marks){let b=1e9,bs=0,seen=0;for(let s=s0;s<=L;s+=20){const [X,Z]=this.P.at(s),d=Math.hypot(X-CX-m.e,Z-CZ+m.n);if(d<b){b=d;bs=s;if(d<1800)seen=1;}else if(seen&&d>b+1500)break;}s0=bs+500;this.pass.push({n:m.k,s:bs,t:m.t,d:b,sm:m.sm});this.key.push([bs,m.t]);}
  this.key.push([L,o.t1]);const K=this.key,N=K.length,g=[];for(let i=1;i<N;i++)g.push((K[i][0]-K[i-1][0])/(K[i][1]-K[i-1][1]));this.g=g;this.M=K.map((k,i)=>i===0?o.v0||g[0]:i===N-1?o.v1||g[N-2]:2/(1/g[i-1]+1/g[i]));}
 S(t){const K=this.key;t+=K[0][1];let i=0;while(i<K.length-2&&t>=K[i+1][1])i++;const h=K[i+1][1]-K[i][1],u=(t-K[i][1])/h,a=u*u*u,b=u*u;return(2*a-3*b+1)*K[i][0]+(a-2*b+u)*h*this.M[i]+(3*b-2*a)*K[i+1][0]+(a-b)*h*this.M[i+1];}
 pose(n,t){const s1=this.S(t),v=(this.S(t+.5)-this.S(t-.5)),o=this.off(n,s1),s=s1-o[1],[x,z,h]=this.P.at(s),b=Math.atan(v*v*this.P.ks(s)/G),r=Rt(h),c=Math.cos(b);return[x+r[0]*o[0]*c,Math.max(18,this.Y(s)-Math.abs(o[1])*.13*(o[2]??1)-Math.sin(b)*o[0]),z+r[1]*o[0]*c,h];}}
const lerp=(a,b,u)=>a+(b-a)*u,mixO=(a,b,u)=>[lerp(a[0],b[0],u),lerp(a[1],b[1],u)];
export const MARKS={kix:{n:'関西空港',e:-12600,no:-24430,h:0},kishi:{n:'岸和田',e:-600,no:-20700},sakai:{n:'堺',e:7300,no:-8600},tsu:{n:'通天閣',e:11312,no:344,h:108},osaka:{n:'大阪城',e:13083,no:4200,h:55},sun:{n:'万博記念公園',e:13713,no:17766,h:0},hira:{n:'ひらかたパーク',e:23584,no:17399,h:80}};
const mk=(k,t,sm)=>({k,e:MARKS[k].e,n:MARKS[k].no,t,sm});
// 離陸の順は未確認。4機がひし形、5・6番機が後ろから続く形で始め、海の上で三角形になる
const liftoff=n=>({1:[0,0],2:[-15,16],3:[15,16],4:[0,34],5:[-14,420],6:[14,560]})[n];
function tour(src,pre,post,dt){const base=src.base+pre.t0,ev=src.ev.map(e=>({...e,t:e.t-pre.t0,s:e.s-pre.t0})),a=ev[0],q=a.m.P[1].at(0),A=pose(a.m,1,0);
 const city=[[-13.6,-25.33],[-22.2,-32.42,2300],[-18.0,-37.2,2300],[-.9,-20.3,3000],[7.0,-8.6,3000],[11.0,.35,3000],[13.35,5.7,2600],[8.8,18.05,2150],[28.0,17.75,2100],[12.75,4.25,3000]];
 const E=(A[0]-CX)/1e3,Nn=-(A[2]-CZ)/1e3,B=d=>[E-Math.sin(A[3])*d,Nn-Math.cos(A[3])*d];
 const c=[...city,...pre.c(B),[E,Nn]],t=pre.k;
 const R1=new Route(c,{t0:0,t1:a.t,v0:78,v1:a.m.v,marks:[mk('kishi',t[0]),mk('sakai',t[1]),mk('tsu',t[2],1),mk('osaka',t[3],1),mk('sun',t[4],1),mk('hira',t[5],1),mk('osaka',t[6],1),mk('tsu',t[7],1)],
  Y:s=>75+575*sm(s/9000)+((typeof a.m.y==='function'?a.m.y(1):a.m.y)-650)*sm((s-(R1.P.L-9000))/8000),
  off:(n,s)=>{const L=R1.P.L,d=delta(n,28);return s<16000?mixO(liftoff(n),d,sm((s-3500)/11000)):a.m.off&&a.m.k!=='delta'?mixO(d,a.m.off(n,0),sm((s-L+7000)/6000)):d;}});
 const j=post.j-pre.t0,z=post.z-pre.t0;
 const R2=new Route([[4.2,-9.5],[-1.6,-19.2,4000],[-11.2,-31.6,2500],[-20.2,-31.4,2400],[-20.4,-18.6,2400],[-4.55,-17.87,1750],[-12.6,-24.51]],{t0:0,t1:z-j,v1:118,marks:[],Y:s=>650-370*sm((s-(R2.P.L-13000))/11000),off:n=>[17*(n-1),17*(n-1),.35]});
 const sm_=[];for(const p of R1.pass)if(p.sm)sm_.push([p.t-7,p.t+6]);sm_.push([z-32,z]);
 const g=[...R1.pass.map((p,i)=>({t:p.t,k:p.n,n:MARKS[p.n].n+(i>5?'（2回目）':'')})),...ev.map((e,i)=>({t:e.t,ev:i,n:e.m.n.replace('（ソロ）','')})),{t:j,k:'sakai',n:'堺の沖（帰り）'},{t:z-26,k:'kix',n:'関西空港（帰り）'}];g.unshift({t:0,k:'kix',n:'関西空港を離陸'});
 return{n:src.n,base,len:Math.ceil(z),ev,pre:R1,post:R2,j,smk:sm_,go:g};}
function pose(m,n,t){const P=m.P[n],o=m.off?m.off(n,m.v*t):[0,0],s=m.v*t-o[1],[x,z,h]=P.at(s),b=m.off?Math.atan(m.v*m.v*P.ks(s)/G):0,r=Rt(h),c=Math.cos(b);let y=typeof m.y==='function'?m.y(n):m.y;
 if(m.climb)y+=Math.max(0,s-2300)*.10*sm((s-2300)/900);y-=Math.abs(o[1])*.13;return[x+r[0]*o[0]*c,y-Math.sin(b)*o[0],z+r[1]*o[0]*c,h];}
// 課目と課目の間: 直線→旋回→直線→旋回→直線。経路図と同じ右回りを優先
function turnPath(A,B,e,R,q){const a=[A[0]+F(A[3])[0]*e,A[2]+F(A[3])[1]*e],b=[B[0]-F(B[3])[0]*e,B[2]-F(B[3])[1]*e],ra=Rt(A[3]),rb=Rt(B[3]),dx=b[0]+rb[0]*R*q-a[0]-ra[0]*R*q,dz=b[1]+rb[1]*R*q-a[1]-ra[1]*R*q,l=Math.hypot(dx,dz),h=Math.atan2(dx,-dz),fix=t=>t>TAU-.002?0:t,t1=fix(mod((h-A[3])*q)),t2=fix(mod((B[3]-h)*q));return{L:2*e+R*(t1+t2)+l,segs:[[e,0],[R*t1,q/R],[l,0],[R*t2,q/R],[e,0]].filter(s=>s[0]>0)};}
function choose(A,B,T){let best;for(const R of [650,900,1300,1900,2600])for(const q of [1,-1])for(let e=0;e<=11000;e+=100){const v=turnPath(A,B,e,R,q).L/T,g=v*v/R/G,s=Math.abs(v-150)+(q<0?25:0)+Math.max(0,g-3.5)*60+(2600-R)*.004+e*.0005;if(!best||s<best.s)best={s,e,R,q,v,g};}return best;}
export const TOUR={};
{const T0=hms(14,42,0)-DAYS.d12.base,k=(...a)=>a.map(([m,s])=>(m-42)*60+s),t=k([47,40],[49,16],[50,27],[50,58],[53,4],[54,11],[56,14],[56,42]);
 TOUR.d12=tour(DAYS.d12,{t0:T0,k:t,c:B=>[[...B(7.95),2150]]},{j:hms(15,13,25)-DAYS.d12.base,z:hms(15,20,28)-DAYS.d12.base});
 // 4月13日: 11時40分に離陸し、大阪城・太陽の塔・ひらかたを回り、通天閣の西を南へ抜けて岩湧山の近くで待ってから会場へ(発表された道筋。細かい位置は推定)
 const T1=hms(11,40,0)-DAYS.a13.base;
 TOUR.a13=tour(DAYS.a13,{t0:T1,k:t,c:B=>[[10.4,.0,2500],[11.5,-14,3000],[17.5,-29,2800],[11,-33,2800],[8.5,-22,3000],[...B(8),2150]]},{j:985,z:1408});
 TOUR.d13=tour(DAYS.d13,{t0:hms(14,40,45)-DAYS.d13.base,k:t,c:B=>[[10.9,.2,2500],[2.2,-8.6,2300],[...B(6.6),2100]]},{j:hms(15,15,15)-DAYS.d13.base,z:hms(15,22,18)-DAYS.d13.base});}
export function build(day,log){const N=Math.ceil(day.len/DT)+1,out={pos:[],bank:[],N,smoke:[]},memo={};
 for(let n=1;n<=6;n++){const p=new Float32Array(N*3),ev=day.ev.filter(e=>e.m.who.includes(n)),legs=[];
  ev.forEach((e,i)=>{const m=e.m;if(!i&&day.pre){legs.push({t0:0,t1:e.t,r:day.pre});}else if(!i){legs.push({t0:0,t1:e.t,m,s:-e.t});}
   legs.push({t0:e.t,t1:e.t+m.T,m,s:0});const x=ev[i+1],t0=e.t+m.T,A=pose(m,n,m.T);
   const hm=!x&&day.post,t1=x?x.t:hm?day.j:day.len,Bp=x?pose(x.m,n,0):hm?day.post.pose(n,0):[1500+n*40,700,11000,200*D],key=m.k+(x?x.m.k:'end')+(m.k==='sakura'||m.k==='cupid'||m.k==='sunrise'||x?.m.k==='sakura'?n:0);const q=memo[key]??=choose(A,Bp,t1-t0),P=turnPath(A,Bp,q.e,q.R,q.q);log?.(n,key,(t1-t0).toFixed(0)+'s','v',(P.L/(t1-t0)).toFixed(0),'R',q.R,'q',q.q,'e',q.e);
   legs.push({t0,t1,c:new Path(A[0],A[2],A[3],P.segs),L:P.L,y0:A[1],y1:Bp[1]});if(hm)legs.push({t0:day.j,t1:day.len+1,r:day.post});const sk=m.smoke(n);if(sk)out.smoke.push([n,e.s+sk[0],e.s+sk[1]]);});
  if(day.smk)for(const [a,b] of day.smk)out.smoke.push([n,a,b]);
  let j=0;for(let i=0;i<N;i++){const t=i*DT;while(j<legs.length-1&&t>=legs[j].t1)j++;const g=legs[j];let q;if(g.r)q=g.r.pose(n,t-g.t0);else if(g.m)q=pose(g.m,n,t-g.t0+g.s);else{const u=(t-g.t0)/(g.t1-g.t0),[x,z]=g.c.at(u*g.L);q=[x,g.y0+(g.y1-g.y0)*sm(u),z];}p.set([q[0],q[1],q[2]],i*3);}
  // 傾き: 曲がる強さから計算し、1秒ほどでなめらかにする
  const raw=new Float32Array(N),bk=new Float32Array(N);let ph;for(let i=1;i<N-1;i++){const x=p[i*3+3]-p[i*3-3],z=p[i*3+5]-p[i*3-1],h=Math.atan2(x,-z),v=Math.hypot(x,z)/(2*DT);if(ph!==undefined){let dh=h-ph;dh-=Math.round(dh/TAU)*TAU;raw[i]=Math.atan(Math.max(-60,Math.min(60,v*dh/DT))/G);}ph=h;}
  const W=7,box=(q,o)=>{let c=0;for(let i=0;i<N+W;i++){if(i<N)c+=q[i];if(i-2*W-1>=0)c-=q[i-2*W-1];if(i-W>=0)o[i-W]=c/(2*W+1);}},md=new Float32Array(N);box(raw,md);box(md,bk);
  out.pos[n]=p;out.bank[n]=bk;}
 // 煙の粒: 2.6mごと。生まれた時刻の順に並べる
 const P=[];for(const [n,a,b] of out.smoke){const p=out.pos[n];let d=0,s=n*97;for(let i=Math.round(a/DT);i<b/DT&&i<N-1;i++){const x=p[i*3],y=p[i*3+1],z=p[i*3+2],X=p[i*3+3]-x,Y=p[i*3+4]-y,Z=p[i*3+5]-z,l=Math.hypot(X,Y,Z);for(;d<l;d+=2.6){const u=d/l;s+=2.6;P.push([(i+u)*DT,x+X*u,y+Y*u,z+Z*u,Math.pow(.5+.5*Math.cos(s/31*TAU+Math.sin(s*.013+n)*2.6+Math.sin(s*.071+n*2)*1.1+Math.sin(s*.0317)*1.7),3)]);}d-=l;}}
 P.sort((a,b)=>a[0]-b[0]);const K=P.length,xyz=new Float32Array(K*3),q=new Float32Array(K*3);P.forEach((r,i)=>{xyz.set([r[1],r[2],r[3]],i*3);q.set([r[0],r[4],Math.abs(Math.sin(i*12.9898)*43758.5453)%1],i*3);});out.xyz=xyz;out.q=q;out.K=K;return out;}
export function at(o,n,t){const f=Math.max(1,Math.min(o.N-3,t/DT)),i=f|0,u=f-i,p=o.pos[n],j=i*3,b=o.bank[n],r=[];
 for(let k=0;k<3;k++){const a=p[j-3+k],c=p[j+k],d=p[j+3+k],e=p[j+6+k],A=(-a+3*c-3*d+e)/2,B=(2*a-5*c+4*d-e)/2,C=(d-a)/2;r[k]=((A*u+B)*u+C)*u+c;const v0=(d-a)/2,v1=(e-c)/2;r[k+3]=(v0+(v1-v0)*u)/DT;}
 return{x:r[0],y:r[1],z:r[2],fx:r[3],fy:r[4],fz:r[5],b:b[i]*(1-u)+b[i+1]*u};}
