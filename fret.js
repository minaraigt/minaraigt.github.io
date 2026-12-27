// ディグリー（そのとき鳴っているコードから見た度数）。R＝ルート
const PCN={C:0,D:2,E:4,F:5,G:7,A:9,B:11},pcOf=n=>(PCN[n[0]]+(n[1]==='♯'?1:n[1]==='♭'?11:0))%12;
const chordAt=(P,t)=>P.chords.filter(c=>c[1]<=t+1e-6).pop()||P.chords[0];
const rootOf=c=>pcOf(c.match(/^[A-G][♭♯]?/)[0]);
function degree(chord,pc){
  const b=chord.replace(/^[A-G][♭♯]?/,''),min=/^m(?!aj)/.test(b),six=/^m?6/.test(b),k=(pc-rootOf(chord)+12)%12;
  return['R','♭9','9',min?'♭3':'♯9','3','11',/♭5|alt|dim/.test(b)?'♭5':'♯11','5','♭13',six?'6':'13','♭7','7'][k];
}
// コードの形。フレーズを弾いている場所の近くで、1弦1音・4つ押さえの形をひとつ選ぶ（フレーズの音が多く重なる形、ルート入りを優先）
function chordTones(c){ // [必ず入れる度数, 入れてよい度数]（ルートからの半音数）
  const b=c.replace(/^[A-G][♭♯]?/,'');
  if(/^m7\(♭5\)/.test(b))return[[3,6,10],[0]];
  if(/^m6/.test(b))return[[3,9],[0,7]];
  if(/^m(?!aj)/.test(b))return[[3,10],[0,7]];
  if(/^maj/.test(b))return[[4,11],[0,7,2]];
  if(/^6/.test(b))return[[4,9],[0,7]];
  if(/alt/.test(b))return[[4,10],[0,1,3,6,8]];
  const t=[];[['♭9',1],['♯9',3],['♯11',6],['♭13',8],['♯5',8]].forEach(([n,v])=>{if(b.includes(n))t.push(v)});if(/[(,]13/.test(b))t.push(9);
  return[[4,10],t.length?[0,...t]:[0,7]];
}
const GSET=[[4,3,2,1],[5,4,3,2],[6,4,3,2],[5,3,2,1],[6,5,4,3]];
function gripFor(P,ci,lo,hi){
  const OP={1:64,2:59,3:55,4:50,5:45,6:40},[c,t0]=P.chords[ci],t1=ci+1<P.chords.length?P.chords[ci+1][1]:P.beats,rt=rootOf(c),[must,may]=chordTones(c),all=[...must,...may];
  const use={};P.notes.forEach(n=>{if(n[2]>=t0-1e-6&&n[2]<t1-1e-6)use[n[0]+'_'+n[1]]=1});
  const fs=P.notes.filter(n=>n[2]>=t0-1e-6&&n[2]<t1-1e-6).map(n=>n[1]),mid=fs.length?(Math.min(...fs)+Math.max(...fs))/2:(lo+hi)/2;
  let best=null,bs=-1e9;
  GSET.forEach((S,si)=>{const rec=(i,g)=>{
    if(i===4){const d=g.map(x=>x[2]);if(!must.every(m=>d.includes(m)))return;
      const fr=g.map(x=>x[1]),sp=Math.max(...fr)-Math.min(...fr),pit=g.map(x=>OP[x[0]]+x[1]);let sc=0;
      g.forEach(x=>{if(use[x[0]+'_'+x[1]])sc+=2});if(d.includes(0))sc+=3;if(d[0]===0)sc+=1.5;
      for(let a=0;a<4;a++)for(let b=a+1;b<4;b++){const v=pit[b]-pit[a];if(v<=0)sc-=9;if(v===1)sc-=4;if(v===13)sc-=(a===0&&d[0]===0)?1.5:4}
      sc-=sp>2?1.5:0;sc-=[0,0,.5,1,1.5][si];sc-=Math.abs((Math.min(...fr)+Math.max(...fr))/2-mid)*.4;
      if(sc>bs){bs=sc;best=g.slice()}return}
    const st=S[i];for(let f=lo;f<=hi;f++){const d=((OP[st]+f-rt)%12+12)%12;if(!all.includes(d)||g.some(x=>x[2]===d))continue;
      if(g.some(x=>Math.abs(x[1]-f)>3))continue;rec(i+1,[...g,[st,f,d]])}};rec(0,[])});
  return best;
}
// 指板の図。1弦を上にして TAB と同じ向き。輪＝今の区間で使う場所、紺＝ルート、オレンジ＝弾いている音、淡い丸＝弾かないルート
// P.notes は [弦,フレット,開始拍,長さ,音名]。o={w:幅, gap:弦の間隔, r:丸の半径, fs:フレット番号の大きさ, id:接頭辞}
function fretBoard(P,TH,o){
  const OP={1:64,2:59,3:55,4:50,5:45,6:40},fr=P.notes.map(n=>n[1]).filter(f=>f>0);let lo=Math.max(1,Math.min(...fr)-1),hi=Math.max(...fr)+1;while(hi-lo<6)hi++;
  const n=hi-lo+1,x0=o.fs*1.7,cw=(o.w-x0-4)/n,y0=o.r+3,Y=s=>y0+(s-1)*o.gap,X=f=>f?x0+(f-lo+.5)*cw:x0-o.r-2,yb=Y(6),H=yb+o.r+o.fs*1.5;
  let s=`<svg viewBox="0 0 ${o.w} ${H.toFixed(1)}" width="${o.w}" role="img" aria-label="指板の図">`;
  for(let f=lo;f<=hi;f++){const m=f%12,c=(a,b)=>`<circle class="fb-i" cx="${X(f)}" cy="${(Y(a)+Y(b))/2}" r="${o.gap*.17}"/>`;
    if([3,5,7,9].includes(m))s+=c(3,4);else if(m===0)s+=c(2,3)+c(4,5);
    if([3,5,7,9,0].includes(m))s+=`<text class="fb-n" x="${X(f)}" y="${yb+o.r+o.fs*1.15}" font-size="${o.fs}" text-anchor="middle">${f}</text>`}
  for(let k=0;k<=n;k++)s+=`<line class="fb-w${k===0&&lo===1?' fb-0':''}" x1="${x0+k*cw}" x2="${x0+k*cw}" y1="${Y(1)}" y2="${yb}"/>`;
  for(let i=1;i<=6;i++)s+=`<line class="fb-s" x1="${x0}" x2="${o.w-4}" y1="${Y(i)}" y2="${Y(i)}" stroke-width="${(.8+i*.16)*(o.k||1)}"/>`;
  // コードの形。P.shapes（[開始拍,終了拍,コード名,[[弦,フレット],…]]）があればそれを使い、なければコードごとに自動で選ぶ
  const SH=P.shapes?P.shapes.map(q=>[q[2],q[0]]):P.chords.map(c=>[c[0],c[1]]),shAt=t=>{let k=0;SH.forEach((q,i)=>{if(q[1]<=t+1e-6)k=i});return k};
  const GR=!o.grip?[]:P.shapes?P.shapes.map(q=>q[3]):P.chords.map((c,i)=>gripFor(P,i,lo,hi));
  const tx=(x,y,t)=>`<text x="${x}" y="${y+o.r*.37}" font-size="${o.r*1.06}" text-anchor="middle">${t}</text>`;
  GR.forEach((g,i)=>{if(!g)return;const pt=g.map(([a,b])=>X(b)+' '+Y(a));
    s+=`<g class="gp" data-c="${i}"><path class="gp-l" d="M${pt.join('L')}" stroke-width="${o.r*2+7}"/>`+g.map(([a,b])=>`<g class="gd" data-k="${a}_${b}"><circle cx="${X(b)}" cy="${Y(a)}" r="${o.r}"/>${tx(X(b),Y(a),degree(chordAt(P,SH[i][1])[0],(OP[a]+b)%12))}</g>`).join('')+'</g>'});
  [...new Set(P.chords.map(c=>rootOf(c[0])))].forEach(pc=>{for(let st=1;st<=6;st++)for(let f=lo;f<=hi;f++)if((OP[st]+f)%12===pc)
    s+=`<g class="fr" data-r="${pc}" data-k="${st}_${f}"><circle cx="${X(f)}" cy="${Y(st)}" r="${o.r}"/>${tx(X(f),Y(st),'R')}</g>`});
  const seen={};P.notes.forEach(([st,f])=>{const k=st+'_'+f;if(seen[k])return;seen[k]=1;
    s+=`<g class="fd" data-k="${k}"><circle cx="${X(f)}" cy="${Y(st)}" r="${o.r}"/>${tx(X(f),Y(st),'')}</g>`});
  const SEC=(TH||[]).filter(t=>!t[4]).map(t=>[t[0],t[1]]);if(!SEC.length)SEC.push([0,P.beats]);
  const deg=P.notes.map(([st,f,t])=>degree(chordAt(P,t)[0],(OP[st]+f)%12));
  const ks=SEC.map(([a,b])=>{const m={};P.notes.forEach((n,i)=>{if(n[2]>=a-1e-6&&n[2]<b-1e-6&&!(n[0]+'_'+n[1] in m))m[n[0]+'_'+n[1]]=deg[i]});return m});
  // beat：今の拍（鳴っていないときは負）、cur：鳴っている音の番号、root：この図を入れた要素
  const set=(beat,cur,root)=>{const b=Math.max(0,Math.min(P.beats-1e-6,beat));let q=SEC.findIndex(([a,e])=>b>=a&&b<e);if(q<0)q=0;
    const c=cur>=0?P.notes[cur][0]+'_'+P.notes[cur][1]:'',rp=String(rootOf(chordAt(P,cur>=0?P.notes[cur][2]:b)[0])),m=ks[q];
    const ci=shAt(b),gk=GR[ci]?GR[ci].map(x=>x[0]+'_'+x[1]):[];
    root.querySelectorAll('.gp').forEach(g=>{const w=+g.dataset.c===ci;g.classList.toggle('sh',w);if(w)g.querySelectorAll('.gd').forEach(e=>e.classList.toggle('hid',e.dataset.k in m||e.dataset.k===c))});
    root.querySelectorAll('.fr').forEach(g=>g.classList.toggle('sh',g.dataset.r===rp&&!(g.dataset.k in m)&&!gk.includes(g.dataset.k)));
    root.querySelectorAll('.fd').forEach(g=>{const k=g.dataset.k,on=k===c,v=on?deg[cur]:m[k]||'';g.classList.toggle('sec',k in m);g.classList.toggle('on',on);g.classList.toggle('rt',v==='R');
      const e=g.lastElementChild;if(e.textContent!==v){e.textContent=v;e.setAttribute('font-size',o.r*(v.length>2?.82:v.length>1?.95:1.06))}})};
  return{svg:s+'</svg>',set,deg,grips:GR,shapes:SH,shapeAt:shAt};
}
