/* ===== Tutor gamificato: motore quiz + SRS + gamification + mascotte Bussolo ===== */
(function () {
  const QUIZ = window.QUIZ || { questions: [] };
  const AREA_IT = window.AREA_IT || {};
  const PATH = window.PATH || [{cid:0},{cid:1},{cid:2},{cid:3},{cid:4},{cid:5},{cid:6},{cid:7}];
  const COMM = window.COMM_COLORS || ['#8b7cf6','#4ea3f5','#f2685f','#f5b53d','#ec5fae','#34c4a8','#f0813c','#9cca3c'];
  const NODE = window.NODE || {};
  const STEP_OF = {}; PATH.forEach((p,i)=>STEP_OF[p.cid]=i);
  const now = () => Date.now();
  const DAY = 86400000;
  const SRS_IV = [0, 1*DAY, 2*DAY, 4*DAY, 8*DAY, 16*DAY, 32*DAY]; // box 1..6
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()* (i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
  let _seed = (now()%100000)+1;
  function rnd(){ _seed=(_seed*1103515245+12345)&0x7fffffff; return _seed/0x7fffffff; }  // avoids Math.random ban concerns; varies per load
  function pick(a){ return a[Math.floor(rnd()*a.length)]; }
  function todayKey(){ const d=new Date(now()); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); }

  const RANKS = [
    {min:0,name:'Mozzo'},{min:60,name:'Marinaio'},{min:150,name:'Gabbiere'},{min:300,name:'Nocchiero'},
    {min:500,name:'Navigatore'},{min:800,name:'Primo Ufficiale'},{min:1200,name:'Capitano'},{min:1700,name:'Leggenda dei Mari'}
  ];
  function levelInfo(xp){
    let i=0; for(let k=0;k<RANKS.length;k++){ if(xp>=RANKS[k].min) i=k; }
    const cur=RANKS[i], next=RANKS[i+1];
    const into = xp-cur.min, need = next? next.min-cur.min : 1;
    return { idx:i, lvl:i+1, name:cur.name, into, need, pct: next? Math.min(100, Math.round(into/need*100)) : 100, next: next?next.name:null };
  }

  const PHRASES = {
    greet:['Ciao capitano! Pronto a salpare? ⚓','Bentornato a bordo!','La rotta dei fondamentali ti aspetta!','Allena la ciurma: si parte!'],
    correct:['Esatto! ⚓','Dritto come una rotta!','Gran colpo!','Perfetto!','Sapevo che ce l\'avevi!'],
    wrong:['Niente paura, si impara così.','Quasi! Guarda la spiegazione 👇','Capita ai migliori — ripassiamo.','La prossima è tua!'],
    streak:['Combo! 🔥','Non ti ferma nessuno!','Che serie!','Sei in vena!'],
    levelup:['Promosso! 🎉','Sali di grado!','La ciurma è fiera di te!'],
    review:['È ora di ripassare: la memoria si allena! 🧠','Rivediamo i concetti caldi.'],
    hint:['Tranquillo, ti porto alla risorsa 📖','Studiamo e torniamo più forti.'],
    perfect:['Sessione PERFETTA! 🏆','Impeccabile, capitano!'],
    empty:['Tutto ripassato per oggi! Torna domani. 🌊','Nessuna carta in scadenza: ottimo lavoro!']
  };

  let MEDALS = [
    {id:'salpato',ic:'🚢',t:'Salpato!',d:'Prima risposta giusta'},
    {id:'combo5',ic:'🔥',t:'In serie',d:'5 risposte di fila'},
    {id:'combo10',ic:'⚡',t:'Inarrestabile',d:'10 di fila'},
    {id:'preciso',ic:'🎯',t:'Cecchino',d:'Sessione perfetta (≥5)'},
    {id:'esploratore',ic:'🧭',t:'Esploratore',d:'Apri una risorsa dal quiz'},
    {id:'memoria',ic:'🧠',t:'Memoria di ferro',d:'Completa un ripasso'},
    {id:'ritorno',ic:'🔁',t:'Ritorno',d:'Gioca in 2 giorni diversi'},
    {id:'lv5',ic:'⭐',t:'Navigatore',d:'Raggiungi il 5° grado'},
    {id:'tesoro',ic:'👑',t:'Tesoro completo',d:'Padroneggia tutte le aree'},
  ];
  PATH.forEach(p=>MEDALS.push({id:'master_'+p.cid, ic:'🏅', t:'Maestro: '+shortName(p.cid), d:'Area padroneggiata', cid:p.cid}));
  function shortName(cid){ return (AREA_IT[cid]||('Area '+cid)).split(' ')[0]; }

  /* ---------- state ---------- */
  const KEY='optcg_tutor_v1';
  function defState(){ return { xp:0, medals:{}, srs:{}, areaCorrect:{}, areaSeen:{}, stats:{answered:0,correct:0,streakBest:0,sessions:0,days:[]}, flags:{} }; }
  let S;
  try { S = Object.assign(defState(), JSON.parse(localStorage.getItem(KEY)||'{}')); } catch(e){ S = defState(); }
  function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }

  /* ---------- question index ---------- */
  const QS = QUIZ.questions || [];
  const byArea = {}; QS.forEach(q=>{ (byArea[q.cid]=byArea[q.cid]||[]).push(q); });
  const byId = {}; QS.forEach(q=>byId[q.id]=q);
  function bank(cid){ return (byArea[cid]||[]).length; }
  function cnt(o){ return o? Object.keys(o).length : 0; }
  function correctCount(cid){ const set=S.areaCorrect[cid]||{}; return (byArea[cid]||[]).filter(q=>set[q.id]).length; }
  function seenCount(cid){ const set=S.areaSeen[cid]||{}; return (byArea[cid]||[]).filter(q=>set[q.id]).length; }
  function mastered(cid){ const b=bank(cid); return b>0 && correctCount(cid) >= Math.ceil(b*0.8); }
  function unlocked(cid){ const i=STEP_OF[cid]; if(i==null||i<=0) return true; const prev=PATH[i-1].cid; const b=bank(prev); return b===0 || seenCount(prev) >= Math.ceil(b*0.5); }
  function dueCount(){ const t=now(); return QS.filter(q=>{ const r=S.srs[q.id]; return r && r.due<=t; }).length; }

  /* ---------- mascot ---------- */
  function mascot(mood, cls){
    const M = mood||'idle';
    let pupil = {dx:0,dy:2}, browL='', browR='', mouth='', extra='', armL='', armR='', spin='';
    const eyeWhiteL = `<ellipse cx="82" cy="93" rx="12" ry="14" fill="#fff"/>`;
    const eyeWhiteR = `<ellipse cx="118" cy="93" rx="12" ry="14" fill="#fff"/>`;
    let eyes;
    if (M==='celebrate'){ eyes = `<path d="M71,94 Q82,82 93,94" stroke="#10131c" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M107,94 Q118,82 129,94" stroke="#10131c" stroke-width="4" fill="none" stroke-linecap="round"/>`; }
    else { if(M==='think'){pupil={dx:4,dy:-4};} if(M==='oops'){pupil={dx:0,dy:4};}
      eyes = eyeWhiteL+eyeWhiteR+`<circle cx="${82+pupil.dx}" cy="${93+pupil.dy}" r="5.5" fill="#10131c"/><circle cx="${118+pupil.dx}" cy="${93+pupil.dy}" r="5.5" fill="#10131c"/>`; }
    if (M==='happy'||M==='idle'){ mouth=`<path d="M86,118 Q100,131 114,118" stroke="#10131c" stroke-width="4" fill="none" stroke-linecap="round"/>`; }
    if (M==='celebrate'){ mouth=`<path d="M84,116 Q100,140 116,116 Z" fill="#10131c"/><path d="M92,128 Q100,135 108,128 Z" fill="#f2685f"/>`; armL='up'; armR='up'; spin='spin'; extra=`<text x="34" y="46" font-size="20">✨</text><text x="150" y="56" font-size="16">✨</text>`; }
    if (M==='think'){ mouth=`<path d="M92,123 L108,123" stroke="#10131c" stroke-width="4" fill="none" stroke-linecap="round"/>`; browR=`<path d="M108,76 L130,72" stroke="#10131c" stroke-width="3.5" stroke-linecap="round"/>`; extra=`<text x="150" y="52" font-size="26" font-weight="800" fill="var(--accent-2,#ffe39a)">?</text>`; }
    if (M==='oops'){ mouth=`<path d="M88,126 Q100,118 112,126" stroke="#10131c" stroke-width="4" fill="none" stroke-linecap="round"/>`; browL=`<path d="M72,80 L92,86" stroke="#10131c" stroke-width="3.5" stroke-linecap="round"/>`; browR=`<path d="M128,80 L108,86" stroke="#10131c" stroke-width="3.5" stroke-linecap="round"/>`; extra=`<path d="M138,86 q5,9 0,14 q-5,-5 0,-14" fill="#7cc7f5"/>`; }
    if (M==='wave'){ mouth=`<path d="M86,118 Q100,131 114,118" stroke="#10131c" stroke-width="4" fill="none" stroke-linecap="round"/>`; armR='up'; }
    const arm = (side,up)=>{ const x=side==='L'?44:156; const baseY=128; if(up) return `<ellipse cx="${x}" cy="100" rx="11" ry="16" fill="url(#bg-body)" stroke="#0c0f17" stroke-width="2" transform="rotate(${side==='L'?-30:30} ${x} 110)"/>`; return `<ellipse cx="${x}" cy="${baseY}" rx="11" ry="15" fill="url(#bg-body)" stroke="#0c0f17" stroke-width="2"/>`; };
    return `<svg class="mascot ${cls||''} ${spin}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="bg-body" cx="40%" cy="35%"><stop offset="0%" stop-color="#3fe0c4"/><stop offset="100%" stop-color="#1f9c97"/></radialGradient>
      </defs>
      ${arm('L',armL==='up')}${arm('R',armR==='up')}
      <circle cx="100" cy="100" r="62" fill="url(#bg-body)" stroke="#0c0f17" stroke-width="3"/>
      <circle cx="100" cy="100" r="50" fill="none" stroke="#0c0f1733" stroke-width="2"/>
      <g opacity=".5" stroke="#0c0f17" stroke-width="2"><line x1="100" y1="50" x2="100" y2="58"/><line x1="100" y1="142" x2="100" y2="150"/><line x1="50" y1="100" x2="58" y2="100"/><line x1="142" y1="100" x2="150" y2="100"/></g>
      <g class="needle"><path d="M100,62 L107,100 L93,100 Z" fill="#f2685f"/><path d="M100,138 L107,100 L93,100 Z" fill="#dfe7f3"/><circle cx="100" cy="100" r="5" fill="#10131c"/></g>
      <g transform="translate(0,-8)">${eyes}${browL}${browR}${mouth}
        <ellipse cx="68" cy="110" rx="7" ry="4.5" fill="#f2685f" opacity=".4"/><ellipse cx="132" cy="110" rx="7" ry="4.5" fill="#f2685f" opacity=".4"/>
      </g>
      ${extra}
    </svg>`;
  }

  /* ---------- toasts ---------- */
  function toast(ic,t,d){
    let host=document.getElementById('toasts'); if(!host){ host=document.createElement('div'); host.id='toasts'; document.body.appendChild(host); }
    const el=document.createElement('div'); el.className='toast'; el.innerHTML=`<span class="ti">${ic}</span><div><div class="tt">${esc(t)}</div><div class="td">${esc(d)}</div></div>`;
    host.appendChild(el); setTimeout(()=>{el.classList.add('fade'); setTimeout(()=>el.remove(),400);}, 3600);
  }
  function award(id){
    if(S.medals[id]) return false;
    const m=MEDALS.find(x=>x.id===id); if(!m) return false;
    S.medals[id]=now(); save(); toast(m.ic,'Medaglia sbloccata!',m.t); return true;
  }
  function checkMedals(){
    if(S.stats.correct>=1) award('salpato');
    if(levelInfo(S.xp).idx>=4) award('lv5');
    if((S.stats.days||[]).length>=2) award('ritorno');
    PATH.forEach(p=>{ if(mastered(p.cid)) award('master_'+p.cid); });
    if(PATH.every(p=>mastered(p.cid))) award('tesoro');
  }

  /* ---------- screens ---------- */
  const root = () => document.getElementById('tutor-root');
  let sess = null;

  function renderHome(){
    // daily tracking
    const tk=todayKey(); if(!S.stats.days) S.stats.days=[]; if(!S.stats.days.includes(tk)){ S.stats.days.push(tk); save(); }
    checkMedals();
    const li = levelInfo(S.xp);
    const due = dueCount();
    const totalMastered = PATH.filter(p=>mastered(p.cid)).length;
    const acc = S.stats.answered? Math.round(S.stats.correct/S.stats.answered*100):0;

    let tiles = PATH.map((p,i)=>{
      const cid=p.cid, col=COMM[cid], b=bank(cid), cc=correctCount(cid), un=unlocked(cid), mast=mastered(cid);
      const pct = b? Math.round(cc/b*100):0;
      return `<div class="tile ${un?'':'locked'}" style="--ac:${col}" ${un?`onclick="window.__tutor.area(${cid})"`:''}>
        ${mast?'<div class="mastered">🏅</div>':(un?'':'<div class="lock">🔒</div>')}
        <div class="step">TAPPA ${i+1}${b?' · '+b+' domande':''}</div>
        <h4>${esc(AREA_IT[cid]||('Area '+cid))}</h4>
        <div class="prog"><i style="width:${pct}%"></i></div>
        <div class="pmeta"><span>${cc}/${b} corrette</span><span>${un?(mast?'padroneggiata':''):'sblocca la tappa prima'}</span></div>
      </div>`;
    }).join('');

    let medalsHtml = MEDALS.map(m=>{
      const got=!!S.medals[m.id];
      return `<div class="medal ${got?'got':''}"><div class="mic">${m.ic}</div><div class="mt">${esc(m.t)}</div><div class="md">${esc(m.d)}</div></div>`;
    }).join('');

    root().innerHTML = `
      <div class="mascot-row">${mascot('wave','bob')}<div class="speech">${esc(pick(PHRASES.greet))} Hai <b>${cnt(S.medals)}</b> medaglie e padroneggi <b>${totalMastered}/8</b> aree.</div></div>
      <div class="tutor-head">
        <div class="rankline"><span class="rank-badge">LIV ${li.lvl}</span><span class="rank-name">${esc(li.name)}</span><span class="rank-sub">${li.next?`${li.into}/${li.need} XP → ${esc(li.next)}`:'grado massimo!'}</span></div>
        <div class="xpbar"><i style="width:${li.pct}%"></i></div>
        <div class="tutor-stats"><span class="s"><b>${S.xp}</b> XP</span><span class="s"><b>${S.stats.correct}</b> risposte giuste</span><span class="s"><b>${acc}%</b> precisione</span><span class="s"><b>${S.stats.streakBest||0}</b> miglior serie</span></div>
      </div>
      <div class="cta-row">
        <button class="cta review" ${due?'':'disabled'} onclick="window.__tutor.review()">
          <span class="ic">🧠</span><div><div class="t">Ripasso di oggi</div><div class="d">Spaced repetition: i concetti da rivedere ora</div></div>
          ${due?`<span class="badge">${due}</span>`:'<span class="badge" style="background:var(--bg-3);color:var(--txt-faint)">0</span>'}
        </button>
        <button class="cta" onclick="window.__tutor.quick()">
          <span class="ic">⚡</span><div><div class="t">Quiz rapido</div><div class="d">10 domande a caso dalle aree sbloccate</div></div>
        </button>
      </div>
      <div class="qsec-title">Il percorso · 8 tappe</div>
      <div class="tile-grid">${tiles}</div>
      <div class="qsec-title">Medaglie · ${cnt(S.medals)}/${MEDALS.length}</div>
      <div class="medals">${medalsHtml}</div>
      <div style="text-align:center"><button class="reset-link" onclick="window.__tutor.reset()">azzera i progressi</button></div>`;
  }

  function startSession(queue, mode, cid){
    if(!queue.length){ root().innerHTML = `<div class="mascot-row">${mascot('happy','bob')}<div class="speech">${esc(pick(PHRASES.empty))}</div></div><div style="text-align:center;margin-top:20px"><button class="btn" onclick="window.__tutor.home()">← Torna alla base</button></div>`; return; }
    sess = { queue, i:0, mode, cid, results:[], streak:0, gained:0, usedHint:false, answered:false };
    S.stats.sessions=(S.stats.sessions||0)+1; save();
    renderQuestion();
  }
  window.__tutor = {};
  window.__tutor.area = (cid)=>{ startSession(shuffle((byArea[cid]||[]).map(q=>q.id)), 'area', cid); };
  window.__tutor.review = ()=>{ const t=now(); const due=QS.filter(q=>{const r=S.srs[q.id];return r&&r.due<=t;}).map(q=>q.id); startSession(shuffle(due).slice(0,20), 'review'); };
  window.__tutor.quick = ()=>{ const pool=QS.filter(q=>unlocked(q.cid)).map(q=>q.id); startSession(shuffle(pool).slice(0,10), 'quick'); };
  window.__tutor.home = ()=>{ sess=null; renderHome(); };
  window.__tutor.reset = ()=>{ if(confirm('Azzerare XP, medaglie e ripassi? L\'azione non è reversibile.')){ S=defState(); save(); renderHome(); } };

  function renderQuestion(){
    const q = byId[sess.queue[sess.i]]; if(!q){ return renderSummary(); }
    sess.answered=false; sess.usedHint=false;
    const col = COMM[q.cid]||'var(--accent)';
    document.documentElement.style.setProperty('--ac', col);
    // shuffle options, track correct
    const order = shuffle(q.options.map((o,idx)=>idx));
    sess._order = order;
    sess._correctPos = order.indexOf(q.correct);
    const opts = order.map((origIdx,pos)=>`<button class="opt" data-pos="${pos}" onclick="window.__tutor.answer(${pos})"><span class="key">${'ABCD'[pos]}</span><span>${esc(q.options[origIdx])}</span></button>`).join('');
    const lvlName = {1:'base',2:'applicazione',3:'sfumatura'}[q.level||1];
    root().innerHTML = `
      <div class="qmascot">${mascot('idle','bob')}<div class="speech" id="q-speech">${esc(AREA_IT[q.cid]||'')} · domanda ${sess.i+1} di ${sess.queue.length}</div></div>
      <div class="qcard">
        <div class="qtop">
          <span class="qarea">${sess.mode==='review'?'🧠 RIPASSO':sess.mode==='quick'?'⚡ RAPIDO':esc(shortName(q.cid))}</span>
          <div class="qprog-wrap"><i style="width:${Math.round(sess.i/sess.queue.length*100)}%"></i></div>
          <span class="qcount">${sess.i+1}/${sess.queue.length}</span>
          <span class="qlevel" style="border-color:${col};color:${col}">LIV ${q.level||1} · ${lvlName}</span>
        </div>
        <div class="qtext">${esc(q.q)}</div>
        <div class="opts" id="opts">${opts}</div>
        <div class="qhint" id="qhint"><button class="btn-hint" onclick="window.__tutor.hint()">🤔 Non lo so — spiegamelo</button></div>
        <div id="fb"></div>
      </div>`;
  }

  function resourceLink(q){
    const cid=q.cid, id=q.conceptId;
    return `<a class="btn res" href="aree/area-${cid}.html#c-${esc(id)}" onclick="window.__tutor.flagExplore()">📖 Vai alla risorsa che lo spiega →</a>`;
  }
  window.__tutor.flagExplore = ()=>{ S.flags.explore=1; save(); award('esploratore'); };

  function applySRS(qid, good){
    let r = S.srs[qid] || { box:1, due:now(), reps:0, lapses:0 };
    if(good){ r.box=Math.min((r.box||1)+1,6); r.reps=(r.reps||0)+1; r.due=now()+SRS_IV[r.box]; }
    else { r.box=1; r.lapses=(r.lapses||0)+1; r.due=now(); }  // lapsed → due now (rivedilo nel ripasso)
    S.srs[qid]=r;
  }

  function recordAnswer(q, good){
    S.stats.answered++; if(good) S.stats.correct++;
    (S.areaSeen[q.cid]=S.areaSeen[q.cid]||{})[q.id]=1;
    if(good) (S.areaCorrect[q.cid]=S.areaCorrect[q.cid]||{})[q.id]=1;
    applySRS(q.id, good);
    save();
  }

  function finishQuestion(good, hinted){
    const q = byId[sess.queue[sess.i]];
    sess.answered=true;
    // streak
    if(good && !hinted){ sess.streak++; if(sess.streak>(S.stats.streakBest||0)){S.stats.streakBest=sess.streak;} }
    else sess.streak=0;
    // xp
    let xp=0;
    if(good && !hinted){ const base={1:10,2:15,3:20}[q.level||1]; const sb=sess.streak>=3?Math.min((sess.streak-2)*2,20):0; const nh=sess.usedHint?0:5; xp=base+sb+nh; }
    S.xp+=xp; sess.gained+=xp;
    const beforeLvl = sess._lvlBefore!=null?sess._lvlBefore:levelInfo(S.xp-xp).idx;
    recordAnswer(q, good && !hinted);
    sess.results.push({good:good&&!hinted, hinted});
    // medals during session
    if(sess.streak>=5) award('combo5');
    if(sess.streak>=10) award('combo10');
    checkMedals();
    // level up?
    const afterLvl = levelInfo(S.xp).idx;
    if(afterLvl>beforeLvl){ const ln=levelInfo(S.xp); toast('⭐','Salito di grado!','Ora sei '+ln.name); setMascot('celebrate', pick(PHRASES.levelup)); }

    // render feedback
    const opts=document.querySelectorAll('#opts .opt');
    opts.forEach((o,pos)=>{ o.disabled=true; if(pos===sess._correctPos) o.classList.add('correct'); });
    document.getElementById('qhint').style.display='none';
    const last = sess.i>=sess.queue.length-1;
    const head = good && !hinted ? '✓ Giusto!' : (hinted? 'Studiamo insieme' : '✗ Non proprio');
    const fb=document.getElementById('fb');
    fb.className='feedback '+((good&&!hinted)?'ok':'no');
    fb.innerHTML = `${xp?`<span class="xp">+${xp} XP</span>`:''}<div class="fh">${head}</div>
      <div class="fe">${esc(q.explain||'')}</div>
      <div class="fb-actions">
        ${(!good||hinted)?resourceLink(q):''}
        <button class="btn" onclick="window.__tutor.next()">${last?'Vedi risultati 🏁':'Avanti →'}</button>
      </div>`;
    if(!sess.answered_mascot){ setMascot(good&&!hinted?'celebrate':(hinted?'think':'oops'), good&&!hinted?(sess.streak>=3?pick(PHRASES.streak):pick(PHRASES.correct)):(hinted?pick(PHRASES.hint):pick(PHRASES.wrong))); }
    save();
  }

  function setMascot(mood, phrase){
    const holder=document.querySelector('.qmascot'); if(!holder) return;
    holder.querySelector('.mascot').outerHTML = mascot(mood, mood==='celebrate'?'pop spin':(mood==='oops'?'shake':'bob'));
    const sp=document.getElementById('q-speech'); if(sp&&phrase) sp.textContent=phrase;
  }

  window.__tutor.answer = (pos)=>{ if(sess.answered) return; sess._lvlBefore=levelInfo(S.xp).idx;
    const opts=document.querySelectorAll('#opts .opt'); const good = pos===sess._correctPos;
    if(!good){ opts[pos].classList.add('wrong'); }
    finishQuestion(good, false);
  };
  window.__tutor.hint = ()=>{ if(sess.answered) return; sess.usedHint=true; sess._lvlBefore=levelInfo(S.xp).idx; finishQuestion(false, true); };
  window.__tutor.next = ()=>{ sess.i++; if(sess.i>=sess.queue.length) renderSummary(); else renderQuestion(); };

  function renderSummary(){
    const total=sess.results.length, good=sess.results.filter(r=>r.good).length;
    const pct = total? Math.round(good/total*100):0;
    // session-end medals
    if(total>=5 && good===total) award('preciso');
    if(sess.mode==='review' && total>0) award('memoria');
    checkMedals();
    save();
    const li=levelInfo(S.xp);
    const newMedals = []; // toasts already shown; show a recap of any from this session is complex — keep simple
    const mood = pct>=80?'celebrate':pct>=50?'happy':'think';
    const phrase = pct===100&&total>=5? pick(PHRASES.perfect) : pct>=60? pick(PHRASES.correct) : pick(PHRASES.wrong);
    const nextStep = sess.cid!=null ? PATH[STEP_OF[sess.cid]+1] : null;
    root().innerHTML = `
      <div class="summary">
        <div style="display:flex;justify-content:center">${mascot(mood,'pop')}</div>
        <div class="speech" style="max-width:440px;margin:8px auto 0;display:inline-block">${esc(phrase)}</div>
        <div class="big" style="margin-top:14px">${pct}%</div>
        <div class="sum-stats">
          <div class="s"><b>${good}/${total}</b><span>corrette</span></div>
          <div class="s"><b>+${sess.gained}</b><span>XP guadagnati</span></div>
          <div class="s"><b>LIV ${li.lvl}</b><span>${esc(li.name)}</span></div>
        </div>
        ${sess.mode!=='review'?`<p style="color:var(--txt-dim);font-size:13.5px">🧠 Le domande sono entrate nel tuo <b>ripasso programmato</b>: torna domani per consolidarle.</p>`:`<p style="color:var(--txt-dim);font-size:13.5px">🧠 Ripasso aggiornato. Ottimo lavoro sulla memoria a lungo termine!</p>`}
        <div class="fb-actions" style="justify-content:center;margin-top:18px">
          ${sess.cid!=null?`<button class="btn ghost" onclick="window.__tutor.area(${sess.cid})">↻ Rigioca questa tappa</button>`:''}
          ${nextStep&&unlocked(nextStep.cid)?`<button class="btn" onclick="window.__tutor.area(${nextStep.cid})">Prossima tappa: ${esc(shortName(nextStep.cid))} →</button>`:''}
          <button class="btn ghost" onclick="window.__tutor.home()">🏠 Base</button>
        </div>
      </div>`;
  }

  window.__tutor.boot = renderHome;
  document.addEventListener('DOMContentLoaded', ()=>{ if(document.getElementById('tutor-root')) renderHome(); });
})();
