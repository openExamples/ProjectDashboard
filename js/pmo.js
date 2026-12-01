/* © 2026 Иван Селиховкин · https://iselihovkin.com/ · km-license
   Код — лицензия MIT: можно использовать и изменять при сохранении этой строки. */
/* Сводка PMO «OneTrade» на день статуса Д42.
   Источники: data/pmo-data.js (снимок Ганта: EVA, S-кривая, ИСР, вехи), data/risks.js + data/risks-view.js (реестр рисков и проблем),
   data/comms.js (журнал коммуникаций), data/benefits.js (выгоды), js/status.js (светофоры стейкхолдеров). */
(()=>{
const D=window.PMO_DATA,P=D.P,NOW=D.status,$=s=>document.getElementById(s);
const V=window.OT_RV,CM=window.OT_COMMS,BN=window.OT_BEN;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const usd=v=>(v<0?'−':'')+'$'+Math.round(Math.abs(v)).toLocaleString('ru-RU').replace(/\s/g,' ');
const tys=v=>(v<0?'−':'')+'$'+(Math.abs(v)/1000).toFixed(1).replace('.',',')+' тыс.';
const fx=(v,n=2)=>v.toFixed(n).replace('.',',');
const C={g:'#2f9e5b',y:'#e0a21b',r:'#d4472f',grey:'#9aa1ad',ink:'#1a2130',ink2:'#5d6573',line:'#e3e6ec',acc:'#3b5bdb',pv:'#8a93a6',ev:'#2f9e5b',ac:'#d4472f'};

/* Календарь: старт — первый понедельник следующего месяца, как на остальных страницах портала */
const DAY=864e5,dow=n=>(new Date(n*DAY).getUTCDay()+6)%7;
const S0=(()=>{const n=new Date();let s=Math.round(Date.UTC(n.getFullYear(),n.getMonth()+1,1)/DAY);while(dow(s)!==0)s++;return s})();
const wd=k=>{let t=S0,n=k-1;while(n>0){t++;if(dow(t)<5)n--}return t};
const dd=k=>{const d=new Date(wd(k)*DAY),p=x=>String(x).padStart(2,'0');return p(d.getUTCDate())+'.'+p(d.getUTCMonth()+1)+'.'+d.getUTCFullYear()};
$('sdate').textContent=dd(NOW);

const ms=c=>D.ms.find(m=>m.c===c);
const DEC=ms('5.4'),BETA=ms('4.1.8'),BEND=ms('4.6');
const DEADLINE=94;                         // заседание совета директоров — жёсткая дата

/* ── Риски: общие цифры из реестра ── */
const TH=V.R.filter(r=>r.t==='T');
const quant=TH.filter(V.isQuant);
const need=quant.reduce((s,r)=>s+V.reserve(r),0);
const left=V.RES.cont-V.RES.used;
const overrun=Math.max(0,P.eac-P.bac);
const highNoB=V.R.filter(r=>r.st==='act'&&V.sc(r)>=3&&r.A&&!r.A.ready);
const zeroOpen=V.R.filter(r=>r.zero&&r.st==='act'&&!V.mitDone(r));
const zeroEsc=V.R.filter(r=>r.zero&&r.st==='esc'&&r.escSt&&r.escSt.s!=='acc');
const W={1:1,2:3,3:9};
const idx=M=>{let n=0;for(const p of[1,2,3])for(const i of[1,2,3])n+=M[p][i-1]*W[V.lv(p,i)];return n};
const IDX=V.DYN.map(d=>idx(d.M)),IDX_NOW=IDX[2],IDX_LIM=120;

/* ── Коммуникации за 10 рабочих дней ── */
const LOG=CM.LOG.filter(l=>l.d>NOW-10&&l.d<=NOW);
const nH=LOG.filter(l=>l.st==='held').length,nM=LOG.filter(l=>l.st==='moved').length,nX=LOG.filter(l=>l.st==='missed').length;

/* 1. Светофоры */
const ST=window.OT_STATUS?OT_STATUS.compute():null;
const shTxt=ST?ST.stakeholders.items.filter(i=>i.lvl!=='info').map(i=>i.t.replace(/^SH-\d+ /,'')).slice(0,1).join(''):'';
const shLvl=ST?{red:'r',amber:'y',green:'g'}[ST.stakeholders.lvl]||'grey':'grey';
const L=[['Сроки',DEC.f>DEADLINE?'r':'g',`Прогноз решения совета Д${DEC.f} при заседании Д${DEADLINE}: тестовые счета не открыты (I-01). SPI ${fx(P.spi)}`],
 ['Бюджет',overrun>left-need?'r':overrun>0?'y':'g',`CPI ${fx(P.cpi)}; прогноз EAC ${usd(P.eac)} при бюджете ${usd(P.bac)}: перерасход ${usd(overrun)} — больше свободного резерва`],
 ['Содержание','y','CR-005 (второй QA-инженер) на Совете Д45; меры реагирования ещё не в базовом плане — готовится CR-006'],
 ['Риски','r',`${highNoB.length} высоких риска без готового плана Б, ${zeroOpen.length} риска комплаенса вне аппетита не эскалированы`],
 ['Стейкхолдеры',shLvl,shTxt||'Без отклонений'],
 ['Коммуникации',nX?'y':'g',`За 10 дней: ${nX} пропущено (статус закупок), ${nM} перенесено (data-инженер)`],
 ['Качество','y','Пилот: 4 инцидента за две недели (I-09…I-12); контрольная карта задержки котировок дала 2 сигнала']];
$('lights').innerHTML=L.map(([n,c,t])=>`<div class="lt"><span class="dot ${c}"></span><div><b>${n}</b><span>${esc(t)}</span></div></div>`).join('');

/* 2. Обратный отсчёт */
const rd=n=>n%10===1&&n%100!==11?'рабочий день':[2,3,4].includes(n%10)&&![12,13,14].includes(n%100)?'рабочих дня':'рабочих дней';
$('cd').innerHTML=[[45-NOW,'до Совета по изменениям','Д45 · CR-005 и CR-006','y'],
 [BETA.f-NOW,'до готовности бета-группы',`прогноз Д${BETA.f} · план Д${BETA.b}`,'y'],
 [DEADLINE-NOW,'до заседания совета директоров',`Д${DEADLINE} · прогноз результатов Д${DEC.f}`,'r']]
 .map(([n,t,d,c])=>`<div class="cdi ${c}"><div class="cdn">${n}</div><div class="cdu">${rd(n)}</div><div class="cdt">${t}</div><div class="cdd">${d}</div></div>`).join('');

/* 3. EVA: спидометры и плитки */
function gauge(v,label){const W=200,H=120,cx=100,cy=105,r=80;const a=x=>Math.PI*(1-(Math.max(0.5,Math.min(1.5,x))-0.5));
  const arc=(x0,x1,col)=>{const p=t=>[cx+r*Math.cos(a(t)),cy-r*Math.sin(a(t))];const [x,y]=p(x0),[X,Y]=p(x1);return`<path d="M${x},${y} A${r},${r} 0 0 1 ${X},${Y}" stroke="${col}" stroke-width="16" fill="none"/>`};
  const ang=a(v),nx=cx+(r-6)*Math.cos(ang),ny=cy-(r-6)*Math.sin(ang);
  const col=v<0.9?C.r:v<0.97?C.y:C.g;
  return`<svg viewBox="0 0 ${W} ${H}" class="gauge">${arc(0.5,0.9,C.r)}${arc(0.9,0.97,C.y)}${arc(0.97,1.5,C.g)}
  <line x1="${cx}" y1="${cy}" x2="${nx}" y2="${ny}" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="6" fill="${C.ink}"/>
  <text x="${cx}" y="${cy-28}" text-anchor="middle" class="gv" fill="${col}">${fx(v)}</text><text x="${cx}" y="${H-1}" text-anchor="middle" class="gl">${label}</text>
  <text x="14" y="${H-1}" class="gs">0,5</text><text x="${W-14}" y="${H-1}" text-anchor="end" class="gs">1,5</text></svg>`;}
$('gauges').innerHTML=gauge(P.spi,'SPI — сроки')+gauge(P.cpi,'CPI — стоимость');
const T=[['PV','плановый объём',usd(P.pv)],['EV','освоенный объём',usd(P.ev)],['AC','фактические затраты',usd(P.ac)],
 ['SV','EV − PV',usd(P.sv),'r'],['CV','EV − AC',usd(P.cv),'r'],['BAC','бюджет',usd(P.bac)],['EAC','прогноз затрат',usd(P.eac),'r'],['ETC','осталось потратить',usd(P.etc)],['VAC','BAC − EAC',usd(P.vac),'r'],['TCPI','нужная эффективность',fx(P.tcpi),'y']];
$('evt').innerHTML=T.map(([k,n,v,c])=>`<div class="evt ${c||''}"><b>${k}</b><span class="v">${v}</span><span class="n">${n}</span></div>`).join('');
const cv=D.curve,at=k=>[cv.ev[k]/cv.pv[k],cv.ev[k]/cv.ac[k]],SP=[14,28,42].map(at);
const sp=(arr,col)=>{const w=90,h=26,mn=0.8,mx=1.1;const Y=v=>h-4-(v-mn)/(mx-mn)*(h-8);const pts=arr.map((v,i)=>`${4+i*(w-8)/(arr.length-1)},${Y(v)}`).join(' ');return`<svg viewBox="0 0 ${w} ${h}" class="spark"><line x1="0" x2="${w}" y1="${Y(1)}" y2="${Y(1)}" stroke="${C.line}" stroke-dasharray="3 2"/><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2"/></svg>`};
const spi=SP.map(x=>x[0]),cpi=SP.map(x=>x[1]);
$('sparks').innerHTML=`<div><span>SPI Д14 → Д28 → Д42</span>${sp(spi,C.y)}<b>${spi.map(v=>fx(v)).join(' → ')}</b></div><div><span>CPI Д14 → Д28 → Д42</span>${sp(cpi,C.y)}<b>${cpi.map(v=>fx(v)).join(' → ')}</b></div>`;

/* 4. S-кривая */
(()=>{const W=560,H=250,pl=58,pr=12,pt=12,pb=28,n=cv.pv.length-1,mx=Math.max(...cv.pv,P.eac)*1.04;
 const x=d=>pl+(W-pl-pr)*d/n,y=v=>pt+(H-pt-pb)*(1-v/mx);
 const line=(a,col)=>`<polyline points="${a.map((v,d)=>`${x(d)},${y(v)}`).join(' ')}" fill="none" stroke="${col}" stroke-width="2.5"/>`;
 let s=`<svg viewBox="0 0 ${W} ${H}" class="chart">`;
 [0,50e3,100e3,150e3,200e3,250e3].forEach(v=>s+=`<line x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}" stroke="${C.line}"/><text x="${pl-6}" y="${y(v)+4}" text-anchor="end">$${v/1e3} тыс.</text>`);
 [0,20,40,60,80,99].forEach(d=>s+=`<text x="${x(d)}" y="${H-8}" text-anchor="middle">Д${d}</text>`);
 s+=line(cv.pv,C.pv)+line(cv.ev,C.ev)+line(cv.ac,C.ac);
 s+=`<line x1="${x(NOW)}" x2="${x(NOW)}" y1="${pt}" y2="${H-pb}" stroke="${C.y}" stroke-width="2"/><text x="${x(NOW)+4}" y="${pt+12}" fill="#a06f00" style="font-weight:700">статус Д${NOW}</text>`;
 s+=`<line x1="${x(NOW)}" x2="${x(n)}" y1="${y(P.eac)}" y2="${y(P.eac)}" stroke="${C.ac}" stroke-dasharray="4 3"/><text x="${x(n)}" y="${y(P.eac)-5}" text-anchor="end" fill="${C.ac}">EAC ${usd(P.eac)}</text>`;
 s+=`<text x="${x(n)}" y="${y(P.bac)+14}" text-anchor="end" fill="${C.pv}">BAC ${usd(P.bac)}</text></svg>`;
 $('scurve').innerHTML=s+`<div class="lg"><span><i style="background:${C.pv}"></i>PV — план</span><span><i style="background:${C.ev}"></i>EV — освоено</span><span><i style="background:${C.ac}"></i>AC — потрачено</span></div><p class="cap">До Д37 освоенный объём шёл точно по плану (SPI = 1), а затраты с первых недель обгоняли его: облако подорожало (CR-002). Отставание по срокам появилось на Д38–Д42: бета-группа должна была начать подготовку, а счета не открыты.</p>`;})();

/* 5. MTA */
(()=>{const pts=['Д0 · Baseline 2','Д22','Д32','Д42'],ML=[[BETA,'#3b5bdb'],[BEND,'#2f9e5b'],[DEC,'#d4472f']];
 const M=ML.map(([m,col])=>[m.n.replace('Результаты представлены совету директоров','Решение совета'),[m.b,m.b,m.b,m.f],col]);
 const W=560,H=250,pl=44,pr=150,pt=14,pb=30,lo=70,hi=102;
 const x=i=>pl+(W-pl-pr)*i/(pts.length-1),y=v=>pt+(H-pt-pb)*(1-(v-lo)/(hi-lo));
 let s=`<svg viewBox="0 0 ${W} ${H}" class="chart">`;
 [70,75,80,85,90,95,100].forEach(v=>s+=`<line x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}" stroke="${C.line}"/><text x="${pl-6}" y="${y(v)+4}" text-anchor="end">Д${v}</text>`);
 pts.forEach((p,i)=>s+=`<text x="${x(i)}" y="${H-10}" text-anchor="middle">${p}</text>`);
 s+=`<line x1="${pl}" x2="${W-pr}" y1="${y(DEADLINE)}" y2="${y(DEADLINE)}" stroke="${C.r}" stroke-dasharray="5 3"/><text x="${(x(1)+x(2))/2}" y="${y(DEADLINE)+14}" text-anchor="middle" fill="${C.r}" style="font-size:10.5px;font-weight:700">заседание совета Д${DEADLINE}</text>`;
 M.forEach(([n,a,col])=>{s+=`<polyline points="${a.map((v,i)=>`${x(i)},${y(v)}`).join(' ')}" fill="none" stroke="${col}" stroke-width="2.5"/>`+a.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="${col}"/><text x="${x(i)}" y="${y(v)-8}" text-anchor="middle" style="font-size:10px" fill="${col}">${v}</text>`).join('')+`<foreignObject x="${W-pr+8}" y="${y(a[3])-12}" width="${pr-10}" height="36"><div xmlns="http://www.w3.org/1999/xhtml" class="fo" style="text-align:left;color:${col};font-weight:600">${esc(n)}</div></foreignObject>`;});
 s+=`</svg>`;$('mta').innerHTML=s+`<p class="cap">Линия ползёт вверх — веха съезжает. Три отчёта подряд вехи держались, на Д42 все три сдвинулись на 5 дней разом: они стоят на одной цепочке после открытия счетов (I-01). Решение совета ушло за дату заседания.</p>`;})();

/* 6. Лента вех */
const MSN={done:'✓ выполнено',late:'⚠ сдвигается',ok:'в плане'};
const MI={done:'✓',late:'⚠',ok:'◇'};
$('ms').innerHTML=D.ms.slice().sort((a,b)=>a.b-b.b).map(m=>{const s=m.pct>=100?'done':m.f>m.b?'late':'ok';return`<span class="msc ${s}" title="${MSN[s]}">${MI[s]} ${esc(m.n)} · ${m.b===m.f?`<b>Д${m.f}</b>`:`Д${m.b} → <b>Д${m.f}</b>`}</span>`}).join('');

/* 7. Риски и аппетит */
const Mx=V.DYN[2].M,ZC=['','zl','zo','zr'];
let mx=`<div class="mini">`;for(let p=3;p>=1;p--){mx+=`<span class="ax">${['','низк.','сред.','выс.'][p]}</span>`;for(let i=1;i<=3;i++){const n=Mx[p][i-1];mx+=`<span class="mc ${ZC[V.lv(p,i)]}">${n||''}</span>`;}}
mx+=`<span></span><span class="ax">низк.</span><span class="ax">сред.</span><span class="ax">выс.</span></div><div class="cap">вероятность ↑ / влияние → · угрозы, включая эскалированные</div>`;
const tmax=Math.max(IDX_NOW,IDX_LIM)*1.15;
$('rk').innerHTML=`<div class="rkrow">${mx}<div class="idx"><div class="cap">Индекс рисков (Н×1 + С×3 + В×9)</div>
 <div class="therm"><span class="fill" style="width:${IDX_NOW/tmax*100}%"></span><span class="thr" style="left:${IDX_LIM/tmax*100}%"></span></div>
 <div class="thl"><span>Д0: <b>${IDX[0]}</b></span><span>Д22: <b>${IDX[1]}</b></span><span>сейчас: <b class="warn">${IDX_NOW}</b></span><span>порог спонсора: <b>${IDX_LIM}</b></span><span>цель после мер: <b>${IDX[3]}</b></span></div></div></div>
 <div class="chk">
 <div class="ck bad">✕<span><b>Комплаенс и репутация:</b> ${zeroOpen.map(r=>r.id).join(', ')} вне аппетита, не эскалированы, меры не завершены; эскалация ${zeroEsc.map(r=>r.id).join(', ')} ждёт ответа спонсора — у совета нулевая толерантность</span></div>
 <div class="ck bad">✕<span><b>Высокие риски:</b> ${highNoB.length} без готового плана Б (${highNoB.map(r=>r.id).join(', ')})</span></div>
 <div class="ck warn">!<span><b>Общий уровень:</b> ${IDX_NOW} при пороге ${IDX_LIM} — рост за счёт 17 новых рисков мозгового штурма и уроков пилота; после мер плана А — ${IDX[3]}</span></div></div>
 <p class="cap">Порог спонсора — учебное значение. Подробности и карточки рисков — во вкладке «Риски».</p>`;

/* 8. Парето */
(()=>{const R=[['Счета не открыты: заявка не начата (I-01)',5],['Обход бонусов кешбэка (I-10)',3],['Блокировка API-ключа биржей (I-12)',2],['Обход лимита позиций (I-11)',1.5]];
 const tot=R.reduce((s,x)=>s+x[1],0),W=560,H=250,pl=34,pr=40,pt=12,pb=58,bw=(W-pl-pr)/R.length,mxv=6;
 const y=v=>pt+(H-pt-pb)*(1-v/mxv),yc=p=>pt+(H-pt-pb)*(1-p);
 let s=`<svg viewBox="0 0 ${W} ${H}" class="chart">`,acc=0,pts=[];
 [0,2,4,6].forEach(v=>s+=`<line x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}" stroke="${C.line}"/><text x="${pl-6}" y="${y(v)+4}" text-anchor="end">${v}</text>`);
 s+=`<line x1="${pl}" x2="${W-pr}" y1="${yc(.8)}" y2="${yc(.8)}" stroke="${C.r}" stroke-dasharray="4 3"/><text x="${W-pr+4}" y="${yc(.8)+4}" fill="${C.r}">80 %</text>`;
 R.forEach(([n,v],i)=>{acc+=v;const X=pl+i*bw+12;s+=`<rect x="${X}" y="${y(v)}" width="${bw-24}" height="${y(0)-y(v)}" fill="${i<2?'#5468c9':'#b9c1e6'}" rx="3"/><text x="${X+(bw-24)/2}" y="${y(v)-5}" text-anchor="middle" style="font-weight:700">${fx(v,v%1?1:0)}</text>`;
  s+=`<foreignObject x="${pl+i*bw+2}" y="${H-pb+4}" width="${bw-4}" height="${pb}"><div xmlns="http://www.w3.org/1999/xhtml" class="fo">${esc(n)}</div></foreignObject>`;pts.push([X+(bw-24)/2,yc(acc/tot),Math.round(acc/tot*100)]);});
 s+=`<polyline points="${pts.map(p=>p[0]+','+p[1]).join(' ')}" fill="none" stroke="${C.ink}" stroke-width="2"/>`+pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${C.ink}"/><text x="${p[0]+6}" y="${p[1]-6}" style="font-size:10px">${p[2]}%</text>`).join('');
 $('pareto').innerHTML=s+`</svg><p class="cap">Рабочие дни: у I-01 — сдвиг критического пути по прогнозу, у остальных — простой калибровки и разбор. Главная причина — не техника, а процесс: заявку на счета никто не начал, а пропущенную встречу по закупкам никто не перенёс. Остальные три — пилотные пользователи нашли обходы правил; это урок для беты (R-44).</p>`;})();

/* 9. Пульс-опрос команды (учебные данные) */
const SV=[['архитектура и комплаенс',9],['архитектура и комплаенс',8],['DevOps',10],['DevOps',9],['разработка',8],['тестирование',7],['тестирование',6],['QA и data',4],['QA и data',5]];
const pr=SV.filter(x=>x[1]>=9).length,de=SV.filter(x=>x[1]<=6).length,pa=SV.length-pr-de,nps=Math.round((pr-de)/SV.length*100);
$('nps').innerHTML=`<div class="npsv"><button type="button" class="big ${nps<=0?'bad':''} npsbtn" data-tip="npstip" aria-expanded="false" title="Как рассчитан">${nps>0?'+':''}${nps}</button><button type="button" class="ib" data-tip="npstip" aria-label="Как рассчитан eNPS">i</button><div class="cap">eNPS команды проекта<br>«Насколько вы готовы порекомендовать работу в этом проекте коллеге?» (0–10)</div></div>
 <div class="npsb"><span style="flex:${de};background:${C.r}">${de} критика</span><span style="flex:${pa};background:${C.grey}">${pa} нейтр.</span><span style="flex:${pr};background:${C.g}">${pr} сторонн.</span></div>
 <div class="dots">${SV.map(([n,v])=>`<span class="sd" title="${esc(n)}: ${v}" style="background:${v>=9?C.g:v<=6?C.r:C.grey}">${v}</span>`).join('')}</div>
 <div class="tip" id="npstip" hidden><b>Как получилось ${nps}</b><br>Анонимно опрошено ${SV.length} человек, оценки 0–10; РП не участвует.<br>Сторонники (9–10): <b>${pr}</b> из ${SV.length} = ${Math.round(pr/SV.length*100)} %<br>Нейтральные (7–8): <b>${pa}</b> — в формулу не входят, но считаются в общем числе<br>Критики (0–6): <b>${de}</b> из ${SV.length} = ${Math.round(de/SV.length*100)} %<br>eNPS = ${Math.round(pr/SV.length*100)} % − ${Math.round(de/SV.length*100)} % = <b>${nps}</b></div>
 <p class="cap">Критики — там, где перегруз: QA и data (I-02, I-03) и тестирование. Это подтверждает риски R-10 «QA-лид выгорает» и R-41 «конкурент переманивает людей». Результаты показаны по группам ролей, а не по именам: опрос анонимный.</p>
 <p class="cap">Данные опроса — учебные.</p>`;

/* 10. Резерв — водопад */
(()=>{const S=[['Резерв по уставу',V.RES.cont,'base'],['Израсходовано (CR-002, I-10)',-V.RES.used,'neg'],['Прогноз перерасхода по CPI',-overrun,'neg'],['Нужно на планы Б',-need,'neg'],['Свободно или дефицит',0,'end']];
 let cur=0;const lvls=[0];S.forEach(([n,v,t])=>{if(t==='base')cur=v;else if(t==='neg')cur+=v;lvls.push(cur)});
 const lo=Math.min(...lvls),hi=V.RES.cont*1.08;
 const W=560,H=240,pl=50,pr=10,pt=14,pb=46,bw=(W-pl-pr)/S.length,y=v=>pt+(H-pt-pb)*(1-(v-lo)/(hi-lo));
 let s=`<svg viewBox="0 0 ${W} ${H}" class="chart"><line x1="${pl}" x2="${W-pr}" y1="${y(0)}" y2="${y(0)}" stroke="${C.ink2}"/><text x="${pl-6}" y="${y(0)+4}" text-anchor="end">$0</text>`;cur=0;
 S.forEach(([n,v,t],i)=>{let a,b;if(t==='base'){a=0;b=v;cur=v}else if(t==='end'){a=Math.min(0,cur);b=Math.max(0,cur)}else{a=cur+v;b=cur;cur=cur+v}
  const X=pl+i*bw+10,col=t==='neg'?C.r:t==='end'?(cur<0?C.r:C.g):'#5468c9';
  const lab=t==='neg'?'−'+tys(-v).replace('$','$'):t==='end'?(cur<0?'дефицит '+tys(-cur):tys(cur)):tys(v);
  s+=`<rect x="${X}" y="${y(b)}" width="${bw-20}" height="${Math.max(2,y(a)-y(b))}" fill="${col}" rx="3" ${t==='end'&&cur<0?'fill-opacity=".85"':''}/><text x="${X+(bw-20)/2}" y="${(t==='end'&&cur<0?y(0)-5:y(b)-5)}" text-anchor="middle" style="font-weight:700;font-size:11px">${lab}</text>`;
  s+=`<foreignObject x="${pl+i*bw}" y="${H-pb+4}" width="${bw}" height="${pb}"><div xmlns="http://www.w3.org/1999/xhtml" class="fo">${esc(n)}</div></foreignObject>`;});
 const mg=V.RES.mgmt-V.RES.mgmtUsed;
 $('wf').innerHTML=s+`</svg><p class="cap">Резерв на непредвиденные расходы ${usd(V.RES.cont)}: ${usd(V.RES.used)} уже ушло на облако (CR-002) и обход бонусов (I-10). Если перерасход продолжится в том же темпе (CPI ${fx(P.cpi)}), резерва не хватит: дефицит ${usd(-cur)}. Управленческий резерв спонсора — ${usd(mg)} из ${usd(V.RES.mgmt)}; тратить его может только спонсор.</p>`;})();

/* 11. Загрузка: сколько работ одновременно на человеке в каждом окне (по прогнозу Ганта) */
(()=>{const WK=[[71,75],[76,80],[81,85],[86,90],[91,95],[96,99]];
 const who=[['QA-лид · Илья Сомов',/QA/],['Data-инженер · Артём Шилов',/Data/]];
 const load=re=>WK.map(([a,b])=>{let m=0;for(let d=a;d<=b;d++){const n=D.tasks.filter(t=>re.test(t.res)&&t.es<d&&d<=t.ef).length;m=Math.max(m,n)}return m});
 const MX=5;
 $('load').innerHTML=who.map(([n,re])=>{const a=load(re);return`<div class="lr" style="grid-template-columns:130px minmax(0,1fr)"><b>${n}</b><div class="lbars" style="grid-template-columns:repeat(6,1fr)">${a.map(v=>`<div class="lb"><span style="height:${v/MX*100}%;background:${v>1?C.r:C.g}"></span><em>${v}</em></div>`).join('')}<span class="lim" style="bottom:${1/MX*100}%"></span></div></div>`}).join('')
 +`<div class="lw" style="grid-template-columns:repeat(6,1fr);margin-left:140px">${WK.map(([a,b])=>`<span>Д${a}–${b}</span>`).join('')}</div><p class="cap">Сколько работ из Ганта идут у человека одновременно (максимум за окно). Линия — лимит 1. У QA-лида на Д81–85 четыре серии тестов разом (I-02) — на решении CR-005; у data-инженера пик в фазе 5 (I-03).</p>`;})();

/* 12. Прогресс по результатам ИСР */
const END=Math.max(D.END,100);
$('wbs').innerHTML=D.l2.map(r=>{const pc=Math.round(r.ev/r.bac*100),shift=r.ef-r.bef;
 return`<div class="wr"><span class="wc">${r.c}</span><span class="wn">${esc(r.n)}</span><div class="wbar">${shift>0?`<span style="position:absolute;bottom:0;height:3px;border-radius:2px;background:#8a93a6;left:${r.bes/END*100}%;width:${(r.bef-r.bes)/END*100}%"></span>`:''}<span class="wt" style="left:${r.es/END*100}%;width:${Math.max(.6,(r.ef-r.es)/END*100)}%"><i style="width:${pc}%"></i></span><span class="wnow" style="left:${NOW/END*100}%"></span></div><b class="wp">${pc}%</b></div>`}).join('')
 +`<p class="cap">Полоса — срок результата по прогнозу Ганта, заливка — доля освоенного объёма (EV / BAC). Серая черта под полосой — где результат стоял по Baseline 2. Жёлтая черта — день статуса Д${NOW}. Всё, что до черты, сдано; всё после — сдвинуто на 5 дней.</p>`;

/* 13. Выгоды */
const bnote={B1:'старые приложения отключаются после запуска',B2:'промо-ролик к Д97, кампания запуска позже',B3:'проверка спроса — после проекта',B4:`прогноз Д${DEC.f} позже заседания совета Д${DEADLINE}`,N1:'процесс беты описывается по ходу'};
const bc=b=>{const f=BN.benFc?BN.benFc(b):b.fc;return f==='risk'?'r':f==='watch'?'y':'g'};
$('ben').innerHTML=BN.BEN.map(b=>`<div class="bn"><span class="dot ${bc(b)}"></span><b>${b.id}</b><span>${esc(b.name)}</span><em>${esc(bnote[b.id]||b.val||'')}</em></div>`).join('')
 +(BN.ASSUME||[]).map(a=>`<div class="bn as"><span class="dot ${a.st==='ok'?'g':'y'}"></span><b>${a.id}</b><span>${esc(a.t)}</span><em>${esc(a.note||'')}</em></div>`).join('');

/* 14. Коммуникации */
(()=>{const v=[nH,nM,nX],col=[C.g,C.y,C.r],tot=nH+nM+nX;let a=0,s=`<svg viewBox="0 0 120 120" class="donut">`;
 v.forEach((x,i)=>{if(!x)return;const a0=a/tot*2*Math.PI,a1=(a+x)/tot*2*Math.PI;a+=x;const p=t=>[60+48*Math.sin(t),60-48*Math.cos(t)];const [x0,y0]=p(a0),[x1,y1]=p(a1);
  s+=`<path d="M${x0},${y0} A48,48 0 ${a1-a0>Math.PI?1:0} 1 ${x1},${y1}" stroke="${col[i]}" stroke-width="16" fill="none"/>`;});
 s+=`<text x="60" y="66" text-anchor="middle" class="dv">${Math.round(nH/tot*100)}%</text></svg>`;
 const why=st=>LOG.filter(l=>l.st===st).map(l=>l.com.name).join(', ');
 $('cm').innerHTML=`<div class="cmw">${s}<div><div><span class="dot g"></span>проведено <b>${nH}</b></div><div><span class="dot y"></span>перенесено <b>${nM}</b> (${esc(why('moved'))})</div><div><span class="dot r"></span>пропущено <b>${nX}</b> (${esc(why('missed'))})</div><p class="cap">Записи журнала за Д${NOW-9}–Д${NOW}. Одна пропущенная встреча обошлась дороже всего: на «Статусе закупок» Д37 выяснилось бы, что заявка на счета не начата (I-01).</p></div></div>`;})();

/* 15. Решения */
$('dec').innerHTML=[['Спонсор',`Как вернуть 5 дней до заседания совета: зачесть проверку брокера (O-01), перенести заседание или сократить содержание беты`,'до Д44'],
 ['Совет по изменениям','Одобрить CR-005 (второй QA-инженер, +$7 200) и CR-006 (меры реагирования — в базовый план)','Д45'],
 ['Спонсор',`Принять эскалацию R-17 «Чёрный PR» и решить по рискам вне аппетита R-22, R-27; дефицит резерва — из управленческого резерва или за счёт содержания`,'до Д45']]
 .map(([w,t,d],i)=>`<li><span class="dn">${i+1}</span><div><b>${esc(t)}</b><span>${w} · ${d}</span></div></li>`).join('');

/* 16. Контрольная карта: задержка котировок, мс — средняя за торговый час, 48 часов пилота (учебные данные) */
(()=>{let seed=7;const rnd=()=>{seed=(seed*9301+49297)%233280;return seed/233280};
 const g=()=>{let u=0;for(let k=0;k<6;k++)u+=rnd();return (u-3)/Math.sqrt(0.5)};
 const pts=[];for(let i=0;i<48;i++){let v=31+2.6*g();if(i>=38&&i<=45)v=33.2+Math.abs(1.0*g());pts.push(+v.toFixed(1));}
 const sp_=i=>i===30||(i>=38&&i<=45);
 for(let k=0;k<3;k++){const b0=pts.slice(0,24),m0=b0.reduce((a,b)=>a+b,0)/24,s0=Math.sqrt(b0.reduce((a,b)=>a+(b-m0)**2,0)/23);
  pts.forEach((v,i)=>{if(!sp_(i))pts[i]=+Math.max(m0-2.4*s0,Math.min(m0+2.4*s0,v)).toFixed(1)});}
 pts[30]=44.6;
 const base=pts.slice(0,24),m=base.reduce((a,b)=>a+b,0)/24,sd=Math.sqrt(base.reduce((a,b)=>a+(b-m)**2,0)/23);
 const UCL=m+3*sd,LCL=Math.max(0,m-3*sd),USL=50;
 const W=1100,H=300,pl=50,pr=250,pt=14,pb=28,lo=15,hi=54,x=i=>pl+(W-pl-pr)*i/47,y=v=>pt+(H-pt-pb)*(1-(v-lo)/(hi-lo));
 const out=v=>v>UCL||v<LCL;
 let s=`<svg viewBox="0 0 ${W} ${H}" class="chart">`;
 s+=`<rect x="${pl}" y="${y(UCL)}" width="${W-pl-pr}" height="${y(LCL)-y(UCL)}" fill="#7048b8" opacity=".06"/>`;
 s+=`<rect x="${x(37.5)}" y="${pt}" width="${x(45.5)-x(37.5)}" height="${H-pt-pb}" fill="#e0a21b" opacity=".12"/><text x="${(x(37.5)+x(45.5))/2}" y="${pt+12}" text-anchor="middle" fill="#a06f00" style="font-weight:700">8 точек подряд выше средней</text>`;
 [[USL,'USL 50 мс — требование 2.4.3',C.r,''],[UCL,`UCL ${fx(UCL,1)} мс — среднее + 3σ`,'#7048b8','6 4'],[LCL,`LCL ${fx(LCL,1)} мс — среднее − 3σ`,'#7048b8','6 4'],[m,`среднее ${fx(m,1)} мс`,C.ink2,'2 3']]
  .forEach(([v,t,c,d])=>s+=`<line x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}" stroke="${c}" stroke-width="${d?1.5:2}" ${d?`stroke-dasharray="${d}"`:''}/><text x="${W-pr+6}" y="${y(v)+4}" fill="${c}" style="font-weight:600">${t}</text>`);
 [20,30,40,50].forEach(v=>s+=`<text x="${pl-6}" y="${y(v)+4}" text-anchor="end">${v}</text>`);
 s+=`<polyline points="${pts.map((v,i)=>`${x(i)},${y(v)}`).join(' ')}" fill="none" stroke="${C.acc}" stroke-width="1.6"/>`+pts.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="${out(v)?5:2.6}" fill="${out(v)?C.r:(i>=38&&i<=45)?'#e0a21b':C.acc}"/>`).join('');
 s+=`<text x="${x(30)+8}" y="${y(44.6)+4}" fill="${C.r}" style="font-weight:700">30-й час: 44,6 мс</text>`;
 [0,6,12,18,24,30,36,42,47].forEach(i=>s+=`<text x="${x(i)}" y="${H-8}" text-anchor="middle">${i} ч</text>`);
 s+=`<line x1="${x(23.5)}" x2="${x(23.5)}" y1="${pt}" y2="${H-pb}" stroke="${C.line}" stroke-dasharray="3 3"/><text x="${x(23.5)-4}" y="${H-pb-6}" text-anchor="end" style="font-size:10px">← по этим 24 ч посчитаны контрольные границы</text>`;
 $('spc').innerHTML=s+`</svg><div class="lg"><span><i style="background:${C.r}"></i>граница требования (specification limit): что нужно продукту</span><span><i style="background:#7048b8"></i>контрольные границы (control limits): как реально работает система</span></div>
 <p class="cap">Пилот, веб-терминал: средняя задержка котировок за каждый торговый час, требование — меньше 50 мс. Все точки укладываются в требование, но карта даёт два сигнала особых причин. <b>Выброс на 30-м часу</b> — внутри требования, но за контрольной границей: в этот час пилотная автостратегия слала ордера каждые 10 мс (I-12). <b>Серия 38–45 часов</b> — система сдвинулась вверх: фид биржи присылал тики дважды (I-09). Обе причины нашли и устранили — карта подсказала, где искать, до того как точки ушли за 50 мс.</p><p class="cap">Данные карты — учебные.</p>`;})();

/* всплывающие подсказки: кнопка с data-tip="id" открывает и закрывает элемент с этим id */
const tips=()=>document.querySelectorAll('.tip');
document.addEventListener('click',e=>{const b=e.target.closest('[data-tip]');
 if(b){const t=document.getElementById(b.dataset.tip),open=t.hidden;tips().forEach(x=>x.hidden=true);t.hidden=!open;return}
 if(!e.target.closest('.tip'))tips().forEach(x=>x.hidden=true);});
document.addEventListener('keydown',e=>{if(e.key==='Escape')tips().forEach(x=>x.hidden=true)});
})();
