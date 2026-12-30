/* 거리: 2200x750 좌표(세로 150~900)로 그린 여섯 겹의 벡터 그림. 빛은 왼쪽 위에서 온다.
   k = 색 그림에만, d = 도면에만, l = 선 */
const streetArt = (() => {
let seed=17;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,rg=(a,b)=>a+rnd()*(b-a);
const n=v=>Math.round(v*10)/10;
const INK='#12463a',IV='#fbf4e6',IVs='#e3d5bd',TE='#d96b4c',TEs='#b85239',MU='#efbb55',MUs='#d1983a',SA='#a3cbb8',SAs='#7fb09c',TL='#2f7d79',TLs='#22625f',BL='#f3c9b2',BLs='#dcab91',BU='#b3d4da',BUs='#8dbac3',RED='#ee5535',WD='#b98255',ST='#cfd6d1',DK='#1d3f3b';
const R=(x,y,w,h,f,r=0,c='')=>`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${r?` rx="${r}"`:''} fill="${f}"${c?` class="${c}"`:''}/>`;
const C=(x,y,r,f,c='')=>`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}"${c?` class="${c}"`:''}/>`;
const E=(x,y,a,b,f,c='')=>`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(a)}" ry="${n(b)}" fill="${f}"${c?` class="${c}"`:''}/>`;
const P=(d,f,c='')=>`<path d="${d}" fill="${f}"${c?` class="${c}"`:''}/>`;
const L=(d,s=INK,w=2,c='')=>`<path class="l ${c}" d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const T=(x,y,s,b,a=0)=>`<g transform="translate(${n(x)} ${n(y)})${a?` rotate(${a})`:''} scale(${s})">${b}</g>`;
const SH='#0f3d3a';
const shade=(d,o=.16)=>`<path class="k" d="${d}" fill="${SH}" opacity="${o}"/>`;
const dimH=(x,y,w)=>`<g class="d"><path d="M${x} ${y-7}v14M${x+w} ${y-7}v14M${x} ${y}h${w}M${x+8} ${y-3}l-8 3l8 3M${x+w-8} ${y-3}l8 3l-8 3"/><text x="${x+w/2}" y="${y-6}" text-anchor="middle">${n(w)*50|0}</text></g>`;
const dimV=(x,y,h)=>`<g class="d"><path d="M${x-7} ${y}h14M${x-7} ${y+h}h14M${x} ${y}v${h}M${x-3} ${y+8}l3-8l3 8M${x-3} ${y+h-8}l3 8l3-8"/><text transform="translate(${x-6} ${y+h/2}) rotate(-90)" text-anchor="middle">${n(h)*50|0}</text></g>`;
const axis=(x,y,r)=>`<g class="d"><path stroke-dasharray="14 4 3 4" d="M${x-r*1.3} ${y}h${r*2.6}M${x} ${y-r*1.3}v${r*2.6}"/><text x="${x+r*.75}" y="${y-r*.9}">R${r*50|0}</text></g>`;

/* 나무: 세 톤의 잎 덩어리 */
const tree=(x,b,s,p=['#1f6b55','#3d9473','#79bf98'])=>{let o=P('M-6 0q3-40-1-78l-20-26l5-3l18 20l1-30h6l2 34l19-24l5 4l-21 32q-3 34 1 71z','#7c5a45')+shade('M2 0q-2-40 1-74l5-8q-4 40 1 82z',.25);const blob=(k,ex,ey,rx,ry,r0,r1,f)=>{for(let i=0;i<k;i++){const a=i/k*6.283+rnd(),q=Math.sqrt(rnd());o+=C(ex+Math.cos(a)*rx*q,ey+Math.sin(a)*ry*q,rg(r0,r1),f)}};blob(15,0,-128,42,40,15,23,p[0]);blob(12,-8,-137,34,31,11,17,p[1]);blob(9,-17,-149,22,18,6,10,p[2]);return E(x+14*s,b+1,48*s,5*s,SH+'2b','k')+T(x,b,s,o+R(-20,-8,40,8,'#8fa09a',2))};
const cypress=(x,b,s,f='#2c7d66',g='#1d5f50')=>T(x,b,s,R(-3,-12,6,12,'#7c5a45')+P('M0-150Q26-70 17-20Q0-2-17-20Q-26-70 0-150z',f)+P('M0-150Q26-70 17-20Q8-9 2-9Q14-70 0-150z',g,'k')+L('M-8-34q-5-28 1-52M-1-60q-3-24 2-44M-6-22q2-10-1-20','#6db594',2,'k')+R(-14,-14,28,14,TE,2)+R(-16,-17,32,6,TEs,1));
const lamp=(x,b,h)=>E(x+6,b+1,20,3,SH+'33','k')+R(x-7,b-14,14,14,INK,2)+R(x-4,b-30,8,18,INK,1)+R(x-2,b-h,4,h-28,INK)+L(`M${x} ${b-h}q-2-24-26-22M${x} ${b-h}q2-24 26-22M${x-12} ${b-h+8}q12 2 12-18M${x+12} ${b-h+8}q-12 2-12-18`,INK,3)+[-26,26].map(i=>P(`M${x+i-9} ${b-h-22}h18l-3-6h-12z`,INK)+P(`M${x+i-8} ${b-h-21}h16q2 14-8 18q-10-4-8-18z`,'#fff0c2')).join('');
const spin=(x,y,t,b)=>`<g transform="translate(${x} ${y})"><g class="spin" style="--t:${t}s">${b}</g></g>`;
const go=(cls,css,b)=>`<g class="${cls}" style="${css}">${b}</g>`;
/* 페달 밟는 다리: 엉덩이와 발 위치로 무릎을 계산 */
const leg=(ph,f,dur)=>{const hx=-17,hy=-72,a=27,b=29,ps=[];for(let i=0;i<=12;i++){const t=ph+i/12*6.2832,fx=-4+9*Math.cos(t),fy=-26+9*Math.sin(t),dx=fx-hx,dy=fy-hy,q=Math.min(Math.hypot(dx,dy),a+b-.1),k=(a*a-b*b+q*q)/(2*q),m=Math.sqrt(Math.max(0,a*a-k*k));ps.push(`M${hx} ${hy}L${n(hx+dx/q*k+dy/q*m)} ${n(hy+dy/q*k-dx/q*m)}L${n(fx)} ${n(fy)}h7`)}return `<path class="l" d="${ps[0]}" fill="none" stroke="${f}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"><animate attributeName="d" dur="${dur}s" repeatCount="indefinite" values="${ps.join(';')}"/></path>`};
const bike=(x,b,s,f=RED)=>{const w=c=>spin(c,-24,.95,C(0,0,23,'none','l wh')+C(0,0,19.5,'none','l sp')+L([0,1,2,3].map(i=>{const a=i*.785,p=n(19*Math.cos(a)),q=n(19*Math.sin(a));return`M${-p} ${-q}L${p} ${q}`}).join(''),'#b9c4be',1)+C(0,0,3,INK));return T(x,b,s,E(4,1,66,4,SH+'33','k')+w(-38)+w(40)+leg(3.14,TLs,1.7)+L('M-38-24L-16-58L-4-24zM-16-58L26-60M-4-24L26-60M26-60L40-24M26-60L23-72',f,4.4)+L('M-16-58L-19-68M-28-69q8-4 17-1M23-72q12-5 14 3',INK,4)+C(-4,-24,7,INK)+R(26,-84,24,15,WD,2)+L('M26-78h24M34-84v15M42-84v15','#8d5f3b',1.4)+leg(0,TL,1.7)+P('M-27-70Q-24-104-6-112Q6-114 9-105Q-1-92-8-69z',MU)+L('M2-103L14-86L29-77',MUs,6)+P('M2-112h8l1-8h-8z','#d99e7c')+C(9,-125,9,'#eab794')+P('M-1-125q-1-13 11-13q10 1 10 10z',RED)+R(8,-129,15,3,TEs,1))};
/* 사람 */
const man=(x,b,s,o)=>T(x,b,s,E(3,1,15,2.6,SH+'33','k')+P('M-7-34L-9 0h6L1-24L6 0h6L8-34z',o.p)+P('M-10-3h8v3h-10zM5-3h8v3H5z',DK)+P('M-9-36q-2-26 4-29h11q6 3 4 29z',o.t)+shade('M4-65h2q6 3 4 29H4z',.18)+L(o.arm||'M-7-60L-13-42M9-60L14-43',o.t,5)+R(-2,-71,5,8,'#d99e7c')+C(1,-76,7,'#eab794')+P('M-7-76q0-10 9-9q8 1 6 9q-4-5-10-4q-3 0-5 4z',o.h||DK)+(o.x||''));
const wheel=(x,y,q,t)=>spin(x,y,t,C(0,0,q,'#20312f')+C(0,0,q*.55,ST)+L([0,1,2].map(i=>{const a=i*1.047,u=n(q*.45*Math.cos(a)),v=n(q*.45*Math.sin(a));return`M${-u} ${-v}L${u} ${v}`}).join(''),'#8fa09a',1.6)+C(0,0,q*.2,INK));
/* 승용차: 왼쪽으로 달림 */
const car=(x,b,s)=>`<g transform="translate(${x} ${b}) scale(${-s} ${s})">`+E(2,2,88,5,SH+'3a','k')+P('M-80-15V-33q0-8 8-10l24-5l17-24q3-5 9-5h36q6 0 10 4l21 25l27 5q9 2 9 11v14q0 3-4 3H-76q-4 0-4-3z',MU)+P('M-80-28H81v13q0 3-4 3H-76q-4 0-4-3z',MUs,'k')+P('M-40-50l13-18q2-3 5-3h16v21z','url(#gl)')+P('M0-71h13q4 0 6 3l15 18H0z','url(#gl)')+P('M4-50l12-21h6L12-50z','#ffffff77','k')+L('M-3-71V-14M36-50q4 18-2 34','#b57f29',1.5)+R(6,-41,10,3,INK,1)+R(72,-36,9,8,'#fff0c2',3)+R(-81,-37,6,9,RED,2)+R(-84,-19,12,6,ST,2)+R(74,-19,12,6,ST,2)+C(13,-60,6.5,'#eab794')+P('M6-60q0-9 8-8q7 1 6 6z',DK)+[-48,47].map(i=>P(`M${i-19}-15a19 19 0 0 1 38 0z`,DK)+wheel(i,-10,14,.36)).join('')+'</g>';
/* 짐 싣는 트럭 */
const truck=(x,b,s)=>T(x,b,s,E(4,2,122,6,SH+'3a','k')+R(-112,-22,222,10,DK,2)+R(-114,-98,150,78,IV,4)+R(-114,-34,150,14,TL)+P('M24-98h8q4 0 4 4v60H24z','#00000014','k')+P('M-114-56Q-70-86-30-66T36-80V-68Q0-52-34-54T-114-42z',SA)+R(-104,-90,46,5,TE,2)+L('M-104-104H28M-104-111H28'+[...Array(12)].map((_,i)=>`M${-98+i*11}-111v7`).join(''),WD,3)+L('M-92-98v-6M18-98v-6',INK,3)+P('M38-20V-82q0-6 6-6h30q6 0 9 5l17 27q12 3 12 12v24z',TE)+P('M38-34h74v14H38z',TEs,'k')+P('M48-79h24q4 0 6 3l12 20H48z','url(#gl)')+P('M54-56l10-23h8L62-56z','#ffffff77','k')+L('M64-79v23',TE,3)+L('M44-50V-24M86-52q3 10 0 28','#a5452f',1.4)+R(48,-48,9,3,INK,1)+R(106,-44,7,9,'#fff0c2',2)+R(104,-24,14,7,ST,2)+[-76,78].map(i=>P(`M${i-23}-16a23 23 0 0 1 46 0z`,DK)+wheel(i,-11,17,.42)).join('')+dimH(-114,22,230));
/* 하늘 */
const cloud=(x,y,s,o=1)=>T(x,y,s,`<g opacity="${o}">`+P('M-96 0q-20 0-20-13q0-14 18-15q0-24 28-25q12-27 44-22q22 3 30 22q30-7 38 16q26-1 26 19q0 18-24 18z','#fffdf7')+P('M-96 0q-20 0-20-13q20 9 58 5q46-5 72 1q40 8 54-10q2 17-24 17z','#e4eee9','k')+L('M-42-47q8-17 26-17M-86-20q3-13 16-13','#dfeae5',3,'k')+'</g>');
const balloon=(x,y,s,a=TE,b=IV,as=TEs,bs=IVs)=>{const g=[-80,-57,-22,22,57,80];let o='';for(let i=0;i<5;i++){const l=g[i],r=g[i+1],f=i%2?(i>2?bs:b):(i>3?as:a);o+=P(`M${l*.12}-84C${l*1.34}-78 ${l*1.42} 8 ${l*.2} 78H${r*.2}C${r*1.42} 8 ${r*1.34}-78 ${r*.12}-84z`,f)}
 return T(x,y,s,o+P('M-60-46q12-26 38-34q-22 20-30 62z','#ffffff40','k')+P('M-62 24Q0 44 62 24L52 40Q0 58-52 40z',TL)+shade('M30 36Q48 32 62 24L52 40Q40 46 26 49z',.25)+P('M-16 78h32l-4 8h-24z',TLs)+L('M-14 86L-13 112M14 86L13 112M-5 86v26M5 86v26',INK,1.3)+R(-15,111,30,21,WD,3)+R(-17,109,34,5,'#8d5f3b',2)+L('M-15 119h30M-15 125h30M-5 114v17M5 114v17','#9a6a43',1.2)+axis(0,-8,84))};
const plane=(x,y,s,a)=>T(x,y,s,P('M-60 8L72-34L-22 22z','#fffdf7')+P('M72-34L-22 22L-16 46L-4 28z','#c5dad7')+P('M72-34L-4 28L26 40z','#eef3ec')+L('M-70 22q-40 16-66 4t-60 10','#ffffff',2.4,'k'),a);
/* 크레인: x 기둥, 팔은 왼쪽 */
const crane=(x,b,y)=>{const c=MU,e=MUs;let d='',a='';for(let i=0;i<(b-y)/22;i++)d+=`M${x-9} ${b-i*22}L${x+9} ${b-i*22-22}M${x-9} ${b-i*22-22}h18`;for(let i=0;i<17;i++)a+=`M${x-20-i*20} ${y-6}l-10-15l-10 15`;
 return L(d,e,1.8)+L(`M${x-9} ${b}V${y}M${x+9} ${b}V${y}`,c,4)+L(a,e,1.8)+L(`M${x-14} ${y-6}H${x-372}M${x-26} ${y-21}H${x-364}L${x-372} ${y-6}`,c,3.4)+L(`M${x+10} ${y-6}h96M${x+10} ${y-15}h92`,c,3.4)+L(`M${x} ${y-72}L${x-210} ${y-21}M${x} ${y-72}L${x-320} ${y-21}M${x} ${y-72}L${x+98} ${y-14}`,INK,1.4)+P(`M${x-9} ${y-8}L${x-2} ${y-74}h5L${x+9} ${y-8}z`,c)+R(x+72,y-4,34,24,'#8fa09a',1)+L(`M${x+83} ${y-4}v24M${x+94} ${y-4}v24`,'#72857e',1.6)+R(x-14,y-8,28,12,e,1)+P(`M${x-12} ${y+4}h-20v14l6 10h14z`,IV)+P(`M${x-29} ${y+7}h13v13h-9l-4-6z`,'url(#gl)')+R(x-250,y-5,20,7,INK,1)+`<g class="sway" style="transform-origin:${x-240}px ${y}px">`+L(`M${x-244} ${y+2}v72M${x-236} ${y+2}v72`,INK,1.2)+R(x-246,y+74,12,8,RED,1)+L(`M${x-240} ${y+82}L${x-262} ${y+100}M${x-240} ${y+82}L${x-218} ${y+100}`,INK,1.2)+R(x-268,y+100,56,7,TE)+R(x-268,y+107,56,3,TEs)+'</g>'+dimH(x-372,y-38,372)};

/* 건물 */
const base=800;
/* 단순한 건물: 벽, 창, 가게 하나씩. draw(x, 너비, 높이) */
const wall=(x,w,h,f,fs)=>R(x,base-h,w,h,f)+R(x+w*.84,base-h,w*.16,h,fs,0,'k');
const panes=(x,y,w,cols,rows,ww,hh,gap,o={})=>{let t='';for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const X=n(x+w*(i+.5)/cols-ww/2),Y=n(y+j*(hh+gap)),f=(i*2+j*3+(o.seed||0))%7==1?'url(#lit)':'url(#gl)';t+=o.arch?`<path d="M${X} ${Y+hh}V${Y+ww/2}a${ww/2} ${ww/2} 0 0 1 ${ww} 0V${Y+hh}z" fill="${f}" stroke="${IV}" stroke-width="3"/>`:`<rect x="${X}" y="${Y}" width="${ww}" height="${hh}" fill="${f}" stroke="${IV}" stroke-width="3"/>`}return t};
const roof=(x,y,w,f=IV)=>R(x-6,y-6,w+12,12,f);
const awn=(x,y,w,c)=>[0,1,2,3,4,5,6].map(i=>P(`M${n(x+i*w/7)} ${y}h${n(w/7)}v18a${n(w/14)} ${n(w/14)} 0 0 1 ${n(-w/7)} 0z`,i%2?IV:c)).join('');
/* 가게 1층: 진열창에는 그 일을 뜻하는 그림 하나 */
const shop=(x,w,f,icon='',aw='')=>{const y=base-84,gw=w-62;return R(x,y,w,84,f)+R(x+12,y+24,gw,44,'url(#shopg)')+T(x+12+gw/2,y+46,1,icon)+R(x+w-38,y+24,26,60,IV)+(aw?awn(x-4,y-2,w+8,aw):'')};
const icons={pictures:R(-20,-16,40,32,IV)+P('M-15 11L-4-5L4 4L9-1L15 11z',TL)+C(8,-8,3.5,MU),video:C(0,0,17,RED)+P('M-5-9L10 0L-5 9z',IV),music:C(0,0,17,DK)+C(0,0,6,MU),games:R(-25,-12,50,25,DK,12)+R(-18,-3,14,5,IV)+R(-13.5,-7.5,5,14,IV)+C(9,3,4,MU)+C(17,-3,4,RED),apps:R(-22,-16,44,28,DK,3)+R(-18,-12,36,20,'#8fe0cf')+R(-8,12,16,5,DK),signs:P('M-14-15h28v8h-9v23h-10v-23h-9z',MU),web:R(-24,-17,48,34,IV,3)+R(-24,-17,48,9,RED,3)+C(-18,-12.5,1.8,IV)+C(-12,-12.5,1.8,IV)+R(-18,-3,16,14,TL)+R(3,-3,15,4,DK)+R(3,4,15,4,DK)};
const mansard=(x,w,h)=>{const y=base-h;return R(x+w-36,y-58,18,36,TE)+P(`M${x-6} ${y}L${x+14} ${y-46}H${x+w-14}L${x+w+6} ${y}z`,TL)+panes(x,y-34,w,2,1,20,24,0)+wall(x,w,h,SA,SAs)+roof(x,y,w)+panes(x+4,y+24,w-20,3,1,22,48,0,{seed:3})+shop(x,w,TL,icons.pictures)};
const cinema=(x,w,h)=>{const y=base-h;return R(x+w*.2,y-14,w*.6,16,MU)+R(x+w*.36,y-26,w*.28,14,MU)+wall(x,w,h,MU,MUs)+panes(x+w*.2,y+8,w*.6,3,1,20,42,0,{arch:1,seed:2})+shop(x,w,'#8a5c1f',icons.video)+R(x-8,y+h-104,w+16,22,RED,2)+[...Array(12)].map((_,i)=>C(x+3+i*(w-6)/11,y+h-93,2.4,'#fff2c4','k')).join('')};
const arcade=(x,w,h)=>wall(x,w,h,BL,BLs)+roof(x,base-h,w)+panes(x+4,base-h+20,w-20,3,1,26,44,0,{arch:1,seed:1})+shop(x,w,TEs,icons.music,TE);
const glassy=(x,w,h)=>{const y=base-h;return L(`M${x+w-26} ${y}v-36m-9 7h18`,INK,2.4)+R(x,y,w,h,TL)+R(x-5,y-8,w+10,10,DK)+R(x+18,y-20,36,12,ST)+panes(x+4,y+12,w-8,4,1,30,52,0,{seed:4})+shop(x,w,DK,icons.apps)};
/* 게임: 지붕이 네모 칸 계단으로 솟은 오락실 */
const gameHall=(x,w,h)=>R(x+w/2-45,base-h-22,90,24,BU)+R(x+w/2-21,base-h-42,42,24,BU)+wall(x,w,h,BU,BUs)+roof(x,base-h,w)+panes(x+4,base-h+22,w-22,3,1,28,46,0,{seed:5})+shop(x,w,TE,icons.games,RED);
const studio=(x,w,h)=>wall(x,w,h,SA,SAs)+roof(x,base-h,w)+panes(x+4,base-h+22,w-22,2,1,46,46,0,{seed:3})+shop(x,w,RED,icons.web,MU);
const tower=(x,w,h)=>{const y=base-h,k=Math.floor((h-120)/62);return R(x+24,y-46,40,32,WD)+P(`M${x+18} ${y-46}h52l-26-18z`,'#8d5f3b')+L(`M${x+30} ${y-14}v10M${x+58} ${y-14}v10`,INK,3)+wall(x,w,h,BL,BLs)+roof(x,y,w)+panes(x+4,y+24,w-22,4,k,20,38,24)+shop(x,w,TLs,icons.signs,TE)};
const site=(x,w,h)=>{const y=base-h,f=5,q=h/f;let t=R(x+6,y,w-12,h,'#dbe6df');for(let i=0;i<f;i++)t+=R(x-4,y+i*q,w+8,9,'#aebbb4');t+=[.03,.33,.63,.93].map(k=>R(x+(w-9)*k,y,9,h,'#aebbb4')).join('')+L([0,1,2,3].map(i=>`M${n(x-12+i*(w+24)/3)} ${n(y+q*1.4)}V${base}`).join('')+[2,3,4].map(i=>`M${x-14} ${n(y+i*q-6)}h${w+28}`).join(''),INK,2);for(let i=0;i<8;i++)t+=R(x-6+i*(w+12)/8,base-34,(w+12)/8,34,i%2?IV:RED);return t+T(x+w*.5,y,.62,man(0,0,1,{p:DK,t:MU,h:RED,arm:'M-7-60L-18-50M9-60L22-74'}))};
/* 이름 없는 이웃집 */
const block=(x,w,h,f,fs,cols=3,band=TLs)=>wall(x,w,h,f,fs)+roof(x,base-h,w)+panes(x+4,base-h+24,w-20,cols,Math.floor((h-110)/60),22,36,24,{seed:cols})+shop(x,w,band);
/* 먼 곳 */
const far=()=>{let t=P('M-900 900V500C-760 470-640 400-520 400S-250 490-60 500C90 500 190 372 330 362C470 354 570 540 740 560C880 574 1000 576 1100 577C1240 580 1370 582 1480 552C1600 512 1670 354 1800 347C1940 342 2010 470 2130 482C2260 488 2350 384 2480 380S2800 480 3000 500V900z','url(#hill1)')
 +P('M330 362C470 354 570 540 740 560L600 680C500 600 450 520 400 500C380 440 350 420 330 362zM1800 347C1940 342 2010 470 2130 482L2060 640C1970 560 1930 500 1880 480C1850 430 1830 400 1800 347zM-520 400C-400 400-250 490-60 500L-160 640C-300 560-440 520-520 400zM2480 380C2620 376 2800 480 3000 500L2900 640C2700 560 2560 480 2480 380z','#8fc3b5','k')
 +P('M-900 900V610Q-500 540-100 610T500 650T1100 640T1700 650T2300 610T3000 600V900z','url(#hill2)');
 for(let x=-560;x<2760;){const w=rg(40,76),h=rg(90,150),y=base-h;t+=R(x,y,w,h,'#a9cfc9');let d='';for(let i=0;i<h/26-2;i++)for(let j=0;j<w/18-1;j++)d+=`M${n(x+10+j*16)} ${n(y+14+i*26)}v8`;t+=`<path class="l" d="${d}" fill="none" stroke="#d3e7e0" stroke-width="5"/>`;x+=w+rg(40,110)}return t+R(-900,640,4000,260,'url(#mist)',0,'k')};

const float=(t,d,x,b)=>go('float',`--t:${t}s;--d:-${d}s;--x:${x}px`,b);
/* 구름 줄: 같은 빠르기로 고르게 띄워서 어느 때든 하늘 양끝이 비지 않음 */
const flow=(t,list)=>list.map(([y,z,o],i)=>{const q=(i+.35)/list.length;return go('flow',`--t:${t}s;--d:-${n(q*t)}s;--rest:${n(-800+q*3800)}px`,cloud(0,y,z,o))}).join('');
const bird=(x,y,s,d)=>`<g transform="translate(${x} ${y}) scale(${s})"><g class="flap" style="--d:-${d}s">`+P('M-17-6Q-8-11 0-1Q8-11 17-6Q8-6 2 4Q0 7-2 4Q-8-6-17-6z',INK)+'</g></g>';
const flock=(css,b)=>go('fly',css,b);
const sky=C(1560,330,67,'#fff3d3')+axis(1560,330,67)+flow(210,[[300,1.25],[405,.8,.85],[262,.95],[350,1.4],[250,.7,.9],[318,1.15],[420,.85,.85],[275,1.3]]);
const air=flow(150,[[300,.5,.9],[345,.6],[270,.42,.9],[330,.55],[290,.48,.9]])+float(9,2,10,balloon(560,338,.86))+float(7,5,-8,balloon(740,275,.36,MU,TL,MUs,TLs))+float(8,6,9,balloon(2150,345,.5,MU,IV,MUs,IVs))+float(10,3,-9,balloon(48,330,.42,TL,SA,TLs,SAs))+float(6,1,14,plane(1240,330,.55,-6))
 +flock('--t:36s;--d:-5s;--from:2620px;--to:-420px;--rest:1330px',bird(0,286,1,.1)+bird(38,266,.8,.35)+bird(46,304,.85,.5)+bird(84,290,.7,.2)+bird(92,322,.72,.6))
 +flock('--t:47s;--d:-27s;--from:-420px;--to:2620px;--rest:400px',bird(0,372,.62,.3)+bird(-28,358,.5,.05)+bird(-34,384,.52,.45));
/* 건물 사이: 낮은 산울타리와 흰 울타리 */
const hedge=(x,w)=>{let o='',p='';for(let i=0;i<=w/13;i++)o+=C(x+i*13,base-24-(i%3)*4,15+(i%2)*3,i%2?'#6fb394':'#5ba486');for(let i=0;i<w/9;i++)p+=P(`M${n(x+i*9)} ${base}v-26l3-4l3 4v26z`,'#fffaf0');return o+R(x-8,base-24,w+16,26,'#4f967a')+p+R(x-2,base-20,w+4,3,IVs)+R(x-2,base-9,w+4,3,IVs)};
/* 집과 집 사이는 90. 가운데 여섯 채: 간판, 그림, 영상, 음악, 앱·웹, 건축. 양옆은 이웃집 */
const lots=[[-642,156,(x,w)=>block(x,w,250,SA,SAs)],[-396,150,(x,w)=>block(x,w,190,IV,IVs,3,TEs)],[-156,140,(x,w)=>block(x,w,280,TE,TEs)],[74,240,(x,w)=>block(x,w,206,BU,BUs,5)],[404,168,(x,w)=>tower(x,w,376)],[662,140,(x,w)=>mansard(x,w,184)],[892,150,(x,w)=>cinema(x,w,166)],[1132,158,(x,w)=>arcade(x,w,166)],[1380,160,(x,w)=>glassy(x,w,164)],[1630,166,(x,w)=>site(x,w,296)],[1886,150,(x,w)=>block(x,w,236,IV,IVs,3,TEs)],[2126,160,(x,w)=>block(x,w,196,SA,SAs)],[2376,150,(x,w)=>block(x,w,300,BU,BUs)],[2616,150,(x,w)=>block(x,w,200,TE,TEs)]];
const town=crane(1841,800,372)+lots.map(([x,w])=>hedge(x+w+2,86)).join('')+lots.map(([x,w,draw])=>draw(x,w)).join('');
const pave=R(-600,798,3500,40,'#efe3cd')+L([...Array(76)].map((_,i)=>`M${-590+i*46} 799l-12 37`).join(''),'#dccdb2',1.6)+L('M-600 816H2900','#dccdb2',1.4)+shade('M-600 798h3500v7h-3500z',.14)+R(-600,836,3500,9,'#fbf6ea')+R(-600,845,3500,5,'#b9b19f')+R(-600,850,3500,500,'#5f7f7a')+R(-600,850,3500,7,'#4e6d68',0,'k')+[...Array(36)].map((_,i)=>R(-590+i*98,884,56,6,'#f3ead6',1)).join('');
const GI=['#c98d2c','#e8b34b','#f7d98b'];
const near=pave+tree(-201,832,.66,GI)+lamp(29,834,172)+tree(359,832,.72)+cypress(603,834,.8)+cypress(634,834,.6)+tree(847,832,.6,GI)+lamp(1087,834,172)+tree(1335,832,.64)+lamp(1585,834,172)+tree(2081,832,.72,GI)+cypress(2331,834,.9)+lamp(2571,834,172)+tree(-441,832,.7)
 +man(760,834,.86,{p:TLs,t:IV,arm:'M-7-60L-15-44M9-60L17-50',x:R(13,-52,13,17,TE,1)})+man(798,834,.8,{p:DK,t:RED,h:'#7a4a32'})+man(1236,834,.86,{p:'#8a5c1f',t:TL,arm:'M-7-60L-14-43M9-60L15-66L10-74'})+man(1960,834,.84,{p:DK,t:MU,h:'#7a4a32'});
/* 도로: 가끔 하나씩 지나감. rest는 움직임을 끈 사람에게 보일 자리 */
const road=go('drive','--k:drive-bike;--t:46s;--d:-4s;--rest:660px',bike(0,866,.84))+go('drive','--k:drive-left;--t:37s;--d:-26s;--rest:1540px',car(0,872,.92))+go('drive','--k:drive-right;--t:33s;--d:-19s;--rest:1010px',truck(0,890,.92));
const defs=`<defs><linearGradient id="gl" x2=".5" y2="1"><stop stop-color="#e3f3f1"/><stop offset="1" stop-color="#8fc0c4"/></linearGradient><linearGradient id="lit" x2="0" y2="1"><stop stop-color="#ffe9b0"/><stop offset="1" stop-color="#f6c566"/></linearGradient><linearGradient id="shopg" x2="0" y2="1"><stop stop-color="#5c8f8c"/><stop offset="1" stop-color="#cfe3d9"/></linearGradient><linearGradient id="face" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#7a3f2c" stop-opacity=".1"/></linearGradient><linearGradient id="hill1" x2="0" y2="1"><stop stop-color="#b9dbd3"/><stop offset="1" stop-color="#e6ecd9"/></linearGradient><linearGradient id="hill2" x2="0" y2="1"><stop stop-color="#9fcdc1"/><stop offset="1" stop-color="#dfe9d6"/></linearGradient><linearGradient id="mist" x2="0" y2="1"><stop stop-color="#fbeeda" stop-opacity="0"/><stop offset="1" stop-color="#fbeeda" stop-opacity=".85"/></linearGradient></defs>`;
/* 포트폴리오 칸마다 세울 건물. 히어로와 같은 집을 낮은 층으로 */
const lot=(draw,w,h)=>({w,svg:draw(0,w,h)});
const houses={pictures:lot(mansard,140,200),video:lot(cinema,150,190),apps:lot(glassy,160,190),games:lot(gameHall,156,170),web:lot(studio,156,190),signs:lot(tower,168,250),architecture:lot(site,166,240),music:lot(arcade,158,190)};
/* 페이지 끝: 우체통이 있는 조용한 길 */
const post=E(6,1,22,4,SH+'33','k')+R(-3,-34,6,34,INK)+P('M-17-34V-66a17 17 0 0 1 34 0v32z',RED)+P('M7-34V-81q10 4 10 15v32z','#c43d22','k')+R(-10,-64,20,4,INK,1)+R(-9,-54,18,11,IV,1)+L('M-9-54l9 6l9-6','#8fa09a',1.4);
const bench=E(0,1,44,4,SH+'2b','k')+L('M-30 0V-22M30 0V-22M-30-22V-46M30-22V-46',INK,4)+R(-40,-26,80,6,WD,1)+R(-40,-40,80,6,WD,1)+R(-40,-50,80,6,WD,1);
const strip=hedge(-300,2800)+R(-600,798,3500,40,'#efe3cd')+shade('M-600 798h3500v7h-3500z',.14)+R(-600,836,3500,20,'#fbf6ea')
 +tree(90,832,.95)+cypress(196,832,1)+cypress(246,832,.76)+lamp(420,834,172)+tree(640,832,.7,GI)+T(800,834,1,bench)+tree(980,832,.86)+lamp(1180,834,172)+T(1330,834,1.15,post)+man(1392,834,.9,{p:TLs,t:MU,h:'#7a4a32',arm:'M-7-60L-22-56M9-60L14-43'})+cypress(1540,832,.9)+tree(1680,832,.74,GI)+lamp(1880,834,172)+tree(2060,832,1);
/* 포트폴리오 집들이 서는 길 */
const path=hedge(-300,2800)+R(-600,798,3500,120,'#efe3cd')+L([...Array(76)].map((_,i)=>`M${-590+i*46} 799l-12 37`).join(''),'#dccdb2',1.6)+shade('M-600 798h3500v7h-3500z',.14);
return{defs,houses,strip,path,layers:[[.15,sky],[.32,far()],[.6,air],[.95,town],[1.45,near],[1.6,road]]};
})();
