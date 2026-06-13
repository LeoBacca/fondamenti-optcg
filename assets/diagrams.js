/* ===== Custom interactive diagram renderers ===== */
(function () {
  function esc(s) { return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function arr(x) { return Array.isArray(x) ? x : (x ? [x] : []); }

  const R = {
    formula(s) {
      const vars = arr(s.variables).map(v => `<div class="fx-var"><b>${esc(v.sym)}</b> — ${esc(v.meaning)}</div>`).join('');
      return `<div class="fx">${esc(s.expression)}</div>` +
        (vars ? `<div class="fx-vars">${vars}</div>` : '') +
        (s.example ? `<div class="fx-ex"><b>Esempio:</b> ${esc(s.example)}</div>` : '');
    },
    flow(s) {
      const steps = arr(s.steps);
      let out = '<div class="flow">';
      steps.forEach((st, i) => {
        out += `<div class="step"><div class="n">${i+1}</div><div class="lab">${esc(st.label)}</div>${st.detail?`<div class="det">${esc(st.detail)}</div>`:''}</div>`;
        if (i < steps.length-1) out += '<div class="arrow">→</div>';
      });
      return out + '</div>';
    },
    cycle(s) {
      const steps = arr(s.stages);
      let out = '<div class="flow cycle-ring">';
      steps.forEach((st, i) => {
        out += `<div class="step"><div class="n">${i+1}</div><div class="lab">${esc(st.label)}</div>${st.detail?`<div class="det">${esc(st.detail)}</div>`:''}</div>`;
        out += `<div class="arrow">${i < steps.length-1 ? '→' : '↺'}</div>`;
      });
      return out + '</div><div class="cycle-note">↺ il ciclo si ripete</div>';
    },
    decision(s) {
      const br = arr(s.branches).map(b =>
        `<div class="br"><div class="cond">${esc(b.condition)}</div><div class="act">${esc(b.action)}</div>${b.detail?`<div class="det">${esc(b.detail)}</div>`:''}</div>`).join('');
      return `<div class="dec"><div class="q">${esc(s.question)}</div><div class="branches">${br}</div></div>`;
    },
    seesaw(s) {
      const L = s.left||{}, Rr = s.right||{};
      const li = arr(L.items).map(i=>`<li>${esc(i)}</li>`).join('');
      const ri = arr(Rr.items).map(i=>`<li>${esc(i)}</li>`).join('');
      return `<div class="two"><div class="side l"><h5>⟵ ${esc(L.label)}</h5><ul>${li}</ul></div>`+
        `<div class="side r"><h5>${esc(Rr.label)} ⟶</h5><ul>${ri}</ul></div></div>`+
        (s.fulcrum?`<div class="fulcrum">⚖︎ ${esc(s.fulcrum)}</div>`:'');
    },
    compare(s) {
      const A=s.a||{}, B=s.b||{};
      const ap=arr(A.points).map(p=>`<li>${esc(p)}</li>`).join('');
      const bp=arr(B.points).map(p=>`<li>${esc(p)}</li>`).join('');
      return `<div class="two"><div class="side l"><h5>${esc(A.label)}</h5><ul>${ap}</ul></div>`+
        `<div class="side r"><h5>${esc(B.label)}</h5><ul>${bp}</ul></div></div>`;
    },
    trio(s) {
      const it = arr(s.items).slice(0,3);
      while (it.length < 3) it.push({label:'',detail:''});
      const V = [[200,46],[58,250],[342,250]];
      let boxes = '', arrows = '';
      it.forEach((n,i)=>{
        const [x,y]=V[i];
        boxes += `<g><rect x="${x-78}" y="${y-26}" width="156" height="52" rx="9" fill="var(--bg-3)" stroke="var(--ac,#ffcf5c)" stroke-width="1.5"/>`+
          `<text x="${x}" y="${y-3}" text-anchor="middle" fill="var(--txt,#e8ecf4)" font-size="14" font-weight="700">${esc(n.label)}</text>`+
          (n.detail?`<text x="${x}" y="${y+15}" text-anchor="middle" fill="var(--txt-dim,#a7b1c4)" font-size="10.5">${esc(String(n.detail).slice(0,30))}</text>`:'')+`</g>`;
      });
      arr(s.exchanges).forEach(ex=>{
        const a=V[ex.from]||V[0], b=V[ex.to]||V[1];
        const mx=(a[0]+b[0])/2, my=(a[1]+b[1])/2;
        arrows += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="var(--line-2,#36425a)" stroke-width="1.6" marker-end="url(#tri-ah)"/>`+
          `<rect x="${mx-52}" y="${my-11}" width="104" height="22" rx="6" fill="var(--bg-2,#141925)"/>`+
          `<text x="${mx}" y="${my+4}" text-anchor="middle" fill="var(--accent-2,#ffe39a)" font-size="10.5" font-weight="600">${esc(String(ex.label).slice(0,22))}</text>`;
      });
      return `<svg viewBox="0 0 400 300"><defs><marker id="tri-ah" markerWidth="9" markerHeight="9" refX="7" refY="3" orient="auto"><path d="M0,0 L7,3 L0,6 z" fill="var(--line-2,#36425a)"/></marker></defs>${arrows}${boxes}</svg>`;
    },
    scale(s) {
      const m = arr(s.markers).map(x=>({v:+x.value, label:x.label, note:x.note})).filter(x=>!isNaN(x.v));
      if(!m.length) return '<div class="dg-caption">—</div>';
      const vals = m.map(x=>x.v); let lo=Math.min(...vals), hi=Math.max(...vals);
      if(lo===hi){lo-=1;hi+=1;}
      const W=620,H=120,padX=40, y=70;
      const X=v=> padX + (v-lo)/(hi-lo)*(W-padX*2);
      let ticks='', line=`<line x1="${padX}" y1="${y}" x2="${W-padX}" y2="${y}" stroke="var(--line-2,#36425a)" stroke-width="2"/>`;
      m.forEach((x,i)=>{
        const cx=X(x.v); const up = i%2===0;
        ticks += `<line x1="${cx}" y1="${y-5}" x2="${cx}" y2="${y+5}" stroke="var(--ac,#ffcf5c)" stroke-width="2"/>`+
          `<circle cx="${cx}" cy="${y}" r="4" fill="var(--ac,#ffcf5c)"/>`+
          `<text x="${cx}" y="${up?y-26:y+38}" text-anchor="middle" fill="var(--txt,#e8ecf4)" font-size="12" font-weight="700">${esc(x.label)}</text>`+
          `<text x="${cx}" y="${up?y-12:y+24}" text-anchor="middle" fill="var(--accent-2,#ffe39a)" font-size="11">${esc(x.v)}</text>`+
          (x.note?`<text x="${cx}" y="${up?y-40:y+52}" text-anchor="middle" fill="var(--txt-faint,#6b7689)" font-size="9.5">${esc(String(x.note).slice(0,24))}</text>`:'');
      });
      return `<div class="scale-wrap"><svg viewBox="0 0 ${W} ${H}">${line}${ticks}</svg></div>`+
        (s.axis?`<div class="dg-caption">Asse: ${esc(s.axis)}${s.unit?' ('+esc(s.unit)+')':''}</div>`:'');
    },
    tree(s) {
      function node(n, depth){
        const kids = arr(n.children);
        const det = n.detail?`<span style="color:var(--txt-dim);font-size:12.5px"> — ${esc(n.detail)}</span>`:'';
        let h = `<li><span style="font-weight:${depth<2?700:600};color:${depth===0?'var(--accent-2)':'var(--txt)'}">${esc(n.label)}</span>${det}`;
        if(kids.length) h += `<ul>${kids.map(k=>node(k,depth+1)).join('')}</ul>`;
        return h+'</li>';
      }
      const root = s.root || {label:'—'};
      root.children = arr(s.children).length ? s.children : arr(root.children);
      return `<ul class="tree-root" style="list-style:none;margin:0;padding-left:4px">${node(root,0)}</ul>`;
    },
    matrix(s) {
      const cols = arr(s.cols), rows = arr(s.rows), cells = arr(s.cells);
      let head = '<tr><th></th>'+cols.map(c=>`<th>${esc(c)}</th>`).join('')+'</tr>';
      let body = rows.map((r,i)=>`<tr><th>${esc(r)}</th>`+(arr(cells[i])).map(c=>`<td>${esc(c)}</td>`).join('')+'</tr>').join('');
      return `<table class="mx">${head}${body}</table>`;
    }
  };

  // tree needs a tiny bit of CSS for nested ul
  const css = document.createElement('style');
  css.textContent = '.tree-root ul{list-style:none;margin:4px 0 4px 6px;padding-left:16px;border-left:1px solid var(--line)}.tree-root li{margin:4px 0;padding-left:10px;position:relative}.tree-root li::before{content:"";position:absolute;left:-1px;top:12px;width:10px;height:1px;background:var(--line)}.tree-root>li::before{display:none}';
  document.head.appendChild(css);

  window.renderDiagram = function (spec, accentColor) {
    if (!spec || !spec.type || spec.type === 'none' || !R[spec.type]) return null;
    const wrap = document.createElement('div');
    wrap.className = 'diagram';
    if (accentColor) wrap.style.setProperty('--ac', accentColor);
    let inner = '';
    try { inner = R[spec.type](spec.spec || {}); } catch (e) { inner = '<div class="dg-caption">[schema non disponibile]</div>'; }
    if (inner == null) return null;
    wrap.innerHTML =
      `<div class="dg-title"><span class="tag">${esc(spec.type)}</span> ${esc(spec.title||'')}</div>` +
      inner +
      (spec.caption ? `<div class="dg-caption">${esc(spec.caption)}</div>` : '');
    return wrap;
  };
})();
