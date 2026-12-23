// 五線譜の描画（ギター譜の慣習どおり、実音より1オクターブ上に記譜）。o={x:拍→横位置, xL,xR:五線の左右端, sp:線の間隔, id:音符のid接頭辞, sigX:ト音記号の横位置}
function staffSvg(P,key,o){
  const sp=o.sp,OP={1:64,2:59,3:55,4:50,5:45,6:40},SEMI={C:0,D:2,E:4,F:5,G:7,A:9,B:11},LET='CDEFGAB';
  const SIG={C:0,G:1,D:2,A:3,E:4,B:5,'F♯':6,F:-1,'B♭':-2,'E♭':-3,'A♭':-4,'D♭':-5,'G♭':-6,Am:0,Em:1,Bm:2,'F♯m':3,'C♯m':4,'G♯m':5,Dm:-1,Gm:-2,Cm:-3,Fm:-4,'B♭m':-5,'E♭m':-6}[key]||0;
  const SH='FCGDAEB',FL='BEADGCF',sig={};
  for(let i=0;i<Math.abs(SIG);i++)sig[(SIG>0?SH:FL)[i]]=SIG>0?1:-1;
  const Y=s=>(38-s)*sp/2;               // s: C0から数えた音の段。38=F5（第5線）
  const gl=(c,x,y,cl,an)=>`<text class="mus ${cl||''}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${4*sp}"${an?` text-anchor="${an}"`:''}>${String.fromCharCode(c)}</text>`;
  const ACC={'-1':0xE260,0:0xE261,1:0xE262};
  let lo=4*sp+sp*1.6,hi=-1.6*sp,s='';
  for(let i=0;i<5;i++)s+=`<line class="stl" x1="${o.xL}" x2="${o.xR}" y1="${i*sp}" y2="${i*sp}"/>`;
  P.bars.forEach(b=>{s+=`<line class="bar" x1="${o.bx(b)}" x2="${o.bx(b)}" y1="0" y2="${4*sp}" stroke-width="${o.bw||2}"/>`});
  // 調号
  const pos=SIG>0?[38,35,39,36,33,37,34]:[34,37,33,36,32,35,31];
  let head=gl(0xE050,o.sigX,3*sp);for(let i=0;i<Math.abs(SIG);i++)head+=gl(ACC[SIG>0?1:-1],o.sigX+3*sp+i*sp,Y(pos[i]));
  const N=P.notes.map(([st,f,t,d,n],i)=>{const m=OP[st]+f+12,L=n[0],a=n[1]==='♯'?1:n[1]==='♭'?-1:0,oct=Math.round((m-SEMI[L]-a)/12)-1;return{i,t,d,L,a,s:oct*7+LET.indexOf(L),x:o.x(t)}});
  const HW=1.18*sp;let bar=-1,st={};
  N.forEach(n=>{const b=P.bars.filter(v=>v<=n.t+1e-6).length;if(b!==bar){bar=b;st={}}
    const cur=n.s in st?st[n.s]:(sig[n.L]||0);n.acc=cur!==n.a;st[n.s]=n.a;n.y=Y(n.s);hi=Math.min(hi,n.y-sp*.6);lo=Math.max(lo,n.y+sp*.6)});
  // 連桁のまとまり：8分は2拍ごと、3連は1拍ごと
  const G=[];N.forEach(n=>{const tr=Math.abs(n.d-1/3)<1e-6,e=tr||n.d===.5;if(!e){G.push([n]);return}
    const k=tr?'t'+Math.floor(n.t+1e-6):'e'+Math.floor(n.t/2+1e-6),g=G[G.length-1];if(g&&g.k===k)g.push(n);else{const h=[n];h.k=k;h.tr=tr;G.push(h)}});
  const parts=N.map(()=>'');
  G.forEach(g=>{
    const up=Math.max(...g.map(n=>n.y))-2*sp>2*sp-Math.min(...g.map(n=>n.y));const sx=n=>up?n.x+HW/2-.06*sp:n.x-HW/2+.06*sp,D=up?-1:1;
    if(g.length>1){
      const a=g[0],b=g[g.length-1],xa=sx(a),xb=sx(b);let sl=Math.max(-sp,Math.min(sp,(b.y-a.y)*.5))/(xb-xa),y0=a.y+D*3.3*sp;
      g.forEach(n=>{const need=n.y+D*2.7*sp-sl*(sx(n)-xa);y0=up?Math.min(y0,need):Math.max(y0,need)});
      const by=x=>y0+sl*(x-xa),h=.5*sp;
      g.forEach(n=>{parts[n.i]+=`<line class="stm" x1="${sx(n)}" x2="${sx(n)}" y1="${n.y-D*-.15*sp}" y2="${by(sx(n))}" stroke-width="${.13*sp}"/>`});
      s+=`<path class="bm" d="M${xa-.06*sp} ${by(xa)}L${xb+.06*sp} ${by(xb)}V${by(xb)-D*h}L${xa-.06*sp} ${by(xa)-D*h}Z"/>`;
      hi=Math.min(hi,by(xa)-.3*sp,by(xb)-.3*sp);lo=Math.max(lo,by(xa)+.3*sp,by(xb)+.3*sp);
      if(g.tr){const xm=(xa+xb)/2,ym=by(xm)+(up?-.6*sp:1.7*sp);s+=`<text class="trp" x="${xm}" y="${ym}" font-size="${1.6*sp}" text-anchor="middle">3</text>`;hi=Math.min(hi,ym-1.3*sp);lo=Math.max(lo,ym+.2*sp)}
    }else{const n=g[0];if(n.d<4){const e=n.y+D*3.5*sp;parts[n.i]+=`<line class="stm" x1="${sx(n)}" x2="${sx(n)}" y1="${n.y}" y2="${e}" stroke-width="${.13*sp}"/>`;hi=Math.min(hi,e);lo=Math.max(lo,e);
      if(n.d<1)parts[n.i]+=gl(up?0xE240:0xE241,sx(n)-.06*sp,e,'nt')}}
  });
  N.forEach(n=>{const w=n.d>=4?1.69*sp:HW;let q='';
    for(let k=28;k>=n.s;k-=2)q+=`<line class="led" x1="${n.x-w/2-.4*sp}" x2="${n.x+w/2+.4*sp}" y1="${Y(k)}" y2="${Y(k)}"/>`;
    for(let k=40;k<=n.s;k+=2)q+=`<line class="led" x1="${n.x-w/2-.4*sp}" x2="${n.x+w/2+.4*sp}" y1="${Y(k)}" y2="${Y(k)}"/>`;
    if(n.acc)q+=gl(ACC[n.a],n.x-w/2-.22*sp,n.y,'nt','end');
    q+=gl(n.d>=4?0xE0A2:n.d>=2?0xE0A3:0xE0A4,n.x-w/2,n.y,'nt');
    if(n.d===1.5||n.d===3||n.d===.75)q+=gl(0xE1E7,n.x+w/2+.35*sp,n.s%2===0?n.y-sp/2:n.y,'nt');
    s+=`<g class="sn" id="${o.id}${o.ix?o.ix[n.i]:n.i}">${q}${parts[n.i]}</g>`});
  return{svg:s,head,hi,lo,headW:3*sp+Math.abs(SIG)*sp+.8*sp,N};
}
