/* ===== App logic: markdown, detail panel, hub, area pages ===== */
(function () {
  const G = window.GRAPH || { nodes: [], links: [], communities: [] };
  const C = window.CONTENT || { concepts: {}, areas: {}, cross: {} };
  const COMM = window.COMM_COLORS;
  const AREA_LABELS = {};
  (G.communities || []).forEach(c => AREA_LABELS[c.id] = c.label);
  const AREA_IT = {
    0: 'Pratica & Mental Game', 1: 'Piano di Gioco Strategico', 2: 'Risorse & Matematica del Combattimento',
    3: 'Macro & Assegnazione dei Ruoli', 4: 'Matematica del Lethal', 5: 'Costruzione & Tuning del Mazzo',
    6: 'Archetipi & Inevitabilità', 7: 'VOD Review & Miglioramento'
  };
  window.AREA_IT = AREA_IT;

  // ===== LEARNING PATH (filo conduttore): pedagogical order of the 8 areas =====
  const PATH = [
    { cid: 2, why: 'Tutto in One Piece è uno scambio di tre risorse — carte, tempo, Life. Qui impari la valuta del gioco.' },
    { cid: 3, why: 'Sapere chi sei nel matchup — aggressore o difensore — orienta ogni scelta. È il «who’s the beatdown».' },
    { cid: 1, why: 'Con valuta e ruolo chiari, costruisci il piano: qual è la win condition e come arrivarci lavorando a ritroso.' },
    { cid: 6, why: 'Come gioca davvero il tuo mazzo (archetipo) e come ti comporti quando sei avanti o dietro.' },
    { cid: 4, why: 'Il momento di chiudere: la matematica esatta per sapere se e come uccidere.' },
    { cid: 5, why: 'Molto si decide prima della partita: come costruisci e tari il mazzo.' },
    { cid: 0, why: 'Nessun fondamentale conta se non sai allenarti e gestire la testa.' },
    { cid: 7, why: 'Il ciclo che chiude il cerchio: rivedi le partite, individua i leak, migliora.' },
  ];
  const STEP_OF = {}; PATH.forEach((p, i) => STEP_OF[p.cid] = i);
  window.PATH = PATH;

  // node index
  const NODE = {};
  G.nodes.forEach(n => NODE[n.id] = n);
  window.NODE = NODE;

  const REL = {
    references: 'riferisce', conceptually_related_to: 'collegato a', cites: 'cita',
    implements: 'implementa', semantically_similar_to: 'simile a', rationale_for: 'motiva',
    shares_data_with: 'condivide dati', calls: 'chiama'
  };

  /* ---------- markdown-lite ---------- */
  function inline(t) {
    t = t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
    t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    t = t.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
    t = t.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    return t;
  }
  function mdToHtml(md) {
    if (!md) return '';
    const lines = String(md).replace(/\r/g,'').split('\n');
    let html = '', i = 0;
    while (i < lines.length) {
      let ln = lines[i];
      if (!ln.trim()) { i++; continue; }
      if (/^#{1,4}\s/.test(ln)) { const lvl = ln.match(/^#+/)[0].length; html += `<h${lvl+2}>${inline(ln.replace(/^#+\s/,''))}</h${lvl+2}>`; i++; continue; }
      if (/^>\s?/.test(ln)) { let b=[]; while(i<lines.length && /^>\s?/.test(lines[i])){b.push(inline(lines[i].replace(/^>\s?/,'')));i++;} html+=`<blockquote>${b.join('<br>')}</blockquote>`; continue; }
      if (/^\s*[-*]\s+/.test(ln)) { let items=[]; while(i<lines.length && /^\s*[-*]\s+/.test(lines[i])){items.push(`<li>${inline(lines[i].replace(/^\s*[-*]\s+/,''))}</li>`);i++;} html+=`<ul>${items.join('')}</ul>`; continue; }
      if (/^\s*\d+\.\s+/.test(ln)) { let items=[]; while(i<lines.length && /^\s*\d+\.\s+/.test(lines[i])){items.push(`<li>${inline(lines[i].replace(/^\s*\d+\.\s+/,''))}</li>`);i++;} html+=`<ol>${items.join('')}</ol>`; continue; }
      let para=[]; while(i<lines.length && lines[i].trim() && !/^(#{1,4}\s|>\s?|\s*[-*]\s+|\s*\d+\.\s+)/.test(lines[i])){para.push(inline(lines[i]));i++;}
      html+=`<p>${para.join(' ')}</p>`;
    }
    return html;
  }
  window.mdToHtml = mdToHtml;

  /* ---------- neighbor chips ---------- */
  function neighborChips(id, linkMode) {
    const n = NODE[id]; if (!n || !n.neighbors) return '';
    const seen = {}; const list = [];
    n.neighbors.forEach(nb => { if (!seen[nb.id]) { seen[nb.id] = 1; list.push(nb); } });
    list.sort((a,b)=>(a.confidence!=='EXTRACTED')-(b.confidence!=='EXTRACTED') || (NODE[b.id]?.degree||0)-(NODE[a.id]?.degree||0));
    return list.map(nb => {
      const col = COMM[(NODE[nb.id]||{}).community] || '#7f8aa3';
      const rel = REL[nb.relation] || 'collegato';
      const tag = `<span class="dot" style="background:${col}"></span>${esc(nb.label)} <span class="rel">${rel}</span>`;
      if (linkMode === 'area') return `<a class="chip" href="area-${(NODE[nb.id]||{}).community}.html#c-${esc(nb.id)}">${tag}</a>`;
      return `<span class="chip" data-go="${esc(nb.id)}">${tag}</span>`;
    }).join('');
  }
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function trunc(s,n){ s=String(s||''); return s.length>n ? s.slice(0,n-1)+'…' : s; }

  /* ---------- cross-context navigation ---------- */
  window.goConcept = function (id) {
    const n = NODE[id]; if (!n) return;
    if (window.__gv) window.__gv.focus(id);                 // hub: focus graph + open panel
    else location.href = `area-${n.community}.html#c-${id}`; // area page: jump/navigate
  };

  /* ---------- connection mini-map (a visual for EVERY concept) ---------- */
  function renderConnMap(id) {
    const n = NODE[id]; if (!n || !n.neighbors || !n.neighbors.length) return null;
    const seen = {}; const list = [];
    n.neighbors.forEach(nb => { if (!seen[nb.id] && NODE[nb.id]) { seen[nb.id] = 1; list.push(nb); } });
    list.sort((a,b)=>(a.confidence!=='EXTRACTED')-(b.confidence!=='EXTRACTED') || (NODE[b.id]?.degree||0)-(NODE[a.id]?.degree||0));
    const top = list.slice(0, 6);
    const W=440, H=250, cx=220, cy=125, rx=150, ry=86;
    const ownCol = COMM[n.community] || '#7f8aa3';
    function pill(x,y,label,col,cid,clickId,isCenter){
      const w = Math.min(150, Math.max(64, label.length*7.2+16)), h=isCenter?34:28;
      const fs = isCenter?13:11.5;
      return `<g class="cm-node" style="cursor:${clickId?'pointer':'default'}" ${clickId?`onclick="window.goConcept('${esc(clickId)}')"`:''}>`+
        `<rect x="${(x-w/2).toFixed(1)}" y="${(y-h/2).toFixed(1)}" width="${w}" height="${h}" rx="${h/2}" fill="${isCenter?'var(--bg)':'var(--bg-3)'}" stroke="${col}" stroke-width="${isCenter?2.2:1.5}"/>`+
        `<text x="${x.toFixed(1)}" y="${(y+fs*0.35).toFixed(1)}" text-anchor="middle" fill="${isCenter?'var(--accent-2,#ffe39a)':'var(--txt,#e8ecf4)'}" font-size="${fs}" font-weight="${isCenter?700:600}">${esc(trunc(label, isCenter?22:18))}</text></g>`;
    }
    let lines='', nodes='';
    const N = top.length;
    top.forEach((nb,i)=>{
      const ang = -Math.PI/2 + (i*2*Math.PI/N) + (N>1?0:0);
      const x = cx + rx*Math.cos(ang), y = cy + ry*Math.sin(ang);
      const col = COMM[(NODE[nb.id]||{}).community] || '#7f8aa3';
      const mx = cx+(x-cx)*0.56, my = cy+(y-cy)*0.56;
      const rel = REL[nb.relation] || '';
      lines += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${col}" stroke-opacity=".45" stroke-width="1.6"${nb.confidence==='AMBIGUOUS'?' stroke-dasharray="3 4"':''}/>`;
      if(rel) lines += `<text x="${mx.toFixed(1)}" y="${my.toFixed(1)}" text-anchor="middle" fill="var(--txt-faint,#6b7689)" font-size="9" >${esc(rel)}</text>`;
      nodes += pill(x,y,nb.label,col,(NODE[nb.id]||{}).community,nb.id,false);
    });
    const wrap = document.createElement('div');
    wrap.className = 'diagram';
    wrap.style.setProperty('--ac', ownCol);
    wrap.innerHTML = `<div class="dg-title"><span class="tag">mappa</span> Connessioni di «${esc(trunc(n.label,28))}»</div>`+
      `<svg viewBox="0 0 ${W} ${H}">${lines}${pill(cx,cy,n.label,ownCol,n.community,null,true)}${nodes}</svg>`+
      `<div class="dg-caption">I nodi attorno sono i concetti collegati — clicca per saltarci. Colore = area.</div>`;
    return wrap;
  }
  window.renderConnMap = renderConnMap;

  /* ---------- detail content (hub panel) ---------- */
  function detailHTML(id) {
    const n = NODE[id]; if (!n) return '<div class="loading">Nodo non trovato.</div>';
    const con = (C.concepts || {})[id];
    const col = COMM[n.community] || '#7f8aa3';
    const summary = con?.summary || '';
    let h = '';
    h += `<div class="detail-head" style="border-bottom-color:${col}33">`;
    h += `<button class="detail-close" onclick="window.closeDetail()">×</button>`;
    h += `<div class="kicker" style="color:${col}">${esc(AREA_IT[n.community]||AREA_LABELS[n.community]||'')}</div>`;
    h += `<h2>${esc(n.label)}</h2>`;
    if (summary) h += `<p class="summary">${esc(summary)}</p>`;
    h += `</div><div class="detail-body">`;
    if (con?.body_md) h += `<div class="body">${mdToHtml(con.body_md)}</div>`;
    else if (n.rationale) h += `<div class="rationale-box">${esc(n.rationale)}</div>`;
    // diagram
    if (con?.diagram) { const d = window.renderDiagram(con.diagram, col); if (d) { h += '<h3>Schema</h3><div id="__dgslot"></div>'; } }
    if (con?.key_points?.length) h += `<h3>Punti chiave</h3><ul class="kp">${con.key_points.map(k=>`<li>${esc(k)}</li>`).join('')}</ul>`;
    if (con?.attribution) h += `<h3>Chi ne parla</h3><p class="attrib">${esc(con.attribution)}</p>`;
    if (n.source_url) h += `<h3>Fonte</h3><p><a href="${esc(n.source_url)}" target="_blank" rel="noopener">${esc(n.source_url)}</a></p>`;
    if ((n.neighbors||[]).length) h += `<h3>Mappa delle connessioni</h3><div id="__cmslot"></div>`;
    const chips = neighborChips(id, 'hub');
    if (chips) h += `<h3>Tutti i collegamenti (${(NODE[id].neighbors||[]).length})</h3><div class="chips">${chips}</div>`;
    h += `<h3 style="margin-top:26px"><a href="area-${n.community}.html#c-${esc(id)}" style="font-size:13px">Apri nella pagina « ${esc(AREA_IT[n.community]||'')} » →</a></h3>`;
    h += `</div>`;
    return h;
  }

  /* ---------- hub ---------- */
  function initHub() {
    const svg = document.getElementById('graph-svg');
    if (!svg) return;
    const gv = new window.GraphView(svg, G, { onSelect: (id) => { if (id) openDetail(id); else closeDetail(); } });
    window.__gv = gv;

    // legend
    const legend = document.getElementById('legend');
    (G.communities||[]).forEach(c => {
      const lg = document.createElement('span'); lg.className = 'lg'; lg.dataset.c = c.id;
      lg.innerHTML = `<span class="dot" style="background:${COMM[c.id]}"></span>${esc(AREA_IT[c.id]||c.label)} <span style="color:var(--txt-faint);font-weight:400">${c.size}</span>`;
      lg.addEventListener('click', () => { const on = lg.classList.toggle('off'); gv.setCommunity(c.id, !on); });
      legend.appendChild(lg);
    });

    const search = document.getElementById('graph-search');
    if (search) search.addEventListener('input', () => gv.search(search.value));
    const rb = document.getElementById('btn-reset'); if (rb) rb.addEventListener('click', () => { gv.reset(); if(search) search.value=''; });

    // panel chip navigation
    document.getElementById('detail').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-go]'); if (chip) { const id = chip.getAttribute('data-go'); gv.focus(id); }
    });
    // deep link ?node=
    const q = new URLSearchParams(location.search).get('node');
    if (q && NODE[q]) setTimeout(()=>gv.focus(q), 300);

    renderHubExtras();
  }

  function renderHubExtras() {
    // stats
    const conceptCount = G.nodes.filter(n => n.file_type === 'concept' || n.file_type === 'rationale').length;
    setText('stat-nodes', G.nodes.length);
    setText('stat-edges', G.links.length);
    setText('stat-areas', (G.communities||[]).length);
    setText('stat-concepts', conceptCount);

    // intro
    const intro = document.getElementById('site-intro');
    if (intro && C.cross?.site_intro_md) intro.innerHTML = mdToHtml(C.cross.site_intro_md);

    const commById = {}; (G.communities||[]).forEach(c => commById[c.id] = c);

    // roadmap (the filo conduttore)
    const rm = document.getElementById('roadmap');
    if (rm) {
      rm.innerHTML = '<div class="roadmap">' + PATH.map((p,i) => {
        const col = COMM[p.cid];
        return `<a class="rm-step" href="aree/area-${p.cid}.html" style="--ac:${col}">
            <div class="rm-n">${i+1}</div>
            <div class="rm-body"><div class="rm-title">${esc(AREA_IT[p.cid])}</div><div class="rm-why">${esc(p.why)}</div></div>
            <div class="rm-go">→</div>
          </a>`;
      }).join('<div class="rm-arrow">↓</div>') + '</div>';
    }

    // area cards in PATH order
    const grid = document.getElementById('area-cards');
    if (grid) {
      grid.innerHTML = PATH.map((p,i) => {
        const c = commById[p.cid] || { id: p.cid, size: 0, top_nodes: [] };
        const col = COMM[p.cid];
        const ov = (C.areas||{})[p.cid]?.overview || {};
        const tagline = ov.tagline || p.why;
        const tags = (c.top_nodes||[]).slice(0,4).map(t=>`<span>${esc(t)}</span>`).join('');
        return `<a class="area-card" href="aree/area-${p.cid}.html" style="--ac:${col}">
          <div class="bar"></div>
          <div class="num">TAPPA ${i+1}</div>
          <h3>${esc(AREA_IT[p.cid]||c.label)}</h3>
          <p>${esc(tagline)}</p>
          <div class="meta"><span>${c.size} concetti</span></div>
          <div class="toptags">${tags}</div>
        </a>`;
      }).join('');
    }

    // hierarchy
    const hier = document.getElementById('hierarchy');
    if (hier && C.cross?.hierarchy) {
      const dg = window.renderDiagram({ type:'tree', title:'Gerarchia dei fondamentali', caption:'Dai concetti fondanti (in alto) ai derivati. Fonte: MAPPA_CONCETTI.', spec: C.cross.hierarchy }, 'var(--accent)');
      if (dg) hier.appendChild(dg);
    }

    // convergences / divergences
    const cd = document.getElementById('cross-sections');
    if (cd && C.cross && (C.cross.convergences || C.cross.divergences)) {
      const conv = (C.cross.convergences||[]).map(x=>`<div class="cd-item"><div class="t">${esc(x.point)}</div><div class="who">${esc(x.who)}</div><div class="d">${esc(x.detail)}</div></div>`).join('');
      const div = (C.cross.divergences||[]).map(x=>{
        const pos = (x.positions||[]).map(p=>`<div class="pos"><b>${esc(p.who)}:</b> ${esc(p.stance)}</div>`).join('');
        return `<div class="cd-item"><div class="t">${esc(x.topic)}</div>${pos}<div class="d">${esc(x.detail)}</div></div>`;
      }).join('');
      cd.innerHTML = `<div class="cd-grid">
        <div class="cd-col conv"><h3>✓ Dove i creator concordano</h3>${conv||'<p class="attrib">—</p>'}</div>
        <div class="cd-col div"><h3>⚔ Dove divergono</h3>${div||'<p class="attrib">—</p>'}</div>
      </div>`;
    }
  }
  function setText(id,v){ const e=document.getElementById(id); if(e) e.textContent=v; }

  function openDetail(id) {
    const d = document.getElementById('detail'); const sc = document.getElementById('scrim');
    d.innerHTML = detailHTML(id);
    const slot = document.getElementById('__dgslot');
    const con = (C.concepts||{})[id];
    if (slot && con?.diagram) { const dg = window.renderDiagram(con.diagram, COMM[NODE[id].community]); if (dg) slot.replaceWith(dg); }
    const cmslot = document.getElementById('__cmslot');
    if (cmslot) { const cm = renderConnMap(id); if (cm) cmslot.replaceWith(cm); else cmslot.remove(); }
    d.scrollTop = 0;
    d.classList.add('open'); sc.classList.add('open');
  }
  function closeDetail() { const d=document.getElementById('detail'); const sc=document.getElementById('scrim'); if(d)d.classList.remove('open'); if(sc)sc.classList.remove('open'); if(window.__gv)window.__gv.clearSelect(); }
  window.openDetail = openDetail; window.closeDetail = closeDetail;

  /* ---------- area page ---------- */
  function renderArea(cid) {
    const area = (C.areas||{})[cid] || {};
    const col = COMM[cid];
    document.documentElement.style.setProperty('--ac', col);
    const wrap = document.getElementById('area-root');
    if (!wrap) return;
    const ov = area.overview || {};
    let concepts = (area.conceptIds||[]).map(id => Object.assign({}, NODE[id], (C.concepts||{})[id])).filter(x=>x.id);
    const order = (area.order && area.order.length) ? area.order : null;
    if (order) {
      const pos = {}; order.forEach((id,i)=>pos[id]=i);
      concepts.sort((a,b)=>((pos[a.id]==null?999:pos[a.id])-(pos[b.id]==null?999:pos[b.id])) || (b.degree||0)-(a.degree||0));
    } else {
      concepts.sort((a,b)=>(b.degree||0)-(a.degree||0));
    }

    const idx = (STEP_OF[cid]==null?0:STEP_OF[cid]);
    const prev = idx>0 ? PATH[idx-1] : null;
    const next = idx<PATH.length-1 ? PATH[idx+1] : null;
    const navHtml = `<div class="path-nav">
      ${prev?`<a class="pn" href="area-${prev.cid}.html"><span>← Tappa ${idx}</span><b>${esc(AREA_IT[prev.cid])}</b></a>`:'<span></span>'}
      ${next?`<a class="pn next" href="area-${next.cid}.html"><span>Tappa ${idx+2} →</span><b>${esc(AREA_IT[next.cid])}</b></a>`:'<span></span>'}
    </div>`;
    const threadHtml = area.thread_md?`<div class="thread"><h4>🧵 Il filo di quest'area</h4><div class="body">${mdToHtml(area.thread_md)}</div></div>`:'';

    let toc = concepts.map((c,i)=>`<a href="#c-${esc(c.id)}"><span class="toc-n">${i+1}</span>${esc(c.label)}</a>`).join('');
    let cards = concepts.map(c => {
      const con = (C.concepts||{})[c.id] || {};
      let body = con.body_md ? mdToHtml(con.body_md) : (c.rationale ? `<p>${esc(c.rationale)}</p>` : '<p class="attrib">Concetto del grafo — vedi collegamenti.</p>');
      let kp = con.key_points?.length ? `<h3 style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:var(--txt-faint);margin:16px 0 8px">Punti chiave</h3><ul class="kp">${con.key_points.map(k=>`<li>${esc(k)}</li>`).join('')}</ul>` : '';
      let attr = con.attribution ? `<p class="attrib" style="margin-top:12px">${esc(con.attribution)}</p>` : '';
      let chips = neighborChips(c.id, 'area');
      return `<div class="concept" id="c-${esc(c.id)}">
        <h2>${esc(c.label)} <span class="deg">${c.degree||0} collegamenti</span></h2>
        ${con.summary?`<p class="summary">${esc(con.summary)}</p>`:''}
        <div class="cols"><div class="body" data-dg="${esc(c.id)}">${body}</div></div>
        ${kp}${attr}
        ${chips?`<div class="links-row"><h3 style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:var(--txt-faint);margin:0 0 8px">Collegato a</h3><div class="chips">${chips}</div></div>`:''}
      </div>`;
    }).join('');

    wrap.innerHTML = `
      <div class="wrap">
        <div class="area-hero">
          <div class="crumb"><a href="../index.html">← Hub</a> · Tappa ${idx+1} di 8 del percorso</div>
          <h1><span class="pill"></span>${esc(AREA_IT[cid]||area.label||'')}</h1>
          ${ov.tagline?`<p class="lede">${esc(ov.tagline)}</p>`:''}
          ${ov.intro_md?`<div class="body" style="margin-top:14px;color:var(--txt-dim)">${mdToHtml(ov.intro_md)}</div>`:''}
          ${ov.key_takeaways?.length?`<div class="takeaways">${ov.key_takeaways.map(t=>`<div class="takeaway">${esc(t)}</div>`).join('')}</div>`:''}
          ${threadHtml}
        </div>
        <div class="area-layout">
          <nav class="area-toc"><h4>${concepts.length} concetti · in ordine</h4>${toc}</nav>
          <main>${cards}${navHtml}</main>
        </div>
      </div>`;

    // inject a visual into EVERY concept: custom schema if present, else connection map
    concepts.forEach(c => {
      const host = wrap.querySelector(`[data-dg="${cssEsc(c.id)}"]`); if(!host) return;
      const con = (C.concepts||{})[c.id];
      let dg = (con && con.diagram) ? window.renderDiagram(con.diagram, col) : null;
      if (!dg) dg = renderConnMap(c.id);
      if (dg) host.appendChild(dg);
    });

    // scrollspy
    const tocLinks = wrap.querySelectorAll('.area-toc a');
    const obs = new IntersectionObserver(es=>{es.forEach(en=>{ if(en.isIntersecting){ tocLinks.forEach(a=>a.classList.toggle('active', a.getAttribute('href')==='#'+en.target.id)); }});},{rootMargin:'-60px 0px -70% 0px'});
    wrap.querySelectorAll('.concept').forEach(c=>obs.observe(c));

    // top nav highlight
    document.querySelectorAll('.topnav a').forEach(a=>{ if(a.dataset.area==String(cid)) a.classList.add('active'); });
    // anchor on load
    if(location.hash){ const t=document.getElementById(location.hash.slice(1)); if(t) setTimeout(()=>t.scrollIntoView({behavior:'smooth',block:'start'}),100); }
  }
  function cssEsc(s){ return String(s).replace(/[^a-zA-Z0-9_-]/g, m=>'\\'+m); }
  window.renderArea = renderArea;

  document.addEventListener('keydown', e=>{ if(e.key==='Escape') closeDetail(); });
  window.initHub = initHub;
})();
