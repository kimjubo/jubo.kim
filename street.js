/* 간판 거리: 2200x750 좌표(세로 150~900)로 그린 여섯 겹의 벡터 그림. 빛은 왼쪽 위에서 온다.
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
const X=(x,y,z,s,f,c='')=>`<text x="${n(x)}" y="${n(y)}" font-size="${z}" text-anchor="middle" fill="${f}" class="tx ${c}">${s}</text>`;
const SH='#0f3d3a';
const shade=(d,o=.16)=>`<path class="k" d="${d}" fill="${SH}" opacity="${o}"/>`;
const dimH=(x,y,w)=>`<g class="d"><path d="M${x} ${y-7}v14M${x+w} ${y-7}v14M${x} ${y}h${w}M${x+8} ${y-3}l-8 3l8 3M${x+w-8} ${y-3}l8 3l-8 3"/><text x="${x+w/2}" y="${y-6}" text-anchor="middle">${n(w)*50|0}</text></g>`;
const dimV=(x,y,h)=>`<g class="d"><path d="M${x-7} ${y}h14M${x-7} ${y+h}h14M${x} ${y}v${h}M${x-3} ${y+8}l3-8l3 8M${x-3} ${y+h-8}l3 8l3-8"/><text transform="translate(${x-6} ${y+h/2}) rotate(-90)" text-anchor="middle">${n(h)*50|0}</text></g>`;
const axis=(x,y,r)=>`<g class="d"><path stroke-dasharray="14 4 3 4" d="M${x-r*1.3} ${y}h${r*2.6}M${x} ${y-r*1.3}v${r*2.6}"/><text x="${x+r*.75}" y="${y-r*.9}">R${r*50|0}</text></g>`;

/* 창문 */
const win=(x,y,w,h,o={})=>{const t=o.t||IV,a=o.arch,body=a?`M${x} ${y+h}V${y+w/2}a${w/2} ${w/2} 0 0 1 ${w} 0V${y+h}z`:`M${x} ${y}h${w}v${h}h${-w}z`,q=o.q||3;
 let s=a?P(`M${x-q} ${y+h+q}V${y+w/2}a${w/2+q} ${w/2+q} 0 0 1 ${w+q*2} 0V${y+h+q}z`,t):R(x-q,y-q,w+q*2,h+q*2,t);
 s+=P(body,o.lit?'url(#lit)':'url(#gl)');
 if(!o.lit)s+=P(`M${x+w*.12} ${y+h}L${x+w*.72} ${y+(a?w*.3:0)}h${w*.2}L${x+w*.4} ${y+h}z`,'#ffffff55','k');
 if(o.cur)s+=P(`M${x} ${y+(a?w*.4:0)}h${w*.36}q0 ${h*.45} ${-w*.36} ${h*.62}z`,'#fff8ecd9','k')+P(`M${x+w} ${y+(a?w*.4:0)}h${-w*.36}q0 ${h*.45} ${w*.36} ${h*.62}z`,'#fff8ecd9','k');
 s+=shade(a?`M${x} ${y+w/2}a${w/2} ${w/2} 0 0 1 ${w} 0v5a${w/2} ${w/2} 0 0 0 ${-w} 0z`:`M${x} ${y}h${w}v5h${-w+4}v${h-5}h-4z`,.22);
 s+=L(`M${n(x+w/2)} ${n(y+(a?0:0))}V${n(y+h)}M${n(x)} ${n(y+h*(a?.42:.36))}h${n(w)}`,t,2);
 if(!o.ns)s+=R(x-q-4,y+h+q,w+q*2+8,5,o.sc||t)+shade(`M${x-q-2} ${y+h+q+5}h${w+q*2+4}v3h${-w-q*2-4}z`);
 if(o.box)s+=R(x-3,y+h-6,w+6,10,TEs,1)+[...Array(5)].map((_,i)=>C(x+w*(i+.5)/5,y+h-9-(i%2)*2,w*.13,i%2?'#4c9a78':'#2f7f62')).join('')+[.2,.55,.85].map(i=>C(x+w*i,y+h-13,2.4,[RED,MU,IV][i*3|0],'k')).join('');
 return s};
const row=(x,y,w,k,ww,h,o={})=>[...Array(k)].map((_,i)=>win(x+w*(i+.5)/k-ww/2,y,ww,h,{...o,lit:rnd()<.16,cur:rnd()<.35,box:o.box&&rnd()<.5})).join('');
const cornice=(x,y,w,f,fs,h=16)=>{let s=R(x-4,y,w+8,h*.45,f)+R(x-9,y-h*.5,w+18,h*.55,f)+R(x-9,y-h*.5+h*.45,w+18,2,fs,0,'k');for(let i=0;i<w/11-1;i++)s+=R(x+4+i*11,y+h*.45,5,6,fs);return s+shade(`M${x} ${y+h*.45+6}h${w}v7h${-w}z`,.13)};
const wall=(x,y,w,b,f,fs,sw=.16)=>R(x,y,w,b-y,f)+R(x,y,w,b-y,'url(#face)',0,'k')+P(`M${n(x+w*(1-sw))} ${y}h${n(w*sw)}V${b}h${n(-w*sw)}z`,fs,'k');
const rail=(x,y,w,c=INK)=>{let d='';for(let i=0;i<=w/6;i++)d+=`M${n(x+i*6)} ${y}v18`;return R(x-3,y+18,w+6,5,IVs)+L(d,c,1.3)+L(`M${x-2} ${y}h${w+4}`,c,2.4)+shade(`M${x-2} ${y+23}h${w+4}v6h${-w-4}z`,.18)};
const bricks=(x,y,w,h,c)=>{let d='';for(let i=0;i<w*h/520;i++){const X=x+rnd()*(w-14),Y=y+(rnd()*(h/8)|0)*8;d+=`M${n(X)} ${n(Y)}h10`}return`<path class="l k" d="${d}" stroke="${c}" stroke-width="3" fill="none"/>`};
const awn=(x,y,w,h,c1,c2=IV)=>{const k=Math.round(w/15),q=w/k,e=9;let s='';for(let i=0;i<k;i++){const a=x+i*q,b0=x-e+i*(w+e*2)/k,q2=(w+e*2)/k,c=i%2?c2:c1;s+=P(`M${n(a)} ${y}h${n(q)}L${n(b0+q2)} ${y+h}h${n(-q2)}z`,c)+P(`M${n(b0)} ${y+h}h${n(q2)}v5a${n(q2/2)} ${n(q2/2)} 0 0 1 ${n(-q2)} 0z`,c)+shade(`M${n(b0)} ${y+h}h${n(q2)}v5a${n(q2/2)} ${n(q2/2)} 0 0 1 ${n(-q2)} 0z`,.13)}return s+shade(`M${x} ${y+h+12}h${w}v10h${-w}z`,.2)};
/* 상점 1층 */
const shop=(x,b,w,h,o)=>{const y=b-h,dw=Math.min(38,w*.26),dx=o.dl?x+10:x+w-dw-10,gx=o.dl?dx+dw+8:x+10,gw=w-dw-28;
 let s=R(x,y,w,h,o.f)+R(x,y,w,3,'#ffffff44',0,'k');
 s+=R(gx,y+34,gw,h-54,'url(#shopg)')+(o.show?o.show(gx,b-20,gw,h-54):'')+P(`M${n(gx+gw*.1)} ${b-20}L${n(gx+gw*.5)} ${y+34}h${n(gw*.16)}L${n(gx+gw*.26)} ${b-20}z`,'#ffffff3d','k')+L(`M${n(gx)} ${y+34}h${n(gw)}V${b-20}h${n(-gw)}zM${n(gx+gw/2)} ${y+34}V${b-20}`,o.tr||IV,3);
 s+=R(gx,b-17,gw,11,o.p||'#00000022',1)+R(dx,y+34,dw,h-34,o.tr||IV,1)+R(dx+5,y+39,dw-10,h-66,'url(#gl)',1)+P(`M${dx+8} ${b-28}L${dx+dw-10} ${y+42}v14L${dx+15} ${b-28}z`,'#ffffff66','k')+R(o.dl?dx+dw-9:dx+5,b-46,3,14,MUs,1)+R(x-2,b-5,w+4,5,'#8fa09a');
 s+=R(x+4,y+5,w-8,24,o.sf||DK,2);if(o.name)s+=X(x+w/2,y+24,19,o.name,o.nc||IV);
 if(o.aw)s+=awn(x+4,y+31,w-8,20,o.aw);
 s+=[.2,.5,.8].map(i=>L(`M${n(x+w*i)} ${y+3}v-6h7`,INK,1.6)+P(`M${n(x+w*i+4)} ${y-6}h8l3 7h-14z`,o.lc||MU)).join('');return s};
/* 진열창 안 */
const gallery=(x,b,w,h)=>R(x+8,b-h+10,w*.36,h*.55,IV)+R(x+12,b-h+14,w*.36-8,h*.55-8,BU)+P(`M${n(x+12)} ${n(b-h*.45-6)}l${n(w*.12)} -16l${n(w*.1)} 9l${n(w*.36-8-w*.22)} -6v13z`,TL)+C(x+w*.3,b-h+22,4,MU)+L(`M${n(x+w*.72)} ${b-h+10}L${n(x+w*.58)} ${b}M${n(x+w*.72)} ${b-h+10}L${n(x+w*.88)} ${b}`,WD,2.5)+R(x+w*.58,b-h+16,w*.3,h*.5,IV)+P(`M${n(x+w*.62)} ${n(b-h*.55)}q8-22 16-4t16-6`,'none','l');
const film=(x,b,w,h)=>[0,1,2].map(i=>R(x+6+i*(w-8)/3,b-h+8,(w-8)/3-6,h-18,[TE,TL,MU][i],1)+C(x+6+i*(w-8)/3+((w-8)/3-6)/2,b-h*.6,7,[IV,MU,DK][i])+R(x+9+i*(w-8)/3,b-22,(w-8)/3-12,3,IV)).join('');
const vinyl=(x,b,w,h)=>[.22,.5,.78].map((i,j)=>C(x+w*i,b-h*.62,11,DK)+C(x+w*i,b-h*.62,4,[RED,MU,SA][j])).join('')+P(`M${n(x+w*.12)} ${b}v-13h${n(w*.76)}v13z`,WD)+L([...Array(9)].map((_,i)=>`M${n(x+w*(.17+i*.08))} ${b-13}v-9`).join(''),IV,3);
const tech=(x,b,w,h)=>R(x+w*.1,b-34,w*.42,26,DK,2)+R(x+w*.1+3,b-31,w*.42-6,20,'#8fe0cf',1)+L(`M${n(x+w*.16)} ${b-25}h14M${n(x+w*.16)} ${b-19}h22`,TL,2)+R(x+w*.27,b-8,w*.08,8,DK)+R(x+w*.66,b-38,w*.17,34,DK,4)+R(x+w*.66+2,b-34,w*.17-4,25,MU,1);
/* 간판 */
const vsign=(x,y,s,f,c,side=1)=>{const w=38,h=s.length*34+16,x0=side>0?x+10:x-10-w;return L(`M${x} ${y+12}h${side*12}M${x} ${y+h-12}h${side*12}`,INK,4)+R(x0,y,w,h,f,4)+R(x0+w-6,y+2,6,h-4,'#00000026',2,'k')+R(x0+4,y+4,w-8,h-8,c,2)+[...s].map((ch,i)=>X(x0+w/2,y+35+i*34,27,ch,f)).join('')+dimV(x0+(side>0?w+14:-14),y,h)};
const hang=(x,y,r,inner,side=1)=>L(`M${x} ${y-r-12}h${side*(r*2+10)}M${x} ${y-r+8}q${side*r*.7} 0 ${side*r} ${-20}`,INK,3)+L(`M${x+side*(r+6)-r*.5} ${y-r-12}v8M${x+side*(r+6)+r*.5} ${y-r-12}v8`,INK,2)+C(x+side*(r+6),y+2,r,DK)+C(x+side*(r+6),y+2,r-4,IV)+T(x+side*(r+6),y+2,r/26,inner)+axis(x+side*(r+6),y+2,r);
const appI=R(-8,-14,16,28,TL,3)+R(-5.5,-10,11,18,MU,1)+C(0,10.5,1.6,IV);
const brushI=L('M-9 12L6-6',WD,5)+P('M4-9l6 6q8-2 9-14q-12-1-15 8z',RED),noteI=L('M-5 9V-10L10-14V5',TL,3.4)+E(-9,10,5,4,TL)+E(6,6,5,4,TL);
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
/* 간판 싣는 트럭 */
const truck=(x,b,s)=>T(x,b,s,E(4,2,122,6,SH+'3a','k')+R(-112,-22,222,10,DK,2)+R(-114,-98,150,78,IV,4)+R(-114,-34,150,14,TL)+P('M24-98h8q4 0 4 4v60H24z','#00000014','k')+X(-39,-54,30,'간판 제작',TL)+L('M-104-104H28M-104-111H28'+[...Array(12)].map((_,i)=>`M${-98+i*11}-111v7`).join(''),WD,3)+L('M-92-98v-6M18-98v-6',INK,3)+P('M38-20V-82q0-6 6-6h30q6 0 9 5l17 27q12 3 12 12v24z',TE)+P('M38-34h74v14H38z',TEs,'k')+P('M48-79h24q4 0 6 3l12 20H48z','url(#gl)')+P('M54-56l10-23h8L62-56z','#ffffff77','k')+L('M64-79v23',TE,3)+L('M44-50V-24M86-52q3 10 0 28','#a5452f',1.4)+R(48,-48,9,3,INK,1)+R(106,-44,7,9,'#fff0c2',2)+R(104,-24,14,7,ST,2)+[-76,78].map(i=>P(`M${i-23}-16a23 23 0 0 1 46 0z`,DK)+wheel(i,-11,17,.42)).join('')+dimH(-114,22,230));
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
const classic=(x,w,y)=>{let s=wall(x,y,w,base,IV,IVs)+cornice(x,y,w,IV,IVs,22);for(let i=0;i<4;i++){const Y=y+38+i*88;s+=row(x+6,Y,w-12,3,28,52,{t:'#fffaf0',arch:i==0||i==3,box:i==2,sc:IVs});if(i<3)s+=R(x,Y+70,w,5,'#fffaf0')+shade(`M${x} ${Y+75}h${w}v3h${-w}z`)}return s+R(x+18,y-46,44,36,TEs)+R(x+14,y-50,52,7,TE)+R(x+w-44,y-30,22,20,ST)+L(`M${x+w-40} ${y-24}h14M${x+w-40} ${y-18}h14`,'#8fa09a',2)+dimV(x-14,y,base-y)};
const brick=(x,w,y)=>{let g=`M${x} ${y}v-14h${w*.16}v-18h${w*.16}v-18h${w*.36}v18h${w*.16}v18h${w*.16}v14z`;let s=wall(x,y-1,w,base,TE,TEs)+bricks(x+3,y+4,w*.8,base-y-90,'#c65a3f')+P(g,TE)+L(`M${x-3} ${y-14}h${w*.16+3}v-18h${w*.16}v-18h${w*.36}v18h${w*.16}v18h${w*.16+3}`,IV,5)+C(x+w/2,y-20,12,IV)+C(x+w/2,y-20,9,'#fff')+L(`M${x+w/2} ${y-20}v-6M${x+w/2} ${y-20}h5`,INK,2);
 for(let i=0;i<4;i++)s+=row(x+6,y+18+i*70,w-12,3,24,42,{box:i==1});return s};
const mansard=(x,w,y)=>{let s=P(`M${x-5} ${y}L${x+12} ${y-58}H${x+w-12}L${x+w+5} ${y}z`,TL)+P(`M${x+w*.8} ${y-58}h${w*.2-12}L${x+w+5} ${y}h-${w*.2}z`,TLs,'k');let t='';for(let j=0;j<5;j++)for(let i=0;i<w/14-2;i++)t+=`M${n(x+14+i*14+(j%2)*7)} ${y-48+j*11}q5 5 10 0`;s+=`<path class="l k" d="${t}" fill="none" stroke="#256864" stroke-width="1.6"/>`;
 s+=[.25,.7].map(i=>P(`M${n(x+w*i-19)} ${y-36}L${n(x+w*i)} ${y-56}L${n(x+w*i+19)} ${y-36}z`,IV)+R(x+w*i-15,y-37,30,34,IV)+win(x+w*i-9,y-32,18,24,{ns:1})).join('')+R(x+w-34,y-84,18,40,TE)+R(x+w-37,y-88,24,6,TEs);
 return s+wall(x,y,w,base,SA,SAs)+cornice(x,y,w,IV,IVs,14)+row(x+4,y+30,w-8,3,24,52,{})+row(x+4,y+110,w-8,3,24,46,{box:1})+rail(x+8,y+144,w-16)};
const cinema=(x,w,y)=>{let s=wall(x,y,w,base,MU,MUs)+P(`M${x-4} ${y+2}v-12h${w*.2}v-14h${w*.2}v-14h${w*.2+8}v14h${w*.2}v14h${w*.2}v12z`,MU)+L(`M${x-4} ${y-10}h${w*.2}v-14h${w*.2}v-14h${w*.2+8}v14h${w*.2}v14h${w*.2}`,IV,4)+L([.12,.2,.8,.88].map(i=>`M${n(x+w*i)} ${y+8}v52`).join(''),MUs,5)+R(x+w*.3,y+8,w*.4,46,DK,2)+P(`M${x+w/2-8} ${y+18}l20 13l-20 13z`,IV);
 const Y=y+66;s+=P(`M${x-12} ${Y}h${w+24}v36h${-w-24}z`,IV)+R(x-12,Y,w+24,6,RED)+R(x-12,Y+30,w+24,6,RED)+X(x+w/2,Y+26,20,'영상',DK);for(let i=0;i<w/11+1;i++)s+=C(x-7+i*11,Y+3,2,'#fff2c4','k')+C(x-7+i*11,Y+33,2,'#fff2c4','k');
 return s+shade(`M${x} ${Y+36}h${w}v12h${-w}z`,.22)};
const arcade=(x,w,y)=>wall(x,y,w,base,BL,BLs)+cornice(x,y,w,IV,IVs,16)+row(x+4,y+28,w-8,4,22,54,{arch:1})+rail(x+10,y+70,w-20,TLs);
const glassy=(x,w,y)=>{let s=R(x,y,w,base-y,TL)+R(x-5,y-9,w+10,11,DK,1);for(let i=0;i<4;i++)for(let j=0;j<2;j++)s+=R(x+6+i*(w-9)/4,y+10+j*42,(w-9)/4-4,37,(i+j*3)%5==2?'url(#lit)':'url(#gl)',1);s+=P(`M${x+w*.15} ${y+90}L${x+w*.5} ${y+8}h${w*.2}L${x+w*.38} ${y+90}z`,'#ffffff44','k');return s+R(x+12,y-24,40,15,ST,1)+L(`M${x+18} ${y-20}h28M${x+18} ${y-15}h28`,'#8fa09a',2)+L(`M${x+w-26} ${y-9}v-44m-10 8h20m-16 8h12`,INK,2.4)};
const flats=(x,w,y)=>{let s=wall(x,y,w,base,BU,BUs)+R(x-6,y-9,w+12,11,IV)+shade(`M${x} ${y+2}h${w}v6h${-w}z`);for(let i=0;i<3;i++){const Y=y+20+i*66;s+=win(x+12,Y,30,44,{cur:i==1,lit:i==2})+R(x+w*.42,Y-3,w*.46,50,IV)+R(x+w*.42+3,Y,w*.46-6,47,'url(#gl)')+L(`M${n(x+w*.65)} ${Y}v47`,IV,2.5)+rail(x+w*.38,Y+30,w*.54);if(i==0)s+=C(x+w*.82,Y+27,8,'#3d9473')+C(x+w*.87,Y+24,6,'#79bf98')}
 return s+R(x+16,y-42,34,30,WD)+P(`M${x+12} ${y-42}h42l-21-16z`,'#8d5f3b')+L(`M${x+20} ${y-12}v3M${x+46} ${y-12}v3M${x+16} ${y-32}h34M${x+16} ${y-22}h34`,'#8d5f3b',2)};
const site=(x,w,y)=>{let s='';const f=5,h=(base-y)/f;for(let i=0;i<f;i++){const Y=y+i*h;if(i>1)s+=R(x+6,Y+8,w-12,h-8,i==2?'#e8d9c3':'#dfcfb6')+(i>2?row(x+6,Y+22,w-12,4,24,34,{ns:1}):'');else s+=R(x+6,Y+8,w-12,h-8,'#cfe0da');s+=[.04,.32,.62,.9].map(q=>R(x+w*q,Y+8,9,h-8,'#b7c0ba')).join('')+R(x-4,Y,w+8,9,'#d5dad4')+shade(`M${x} ${Y+9}h${w}v5h${-w}z`,.18)}
 s+=[.06,.12,.35,.64,.7,.93].map(q=>L(`M${n(x+w*q)} ${y}v${-rg(10,20)|0}`,TEs,2)).join('');let d='',e='';for(let i=0;i<=5;i++)d+=`M${n(x-12+i*(w+24)/5)} ${y+h*1.1}V${base}`;for(let i=1;i<f+3;i++){const Y=y+h*1.1+i*46-30;if(Y<base){d+=`M${x-14} ${n(Y)}h${w+28}`;e+=R(x-14,Y,w+28,4,WD)}}
 s+=e+L(d,INK,1.8)+L([0,2,4].map(i=>`M${n(x-12+i*(w+24)/5)} ${base}l${n((w+24)/5)} -46M${n(x-12+(i+1)*(w+24)/5)} ${base-92}l${n(-(w+24)/5)} -46`).join(''),INK,1.4);
 s+=R(x+w*.16,y+h*2.4,w*.68,44,TL,2)+R(x+w*.16+4,y+h*2.4+4,w*.68-8,36,IV,1)+X(x+w/2,y+h*2.4+31,26,'건축',TL);
 s+=T(x+w*.5,y,.62,'<g></g>'+man(0,0,1,{p:DK,t:MU,h:RED,arm:'M-7-60L-18-50M9-60L22-74'}));
 for(let i=0;i<w/16;i++)s+=R(x-8+i*16,base-38,14,38,i%2?IV:RED);return s+dimV(x+w+26,y,base-y)};
const tower=(x,w,y)=>{let s=wall(x,y,w,base,BL,BLs)+cornice(x,y,w,IV,IVs,20);for(let i=0;i<5;i++)s+=row(x+6,y+34+i*76,w-12,4,22,48,{box:i==2||i==4,arch:i==0});
 let d='';for(let i=0;i<=6;i++)d+=`M${n(x+10+i*(w-20)/6)} ${y-10}V${y-84}`+(i<6?`M${n(x+10+i*(w-20)/6)} ${y-10}l${n((w-20)/6)} -34`:'');
 return L(d+`M${x+4} ${y-32}h${w-8}M${x+4} ${y-78}h${w-8}`,INK,2)+s+X(x+w/2-2,y-24,72,'간판',TEs,'k')+X(x+w/2-6,y-27,72,'간판',RED)};
const office=(x,w,y)=>{let s=wall(x,y,w,base,TL,TLs)+R(x-5,y-8,w+10,10,IV);for(let i=0;i<8;i++){const Y=y+16+i*52;if(Y<base-70)s+=R(x+8,Y,w-16,28,IV)+[...Array(5)].map((_,j)=>R(x+11+j*(w-20)/5,Y+3,(w-20)/5-4,22,(i*3+j)%7==1?'url(#lit)':'url(#gl)')).join('')}return s};

/* 먼 곳 */
const far=()=>{let s='<g transform="translate(-190 40) scale(1.62 1)">'+P('M-200 900V560Q-40 470 130 520T420 500T700 560T980 500T1290 470T1800 540V900z','url(#hill1)')+P('M-200 900V620Q60 540 300 600T760 610T1200 570T1800 620V900z','url(#hill2)')+'</g>';let x=-460;while(x<2680){const c=Math.min(1,Math.abs(x-1100)/1100),w=rg(38,78),h=rg(130,190)+c*c*90,y=base-h;s+=R(x,y,w,h,'#a9cfc9')+R(x+w*.74,y,w*.26,h,'#97c1bb',0,'k');const t=rnd();if(t<.3)s+=P(`M${n(x-3)} ${n(y)}l${n(w/2+3)} -20l${n(w/2+3)} 20z`,'#97c1bb');else if(t<.6)s+=R(x+w*.2,y-12,w*.3,12,'#97c1bb')+L(`M${n(x+w*.7)} ${n(y)}v-24`,'#97c1bb',2);let d='';for(let i=0;i<h/22-2;i++)for(let j=0;j<w/15-1;j++)if(rnd()<.8)d+=`M${n(x+8+j*13)} ${n(y+14+i*22)}v8`;s+=`<path class="l" d="${d}" fill="none" stroke="#d3e7e0" stroke-width="5"/>`;x+=w+rg(18,95)}return s+R(-600,600,3400,260,'url(#mist)',0,'k')};

const float=(t,d,x,b)=>go('float',`--t:${t}s;--d:-${d}s;--x:${x}px`,b);
const drift=(t,d,x,b)=>go('drift',`--t:${t}s;--d:-${d}s;--x:${x}px`,b);
const bird=(x,y,s,d)=>`<g transform="translate(${x} ${y}) scale(${s})"><g class="flap" style="--d:-${d}s">`+P('M-17-6Q-8-11 0-1Q8-11 17-6Q8-6 2 4Q0 7-2 4Q-8-6-17-6z',INK)+'</g></g>';
const flock=(css,b)=>go('fly',css,b);
const sky=C(1560,345,134,'#fff3d3','k')+C(1560,345,86,'url(#sun)')+axis(1560,345,86)+drift(46,10,50,cloud(330,275,.95))+drift(38,30,-40,cloud(985,255,.62,.9))+drift(52,4,-60,cloud(2070,300,.85))+drift(60,44,44,cloud(60,420,.7,.8));
const air=drift(34,8,36,cloud(760,400,.42,.95))+drift(40,25,-30,cloud(1450,425,.4,.95))+float(9,2,10,balloon(560,338,.86))+float(7,5,-8,balloon(740,275,.36,MU,TL,MUs,TLs))+float(6,1,14,plane(1240,330,.55,-6))
 +flock('--t:36s;--d:-5s;--from:2620px;--to:-420px;--rest:1330px',bird(0,286,1,.1)+bird(38,266,.8,.35)+bird(46,304,.85,.5)+bird(84,290,.7,.2)+bird(92,322,.72,.6))
 +flock('--t:47s;--d:-27s;--from:-420px;--to:2620px;--rest:400px',bird(0,372,.62,.3)+bird(-28,358,.5,.05)+bird(-34,384,.52,.45));
const S=(x,w,o)=>shop(x,base,w,112,o);
/* 건물 사이: 낮은 산울타리와 흰 울타리 */
const hedge=(x,w)=>{let o='',p='';for(let i=0;i<=w/13;i++)o+=C(x+i*13,base-24-(i%3)*4,15+(i%2)*3,i%2?'#6fb394':'#5ba486');for(let i=0;i<w/9;i++)p+=P(`M${n(x+i*9)} ${base}v-26l3-4l3 4v26z`,'#fffaf0');return o+R(x-8,base-24,w+16,26,'#4f967a')+p+R(x-2,base-20,w+4,3,IVs)+R(x-2,base-9,w+4,3,IVs)};
/* 여섯 채: 간판, 그림, 영상, 음악, 앱·웹, 건축 */
const town=crane(1908,800,288)+hedge(-500,622)+hedge(308,164)+hedge(628,164)+hedge(958,154)+hedge(1286,176)+hedge(1638,154)+hedge(1984,720)
 +tower(130,168,330)+mansard(480,140,560)+cinema(800,150,590)+arcade(1120,158,594)+glassy(1470,160,600)+site(1800,166,430)
 +S(130,168,{f:TLs,sf:DK,name:'SIGN',aw:TE,show:film})+S(480,140,{f:TL,sf:IV,nc:TL,name:'그림',show:gallery,lc:RED})+S(800,150,{f:'#8a5c1f',sf:DK,name:'MOVIE',show:film,lc:IV})
 +S(1120,158,{f:TEs,sf:IV,nc:TEs,name:'음악',dl:1,aw:TE,show:vinyl})+S(1470,160,{f:DK,sf:MU,nc:DK,name:'앱·웹',show:tech,lc:IV})
 +vsign(620,586,'그림',TL,IV)+hang(1120,640,20,noteI,-1)+hang(1470,640,20,appI,-1)+cypress(1012,802,.8)+cypress(1050,802,.62)+cypress(1712,802,.9);
const pave=R(-600,798,3500,40,'#efe3cd')+L([...Array(76)].map((_,i)=>`M${-590+i*46} 799l-12 37`).join(''),'#dccdb2',1.6)+L('M-600 816H2900','#dccdb2',1.4)+shade('M-600 798h3500v7h-3500z',.14)+R(-600,836,3500,9,'#fbf6ea')+R(-600,845,3500,5,'#b9b19f')+R(-600,850,3500,500,'#5f7f7a')+R(-600,850,3500,7,'#4e6d68',0,'k')+[...Array(36)].map((_,i)=>R(-590+i*98,884,56,6,'#f3ead6',1)).join('');
const GI=['#c98d2c','#e8b34b','#f7d98b'];
const near=pave+tree(-300,832,.8,GI)+lamp(-130,834,172)+tree(40,832,.95)+tree(388,832,.92)+lamp(452,834,172)+tree(716,832,.7,GI)+man(868,834,.86,{p:TLs,t:IV,arm:'M-7-60L-15-44M9-60L17-50',x:R(13,-52,13,17,TE,1)})+man(908,834,.8,{p:DK,t:RED,h:'#7a4a32'})+lamp(1086,834,172)+man(1236,834,.86,{p:'#8a5c1f',t:TL,arm:'M-7-60L-14-43M9-60L15-66L10-74'})+tree(1368,832,.8)+man(1600,834,.84,{p:DK,t:MU,h:'#7a4a32'})+tree(1716,832,.72,GI)+lamp(1782,834,172)+tree(2080,832,1)+lamp(2240,834,172)+tree(2390,832,.8,GI);
/* 도로: 가끔 하나씩 지나감. rest는 움직임을 끈 사람에게 보일 자리 */
const road=go('drive','--k:drive-bike;--t:46s;--d:-4s;--rest:660px',bike(0,866,.84))+go('drive','--k:drive-left;--t:37s;--d:-26s;--rest:1540px',car(0,872,.92))+go('drive','--k:drive-right;--t:33s;--d:-19s;--rest:1010px',truck(0,890,.92));
 +truck(708,858,.86)+tree(868,832,.7)+man(945,834,.86,{p:'#8a5c1f',t:TL,arm:'M-7-60L-14-43M9-60L15-66L10-74'})+lamp(1000,834,166)+tree(1158,832,.8,GI)+bike(1228,834,.74,TL)+man(1290,834,.88,{p:TLs,t:MU,h:'#7a4a32'})+lamp(1352,834,176)+tree(1512,832,1.04);
const defs=`<defs><linearGradient id="gl" x2=".5" y2="1"><stop stop-color="#e3f3f1"/><stop offset="1" stop-color="#8fc0c4"/></linearGradient><linearGradient id="lit" x2="0" y2="1"><stop stop-color="#ffe9b0"/><stop offset="1" stop-color="#f6c566"/></linearGradient><linearGradient id="shopg" x2="0" y2="1"><stop stop-color="#5c8f8c"/><stop offset="1" stop-color="#cfe3d9"/></linearGradient><linearGradient id="face" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#7a3f2c" stop-opacity=".1"/></linearGradient><linearGradient id="hill1" x2="0" y2="1"><stop stop-color="#b9dbd3"/><stop offset="1" stop-color="#e6ecd9"/></linearGradient><linearGradient id="hill2" x2="0" y2="1"><stop stop-color="#9fcdc1"/><stop offset="1" stop-color="#dfe9d6"/></linearGradient><linearGradient id="mist" x2="0" y2="1"><stop stop-color="#fbeeda" stop-opacity="0"/><stop offset="1" stop-color="#fbeeda" stop-opacity=".85"/></linearGradient><linearGradient id="sun" x2="0" y2="1"><stop stop-color="#ffd884"/><stop offset="1" stop-color="#f8ab6c"/></linearGradient></defs>`;
return{defs,layers:[[.15,sky],[.32,far()],[.6,air],[.95,town],[1.45,near],[1.6,road]]};
})();
