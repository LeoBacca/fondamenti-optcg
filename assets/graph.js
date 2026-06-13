/* ===== Interactive SVG graph — no dependencies ===== */
window.COMM_COLORS = ['#8b7cf6','#4ea3f5','#f2685f','#f5b53d','#ec5fae','#34c4a8','#f0813c','#9cca3c'];
window.commColor = function (c) { return window.COMM_COLORS[c] || '#7f8aa3'; };

(function () {
  const SVGNS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs) { const e = document.createElementNS(SVGNS, tag); if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]); return e; }

  class GraphView {
    constructor(svg, data, opts) {
      this.svg = svg;
      this.opts = opts || {};
      this.onSelect = this.opts.onSelect || function(){};
      this.nodes = data.nodes.map(n => Object.assign({}, n));
      this.id2node = {}; this.nodes.forEach(n => this.id2node[n.id] = n);
      // keep only links with both ends present (and use community-local pos if requested)
      this.links = data.links.filter(l => this.id2node[l.source] && this.id2node[l.target]);
      this.usingLocal = !!this.opts.localPos;
      this.adj = {}; this.nodes.forEach(n => this.adj[n.id] = new Set());
      this.links.forEach(l => { this.adj[l.source].add(l.target); this.adj[l.target].add(l.source); });
      this.active = new Set(this.nodes.map(n => n.community)); // visible communities
      this.t = { x: 0, y: 0, k: 1 };
      this.selected = null;
      this._build();
      this._fit();
      this._bindZoomPan();
    }

    _px(n) { return this.usingLocal && n.cx != null ? n.cx : n.x; }
    _py(n) { return this.usingLocal && n.cy != null ? n.cy : n.y; }
    _r(n) { return Math.max(4, Math.min(22, 4 + Math.sqrt(n.degree || 1) * 1.7)); }

    _build() {
      const svg = this.svg; svg.innerHTML = '';
      this.root = el('g'); svg.appendChild(this.root);
      this.edgeG = el('g'); this.root.appendChild(this.edgeG);
      this.nodeG = el('g'); this.root.appendChild(this.nodeG);

      this.edgeEls = this.links.map(l => {
        const ln = el('line', {
          x1: this._px(this.id2node[l.source]), y1: this._py(this.id2node[l.source]),
          x2: this._px(this.id2node[l.target]), y2: this._py(this.id2node[l.target]),
          class: 'graph-edge' + (l.confidence === 'AMBIGUOUS' ? ' amb' : '')
        });
        this.edgeG.appendChild(ln); return ln;
      });

      this.nodeEls = {};
      this.nodes.forEach(n => {
        const g = el('g', { class: 'graph-node' + ((n.degree || 0) >= 10 ? ' hub' : '') });
        g.dataset.id = n.id;
        const c = el('circle', { cx: this._px(n), cy: this._py(n), r: this._r(n), fill: window.commColor(n.community) });
        const label = (n.label || '').length > 30 ? n.label.slice(0, 29) + '…' : n.label;
        const tx = el('text', { x: this._px(n), y: this._py(n) - this._r(n) - 5, 'text-anchor': 'middle' });
        tx.textContent = label;
        if ((n.degree || 0) < 10) tx.style.display = 'none';
        g.appendChild(c); g.appendChild(tx);
        g.addEventListener('mouseenter', () => this._hover(n.id, true));
        g.addEventListener('mouseleave', () => this._hover(n.id, false));
        g.addEventListener('click', (e) => { e.stopPropagation(); this.select(n.id); });
        this.nodeG.appendChild(g);
        this.nodeEls[n.id] = { g, c, tx };
      });
    }

    _applyT() { this.root.setAttribute('transform', `translate(${this.t.x},${this.t.y}) scale(${this.t.k})`); this._labelVis(); }
    _labelVis() {
      const showAll = this.t.k > 1.7;
      this.nodes.forEach(n => {
        const e = this.nodeEls[n.id]; if (!e) return;
        if (this.selected) return; // selection controls labels
        e.tx.style.display = ((n.degree || 0) >= 10 || showAll) ? '' : 'none';
      });
    }

    _fit() {
      const rect = this.svg.getBoundingClientRect();
      const W = rect.width || 1000, H = rect.height || 600;
      let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
      this.nodes.forEach(n => { const x = this._px(n), y = this._py(n); if (x<minx)minx=x; if(y<miny)miny=y; if(x>maxx)maxx=x; if(y>maxy)maxy=y; });
      const pad = 60, gw = (maxx-minx)||1, gh = (maxy-miny)||1;
      const k = Math.min((W-pad*2)/gw, (H-pad*2)/gh);
      this.t.k = k;
      this.t.x = (W - (minx+maxx)*k)/2;
      this.t.y = (H - (miny+maxy)*k)/2;
      this._applyT();
    }

    _bindZoomPan() {
      const svg = this.svg; let dragging = false, sx=0, sy=0, ox=0, oy=0, moved=false;
      svg.addEventListener('wheel', (e) => {
        e.preventDefault();
        const rect = svg.getBoundingClientRect();
        const mx = e.clientX-rect.left, my = e.clientY-rect.top;
        const factor = e.deltaY < 0 ? 1.12 : 1/1.12;
        const nk = Math.max(0.15, Math.min(6, this.t.k*factor));
        // zoom around cursor
        this.t.x = mx - (mx - this.t.x) * (nk/this.t.k);
        this.t.y = my - (my - this.t.y) * (nk/this.t.k);
        this.t.k = nk; this._applyT();
      }, { passive: false });
      svg.addEventListener('pointerdown', (e) => { dragging = true; moved=false; sx=e.clientX; sy=e.clientY; ox=this.t.x; oy=this.t.y; svg.classList.add('dragging'); svg.setPointerCapture(e.pointerId); });
      svg.addEventListener('pointermove', (e) => { if(!dragging) return; const dx=e.clientX-sx, dy=e.clientY-sy; if(Math.abs(dx)+Math.abs(dy)>3) moved=true; this.t.x=ox+dx; this.t.y=oy+dy; this._applyT(); });
      const up = (e) => { if(dragging && !moved) this.clearSelect(); dragging=false; svg.classList.remove('dragging'); };
      svg.addEventListener('pointerup', up);
      svg.addEventListener('pointercancel', () => { dragging=false; svg.classList.remove('dragging'); });
    }

    _hover(id, on) {
      if (this.selected) return;
      if (on) this._highlight(id); else this._unhighlight();
    }
    _highlight(id) {
      const neigh = this.adj[id];
      this.nodes.forEach(n => {
        const e = this.nodeEls[n.id]; if(!e) return;
        const keep = n.id===id || neigh.has(n.id);
        e.g.classList.toggle('dim', !keep && this._visible(n));
        if (keep && (n.degree||0)<10) e.tx.style.display = '';
      });
      this.edgeEls.forEach((ln,i) => { const l=this.links[i]; const inv = l.source===id||l.target===id; ln.classList.toggle('hl', inv); ln.style.opacity = inv ? '' : '.1'; });
    }
    _unhighlight() {
      this.nodes.forEach(n => { const e=this.nodeEls[n.id]; if(!e) return; e.g.classList.remove('dim'); if((n.degree||0)<10 && this.t.k<=1.7) e.tx.style.display='none'; });
      this.edgeEls.forEach(ln => { ln.classList.remove('hl'); ln.style.opacity=''; });
      this._applyVisibility();
    }

    _visible(n) { return this.active.has(n.community); }
    _applyVisibility() {
      this.nodes.forEach(n => { const e=this.nodeEls[n.id]; if(!e) return; e.g.style.display = this._visible(n) ? '' : 'none'; });
      this.edgeEls.forEach((ln,i)=>{ const l=this.links[i]; const v=this._visible(this.id2node[l.source])&&this._visible(this.id2node[l.target]); ln.style.display = v?'':'none'; });
    }

    setCommunity(c, on) { if(on) this.active.add(c); else this.active.delete(c); this._applyVisibility(); }

    select(id) {
      const n = this.id2node[id]; if(!n) return;
      this.selected = id;
      const neigh = this.adj[id];
      this.nodes.forEach(m => { const e=this.nodeEls[m.id]; if(!e) return;
        const keep = m.id===id || neigh.has(m.id);
        e.g.style.display = (this._visible(m)||keep) ? '' : 'none';
        e.g.classList.toggle('dim', !keep);
        e.g.classList.toggle('focus', m.id===id);
        e.tx.style.display = keep ? '' : 'none';
      });
      this.edgeEls.forEach((ln,i)=>{ const l=this.links[i]; const inv=l.source===id||l.target===id; ln.classList.toggle('hl',inv); ln.style.opacity=inv?'':'.07'; ln.style.display=''; });
      this.onSelect(id);
    }
    clearSelect() {
      if(!this.selected) return;
      this.selected = null;
      this.nodes.forEach(m=>{const e=this.nodeEls[m.id]; if(!e)return; e.g.classList.remove('dim','focus');});
      this.edgeEls.forEach(ln=>{ln.classList.remove('hl'); ln.style.opacity='';});
      this._applyVisibility(); this._labelVis();
      this.onSelect(null);
    }

    focus(id, zoom) {
      const n = this.id2node[id]; if(!n) return;
      const rect = this.svg.getBoundingClientRect();
      const k = zoom || Math.max(this.t.k, 1.9);
      this.t.k = k;
      this.t.x = rect.width/2 - this._px(n)*k;
      this.t.y = rect.height/2 - this._py(n)*k;
      this._applyT();
      this.select(id);
    }

    search(q) {
      q = (q||'').trim().toLowerCase();
      if(!q){ this.clearSelect(); return null; }
      const hit = this.nodes.filter(n => (n.label||'').toLowerCase().includes(q) && this._visible(n))
                    .sort((a,b)=>(b.degree||0)-(a.degree||0))[0];
      if(hit){ this.focus(hit.id); return hit.id; }
      return null;
    }
    reset() { this.clearSelect(); this._fit(); }
  }
  window.GraphView = GraphView;
})();
