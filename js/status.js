/* © 2026 Иван Селиховкин · https://iselihovkin.com/ · km-license
   Код — лицензия MIT: можно использовать и изменять при сохранении этой строки. */
/* Светофоры портала: правила считаются по тем же данным, что показывают страницы артефактов.
   Каждый светофор = худшее из сработавших условий. Уровни: red · amber · green. */
(()=>{
const P=OT_PROJECT, NOW=P.status, DL=P.deadline;
const RANK_L={green:0,amber:1,red:2};
const worst=items=>items.filter(i=>i.lvl!=='info').reduce((w,i)=>RANK_L[i.lvl]>RANK_L[w]?i.lvl:w,'green');
const pct=x=>Math.round(x*100);
const money=n=>'$'+Math.round(n).toLocaleString('ru-RU').replace(/\s/g,' ');

const RULES={
  schedule:['Красный: прогноз по Ганту (критический путь) позже срока устава Д94 — заседания совета директоров.','Жёлтый: прогноз укладывается в срок, но запас меньше 3 раб. дней.','Зелёный: запас 3 раб. дня и больше.','Отдельно проверяем: Baseline укладывается в срок устава.'],
  risks:['Красный: риск вне аппетита без принятой эскалации и с незавершёнными мерами; эскалация ждёт подтверждения дольше 5 раб. дней; свободного резерва меньше, чем нужно на планы Б.','Жёлтый: риск высокого уровня без готового плана Б или с окном срабатывания в ближайшие 10 раб. дней; открытая проблема без владельца или старше 10 раб. дней.','Зелёный: ничего из перечисленного.'],
  comms:['Красный: пропущена обязательная коммуникация со спонсором, советом директоров или регулятором.','Жёлтый: пропущена или перенесена любая другая коммуникация, либо перенесена обязательная.','Смотрим журнал исполнения за последние 10 раб. дней.'],
  stakeholders:['Красный: стейкхолдер из квадранта «Manage closely», с которым работаем слабее.','Жёлтый: расхождение «сейчас → нужно» в квадрантах «Keep satisfied» и «Keep informed», или на стейкхолдера из «Monitor» тратим больше, чем нужно.','Осознанные исключения с пометкой «принято» светофор не зажигают.'],
  benefits:['Красный: ключевая выгода под угрозой (B4 требует решения совета к Д94), прогноз окончания позже Д94 или наступил терминирующий риск устава. Это триггеры внеочередного пересмотра бизнес-кейса (п. 8).','Жёлтый: одна из выгод отстаёт от плана или ключевое допущение бизнес-кейса под вопросом.']
};

function schedule(M){
  const it=[], gap=DL-M.end;
  it.push({lvl:gap<0?'red':gap<3?'amber':'green',t:`Прогноз по Ганту (критический путь): Д${M.end}${gap<0?`, на ${-gap} раб. дн. позже срока Д${DL}`:`, запас ${gap} раб. дн.`}.`,href:'index.html'});
  it.push(M.baseEnd>DL?{lvl:'red',t:`Baseline заканчивается на Д${M.baseEnd}, позже срока устава Д${DL}. Нужно решение спонсора: менять устав или содержание.`,href:'charter.html'}
                       :{lvl:'green',t:`Baseline (Д${M.baseEnd}) укладывается в срок устава.`,href:'charter.html'});
  return it;
}
function risks(){
  const V=OT_RV, it=[];
  V.R.filter(r=>r.t==='T'&&V.active(r)&&r.zero&&!(r.escSt&&r.escSt.s==='acc')&&!V.mitDone(r)).forEach(r=>
    it.push({lvl:'red',t:`${r.id} вне аппетита к риску, ${r.escSt?'эскалация ещё не принята':'не эскалирован, меры не завершены'}: ${r.title}.`,href:'risks.html#reestr',id:r.id}));
  V.R.filter(r=>V.escWait(r)>5).forEach(r=>it.push({lvl:'red',t:`${r.id}: эскалация ждёт подтверждения ${V.escWait(r)} раб. дн.`,href:'risks.html#reestr',id:r.id}));
  const left=V.RES.cont-V.RES.used, need=V.R.filter(r=>r.t==='T'&&V.isQuant(r)).reduce((s,r)=>s+V.reserve(r),0);
  it.push(left<need?{lvl:'red',t:`Свободный резерв ${money(left)} меньше, чем нужно на планы Б (${money(need)}).`,href:'risks.html#reestr'}
    :{lvl:'green',t:`Свободного резерва ${money(left)} хватает на планы Б (${money(need)}). Прогноз перерасхода по CPI — в сводке PMO.`,href:'pmo.html'});
  const redIds=new Set(it.filter(i=>i.id).map(i=>i.id)), why={};
  const add=(r,x)=>{if(!redIds.has(r.id))(why[r.id]=why[r.id]||{r,x:[]}).x.push(x)};
  V.R.filter(r=>r.t==='T'&&r.st==='act'&&V.sc(r)>=3).forEach(r=>{
    if(!(r.A&&r.A.ready))add(r,r.A?'план Б не готов':'плана Б нет');
    const n=(String(r.prox||'').match(/Д(\d+)/g)||[]).map(x=>+x.slice(1));
    if(n.length){const a=/^до/.test(r.prox)?NOW:n[0], b=n[n.length-1]; if(a<=NOW+10&&b>=NOW)add(r,`окно срабатывания ${r.prox}`);}
  });
  Object.values(why).forEach(({r,x})=>it.push({lvl:'amber',t:`${r.id} (высокий уровень) ${r.title}: ${x.join('; ')}.`,href:'risks.html#reestr',id:r.id}));
  V.ISSUES.filter(i=>i.open&&(!i.own||NOW-i.d>10)).forEach(i=>
    it.push({lvl:'amber',t:`${i.id}: ${!i.own?'нет владельца':`открыта ${NOW-i.d} раб. дн.`}.`,href:'risks.html#journal'}));
  return it;
}
function comms(){
  const C=OT_COMMS, it=[];
  C.LOG.filter(l=>l.d>=NOW-10&&l.st!=='held').forEach(l=>{
    const must=C.isMust(l.com);
    const lvl=l.st==='missed'&&must?'red':'amber';
    it.push({lvl,t:`${l.com.name}, Д${l.d}: ${l.st==='missed'?'пропущено':`перенесено на Д${l.to}`}${must?' (обязательная)':''}. ${l.note||''}`,href:'comms.html#log'});
  });
  const held=C.LOG.filter(l=>l.d>=NOW-10&&l.st==='held'&&C.isMust(l.com)).length;
  if(!it.some(i=>i.lvl==='red'))it.push({lvl:'green',t:`Обязательные коммуникации проведены: ${held} за 10 дней.`,href:'comms.html#log'});
  return it;
}
function stakeholders(){
  const H=OT_SH, it=[], N={manage:'Manage closely',satisfy:'Keep satisfied',inform:'Keep informed',monitor:'Monitor'};
  H.S.forEach(s=>{const g=H.sgap(s);if(g==='none')return;
    const tx=`${s.id} ${s.short}: сейчас «${N[H.asis(s)]}», нужно «${N[H.strat(s)]}».`;
    it.push(g==='ok'?{lvl:'info',t:tx+' Исключение принято.',href:'stakeholders.html',id:s.id}:{lvl:g,t:tx,href:'stakeholders.html',id:s.id});});
  if(!it.some(i=>i.lvl==='red'||i.lvl==='amber'))it.push({lvl:'green',t:'Стратегии работы совпадают с матрицей.',href:'stakeholders.html'});
  return it;
}
function benefits(M){
  const B=OT_BEN, R=OT_RISKS, it=[];
  B.BEN.forEach(b=>{const f=B.benFc(b);
    if(f==='risk')it.push({lvl:'red',t:`${b.id} «${b.name}» под угрозой: прогноз Д${M.end} позже заседания совета Д${DL}. По п. 8 бизнес-кейса нужен внеочередной пересмотр.`,href:'business-case.html#benefits'});
    if(f==='watch')it.push({lvl:'amber',t:`${b.id} «${b.name}» отстаёт от плана.`,href:'business-case.html#benefits'});});
  B.ASSUME.filter(a=>a.st==='doubt').forEach(a=>it.push({lvl:'amber',t:`Допущение ${a.id} под вопросом: ${a.t}`,href:'business-case.html#benefits'}));
  R.R.filter(r=>['R-01','R-02','R-03','R-04'].includes(r.id)&&r.st==='real').forEach(r=>it.push({lvl:'red',t:`Наступил терминирующий риск устава ${r.id}: ${r.title}.`,href:'risks.html#reestr'}));
  if(!it.length)it.push({lvl:'green',t:'Выгоды и допущения бизнес-кейса в силе.',href:'business-case.html'});
  return it;
}

let CACHE=null;
function compute(){
  if(CACHE)return CACHE;
  const M=OT_PLAN.model();
  const L={schedule:schedule(M),risks:risks(),comms:comms(),stakeholders:stakeholders(),benefits:benefits(M)};
  const out={M};
  for(const k in L)out[k]={lvl:worst(L[k]),items:L[k].sort((a,b)=>(RANK_L[b.lvl]??-1)-(RANK_L[a.lvl]??-1)),rules:RULES[k]};
  out.overall=worst(Object.keys(L).map(k=>({lvl:out[k].lvl})));
  return CACHE=out;
}
const LVL_NAME={red:'Красный',amber:'Жёлтый',green:'Зелёный'};
window.OT_STATUS={compute,LVL_NAME,RULES};
})();
