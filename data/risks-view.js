/* © 2026 Иван Селиховкин · https://iselihovkin.com/ · km-license
   Материалы — CC BY-NC 4.0: можно использовать и адаптировать с указанием автора, кроме коммерческого обучения. */
/* Реестр рисков в упрощённом формате: вероятность и влияние — словами
   (низкая · средняя · высокая), уровень риска — по их сочетанию, без умножения.
   План А — меры заранее (mitigation), триггер, план Б — что делаем по триггеру (contingency).
   Источник один — data/risks.js (OT_RISKS): здесь его оценки переводятся в трёхуровневые шкалы. */
(()=>{
const S=OT_RISKS, NOW=S.NOW;
const PM=[0,10,35,65];                       // % для EMV: середина диапазона вероятности
const PL=['','< 20 %','20–50 %','> 50 %'];
const IV=[1,2,3];
const PN=['','Низкая','Средняя','Высокая'];
/* Перевод старых шкал: вероятность 1–5 → 1–3, влияние 1–2–4–8–16 → 1–3 */
const P3=p=>p==null?null:p<=2?1:p===3?2:3;
const I3=i=>i==null?null:i<=2?1:i===4?2:3;
/* Уровень риска — по сочетанию вероятности и влияния: LV[P][I] → 1 низкий, 2 средний, 3 высокий */
const LV=[[0,0,0,0],[0,1,1,2],[0,1,2,3],[0,2,3,3]];
const RES={cont:S.RES.cont,used:S.RES.used,mgmt:S.RES.mgmt,mgmtUsed:S.RES.mgmtUsed};
const OBJ=S.OBJ;
const ST=S.ST;
const SRC={start:'Стартовый список',team:'Мозговой штурм команды и уроки пилота'};
const TAC=S.TAC;
const WH={pm:['управление проектом',''],cr6:['новая работа → CR-006','cr'],cr:['новая работа → запрос на изменение','cr']};
const SNAP=S.SNAP;
const RBS=S.RBS;
const HIST=S.HIST;

const hmap=v=>Array.isArray(v)?[P3(v[0]),I3(v[1])]:v;
const R=S.R.map(o=>{const r={...o};
  r.p=P3(o.p);r.i=I3(o.i);
  if(o.rp!=null){r.rp=P3(o.rp);r.ri=I3(o.ri);}
  r.h=(o.h||[]).map(hmap);
  r.src=(Array.isArray(o.h&&o.h[2])&&o.h[0]==null&&o.h[1]==null&&!['R-10','O-01'].includes(o.id))?'team':'start';
  if(o.A){r.A={...o.A};}
  delete r.B;
  return r;});

/* ═══ Утилиты ═══ */
const QUANT=2;
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const money=n=>{const s=n<0?'−':'';return s+'$'+Math.round(Math.abs(n)).toLocaleString('ru-RU').replace(/\s/g,' ')};
const dfmt=x=>(Math.round(x*10)/10).toString().replace('.',',');
const lv=(p,i)=>LV[p][i];
const sc=r=>LV[r.p][r.i];
const rsc=r=>LV[r.rp||r.p][r.ri||r.i];
const zone=s=>s>=3?'r':s>=2?'o':'l';
const ZN={l:'Низкий',o:'Средний',r:'Высокий'};
const ZC={l:'zl',o:'zo',r:'zr'};
const tint=v=>v<=1?'tlo':v<=2?'tmid':'thi';
const tintI=tint;
const active=r=>r.st==='act'||r.st==='esc';
const isWatch=r=>r.st==='act'&&sc(r)<=1;
const isQuant=r=>r.st==='act'&&sc(r)>=QUANT;
const late=a=>typeof a[2]==='number'&&a[2]<NOW&&a[3]!=='done';
const astat=a=>late(a)?'late':a[3];
const mitDone=r=>(r.mit||[]).length&&r.mit.every(a=>a[3]==='done');
const overdue=r=>(r.mit||[]).filter(late);
const pr=p=>PM[p]/100;
const dayCell=x=>typeof x==='number'?`<span class="num">Д${x}</span>`:esc(x);
const whereTag=w=>{if(!w)return'';if(w.startsWith('isr:'))return`<span class="where">в ИСР ${esc(w.slice(4))}</span>`;const x=WH[w]||[w,''];return`<span class="where ${x[1]}">${x[0]}</span>`};
const tacTag=t=>t?`<span class="tac ${TAC[t]||'mit'}">${esc(t)}</span>`:'';
const emv=r=>({c:pr(r.p)*(r.cost||0),d:pr(r.p)*(r.days||0)});
const remv=r=>({c:pr(r.rp||r.p)*(r.rcost!=null?r.rcost:r.cost||0),d:pr(r.rp||r.p)*(r.rdays!=null?r.rdays:r.days||0)});
const reserve=r=>r.A?pr(r.rp||r.p)*r.A.cost:0;
const accepted=r=>r.A?{c:pr(r.rp||r.p)*(r.A.lc||0),d:pr(r.rp||r.p)*(r.A.ld||0)}:{c:0,d:0};
const key=v=>Array.isArray(v)?LV[v[0]][v[1]]*10+v[0]+v[1]:null;
const trendOf=r=>{const a=r.h[1],b=r.h[2];if(!Array.isArray(b))return null;if(!Array.isArray(a))return'new';const x=key(a),y=key(b);return y>x?'up':y<x?'down':'flat'};
const escWait=S.escWait;
const RANK={};
R.filter(r=>r.st==='act').sort((a,b)=>sc(b)-sc(a)||b.i-a.i||b.p-a.p||emv(b).c-emv(a).c||a.id.localeCompare(b.id)).forEach((r,k)=>RANK[r.id]=k+1);

/* Матрица по срезам: три пересмотра из истории реестра и цель после мер плана А.
   M[p][i-1] — число угроз в клетке (возможности не считаем). */
const TH=R.filter(r=>r.t==='T');
const mx=get=>{const M={1:[0,0,0],2:[0,0,0],3:[0,0,0]};TH.forEach(r=>{const v=get(r);if(Array.isArray(v))M[v[0]][v[1]-1]++;});return M};
const closedAt=k=>TH.filter(r=>r.h[k]==='c'||r.h[k]==='r'||r.h[k]==='x').length;
const DYN=SNAP.map((s,k)=>({n:s.n,M:mx(r=>r.h[k]),closed:closedAt(k)}));
DYN[DYN.length-1].n='Статус · Д'+NOW;
DYN.push({n:'Цель после плана А',M:mx(r=>r.st==='act'?[r.rp||r.p,r.ri||r.i]:r.st==='esc'?[r.p,r.i]:null),closed:closedAt(2),target:true});

window.OT_RV={NOW,PM,PL,PN,IV,LV,lv,DYN,QUANT,RES,OBJ,TAC,ST,WH,SNAP,RBS,R,HIST,SRC,$,esc,money,dfmt,sc,rsc,zone,ZN,ZC,tint,tintI,active,isWatch,isQuant,late,astat,mitDone,overdue,pr,dayCell,whereTag,tacTag,emv,remv,reserve,accepted,trendOf,RANK,escWait,ISSUES:S.ISSUES,AUDITS:S.AUDITS};
})();
