(function(){
  'use strict';
  var STORIES = window.STORIES || [];
  var app = document.getElementById('app');
  var SIZES = [16, 18, 19, 21, 23, 26];
  var state = { filter: 'All', size: 2, mode: 'one' };

  function lsGet(k, d){ try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function byId(id){ for (var i = 0; i < STORIES.length; i++) if (STORIES[i].id === id) return STORIES[i]; return null; }

  state.size = Math.min(SIZES.length - 1, Math.max(0, lsGet('sk-size', 2)));
  state.mode = lsGet('sk-mode', 'one') === 'all' ? 'all' : 'one';

  /* progress: which parts were opened, per story */
  function progress(){ return lsGet('sk-progress', {}); }
  function markSeen(id, i){
    var p = progress(); var a = p[id] || [];
    if (a.indexOf(i) < 0){ a.push(i); p[id] = a; lsSet('sk-progress', p); }
  }
  function seenCount(story){ return (progress()[story.id] || []).length; }
  function total(story){ return story.parts.length + 1; }

  /* routing: #  |  #story  |  #story-p3  |  #story-end */
  function parseHash(){
    var h = (location.hash || '').replace(/^#/, '');
    if (!h) return { home: true };
    var m = /^([a-z0-9-]+?)(?:-p(\d+)|-(end))?$/.exec(h);
    if (!m) return { home: true };
    var s = byId(m[1]);
    if (!s) return { home: true };
    var idx = 0;
    if (m[3]) idx = s.parts.length;
    else if (m[2]) idx = Math.min(s.parts.length - 1, Math.max(0, parseInt(m[2], 10) - 1));
    return { home: false, story: s, idx: idx, explicit: !!(m[2] || m[3]) };
  }
  function hashFor(s, idx){ return '#' + s.id + (idx >= s.parts.length ? '-end' : '-p' + (idx + 1)); }
  function go(h){ if (location.hash === h) render(); else location.hash = h; }

  /* ---------- Home ---------- */
  function renderHome(){
    stopSpeech();
    var kinds = ['All'];
    STORIES.forEach(function(s){ if (kinds.indexOf(s.kind) < 0) kinds.push(s.kind); });
    var shown = STORIES.filter(function(s){ return state.filter === 'All' || s.kind === state.filter; });
    var html = '<header class="hero"><p class="eyebrow">Sanskriti</p><h1>Stories for little listeners</h1>' +
      '<p class="lede">Short read-aloud stories from sacred texts, with pictures, a lesson and a question to ask your child in every part.</p></header>' +
      '<div class="filters" role="group" aria-label="Filter stories">' +
      kinds.map(function(k){ return '<button type="button" class="pill" data-kind="' + esc(k) + '" aria-pressed="' + (k === state.filter) + '">' + esc(k) + '</button>'; }).join('') +
      '</div><div class="grid">' +
      shown.map(function(s){
        var seen = seenCount(s), tot = total(s), pct = Math.round(100 * seen / tot);
        var cv = s.cover ? '<img src="' + esc(s.cover) + '" alt="" loading="lazy">'
          : '<div class="ph">' + esc(s.source.split(' · ')[1] || s.title) + '<small>' + esc(s.kind) + '</small></div>';
        var label = seen === 0 ? 'Not started' : seen >= tot ? 'Finished' : seen + ' of ' + tot + ' read';
        var target = seen > 0 && seen < tot ? '' : '';
        return '<a class="card" href="#' + esc(s.id) + '"><div class="cv">' + cv + '</div><div class="bd">' +
          '<span class="kind">' + esc(s.source) + '</span><h2>' + esc(s.title) + '</h2><p>' + esc(s.tagline) + '</p>' +
          '<div class="tail"><div class="meta">' + esc(s.ages) + ' · ' + s.parts.length + ' parts</div>' +
          '<div class="bar" role="img" aria-label="' + esc(label) + '"><i style="width:' + pct + '%"></i></div>' +
          '<div class="meta">' + esc(label) + '</div><span class="open">Open &rarr;</span></div></div></a>';
      }).join('') + '</div><p class="soon">More stories coming soon.</p>';
    app.innerHTML = html;
    app.querySelectorAll('.pill[data-kind]').forEach(function(b){
      b.addEventListener('click', function(){ state.filter = b.getAttribute('data-kind'); renderHome(); });
    });
  }

  /* ---------- Reader ---------- */
  function artHtml(story, p){
    if (p.img) return '<figure class="art"><img src="' + esc(p.img) + '" alt="' + esc(p.alt) + '"></figure>';
    return '<div class="slot"><p class="tag">Picture coming soon</p><p class="scene">' + esc(p.alt || '') + '</p>' +
      (story.charsheet ? '<button type="button" class="copybtn" data-prompt-for="' + story.parts.indexOf(p) + '">Copy picture prompt</button>' : '') + '</div>';
  }
  function sourcesHtml(story){
    if (!story.sources || !story.sources.length) return '';
    return '<div class="sources"><h3>Sources</h3><ul>' + story.sources.map(function(s){
      var t = s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.title) + '</a>' : '<b>' + esc(s.title) + '</b>';
      return '<li>' + t + (s.note ? '<span> ' + esc(s.note) + '</span>' : '') + '</li>';
    }).join('') + '</ul></div>';
  }
  function partHtml(story, i){
    if (i >= story.parts.length){
      return '<article class="part" id="part-end" data-i="' + i + '"><div class="pbody"><span class="pnum">The end</span><h2>Wrap-up</h2>' + story.end + sourcesHtml(story) + '</div></article>';
    }
    var p = story.parts[i];
    return '<article class="part" id="part-' + i + '" data-i="' + i + '">' + artHtml(story, p) +
      '<div class="pbody"><span class="pnum">' + esc(p.label) + ' of ' + story.parts.length + '</span>' +
      (p.chip ? '<span class="chip">' + esc(p.chip) + '</span>' : '') +
      '<h2>' + esc(p.title) + '</h2><div class="ptext">' + p.html + '</div></div></article>';
  }
  function sideHtml(story, idx){
    var opts = STORIES.map(function(s){ return '<option value="' + esc(s.id) + '"' + (s.id === story.id ? ' selected' : '') + '>' + esc(s.title) + '</option>'; }).join('');
    var parts = story.parts.map(function(p, i){
      return '<option value="' + i + '"' + (i === idx ? ' selected' : '') + '>' + esc(p.label) + ': ' + esc(p.title) + '</option>';
    }).join('') + '<option value="' + story.parts.length + '"' + (idx >= story.parts.length ? ' selected' : '') + '>Wrap-up</option>';
    var canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
    return '<aside class="side" aria-label="Story controls"><a class="back" href="#">&larr; All stories</a>' +
      '<label for="storySel">Story</label><select id="storySel">' + opts + '</select>' +
      '<label for="partSel">Part</label><select id="partSel">' + parts + '</select>' +
      (state.mode === 'one' ? '<div class="row"><button type="button" class="btn" id="prevBtn">&lsaquo; Prev</button><button type="button" class="btn" id="nextBtn">Next &rsaquo;</button></div>' : '') +
      '<details class="more" id="moreOpts"><summary>Reading options</summary><div class="morebody">' +
      '<span class="lbl">View</span><div class="col" role="group" aria-label="View">' +
      '<button type="button" class="pill" data-mode="one" aria-pressed="' + (state.mode === 'one') + '">One part at a time</button>' +
      '<button type="button" class="pill" data-mode="all" aria-pressed="' + (state.mode === 'all') + '">All parts</button></div>' +
      '<span class="lbl">Text size</span><div class="zoom"><button type="button" class="zbtn" id="zOut" aria-label="Smaller text">&minus;</button>' +
      '<span class="zlab" id="zLab">' + Math.round(100 * SIZES[state.size] / 19) + '%</span>' +
      '<button type="button" class="zbtn" id="zIn" aria-label="Larger text">+</button></div>' +
      (canSpeak ? '<button type="button" class="listen" id="listenBtn" aria-pressed="false">Listen</button>' : '') +
      '</div></details></aside>';
  }
  var lastStoryId = null;
  function renderReader(story, idx){
    stopSpeech();
    var sameStory = lastStoryId === story.id;
    lastStoryId = story.id;
    var one = state.mode === 'one';
    var body = '';
    if (one){
      body = partHtml(story, idx);
      var n = total(story);
      var dots = '';
      var seenArr = progress()[story.id] || [];
      for (var i = 0; i < n; i++){
        dots += '<button type="button" class="dot' + (seenArr.indexOf(i) >= 0 ? ' seen' : '') + '" data-go="' + i + '"' + (i === idx ? ' aria-current="true"' : '') +
          ' aria-label="' + (i >= story.parts.length ? 'Wrap-up' : 'Part ' + (i + 1)) + '">' + (i >= story.parts.length ? '&#9733;' : (i + 1)) + '</button>';
      }
      body += '<div class="pager"><button type="button" class="btn" id="prevBtn2"' + (idx === 0 ? ' disabled' : '') + '>&lsaquo; Previous</button>' +
        '<div class="dots">' + dots + '</div><button type="button" class="btn" id="nextBtn2"' + (idx >= n - 1 ? ' disabled' : '') + '>Next &rsaquo;</button></div>';
      markSeen(story.id, idx);
    } else {
      for (var j = 0; j <= story.parts.length; j++){ body += partHtml(story, j); markSeen(story.id, j); }
    }
    app.innerHTML = '<div class="reader">' + sideHtml(story, idx) + '<main class="content" id="content" style="--rs:' + SIZES[state.size] + 'px">' +
      '<div class="storytitle"><p class="eyebrow">' + esc(story.source) + '</p><h1>' + esc(story.title) + '</h1><p>' + esc(story.intro) + '</p></div>' + body + '</main></div>';
    bindReader(story, idx);
    if (one){
      /* moving between parts of the same story: land on the new part, not the page top */
      var first = app.querySelector('article.part');
      if (sameStory && first) first.scrollIntoView({ block: 'start' });
      else window.scrollTo(0, 0);
    }
  }

  function bindReader(story, idx){
    var n = total(story);
    function el(id){ return document.getElementById(id); }
    if (window.innerWidth > 760) el('moreOpts').open = true;
    el('storySel').addEventListener('change', function(){ location.hash = '#' + this.value; });
    el('partSel').addEventListener('change', function(){
      var i = parseInt(this.value, 10);
      if (state.mode === 'one') go(hashFor(story, i));
      else { var t = document.getElementById(i >= story.parts.length ? 'part-end' : 'part-' + i); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    });
    function step(d){ var i = idx + d; if (i >= 0 && i < n) go(hashFor(story, i)); }
    ['prevBtn', 'prevBtn2'].forEach(function(id){ var b = el(id); if (b){ b.disabled = idx === 0; b.addEventListener('click', function(){ step(-1); }); } });
    ['nextBtn', 'nextBtn2'].forEach(function(id){ var b = el(id); if (b){ b.disabled = idx >= n - 1; b.addEventListener('click', function(){ step(1); }); } });
    app.querySelectorAll('.dot').forEach(function(d){ d.addEventListener('click', function(){ go(hashFor(story, parseInt(d.getAttribute('data-go'), 10))); }); });
    app.querySelectorAll('[data-mode]').forEach(function(b){
      b.addEventListener('click', function(){ state.mode = b.getAttribute('data-mode'); lsSet('sk-mode', state.mode); render(); });
    });
    function zoom(d){
      state.size = Math.min(SIZES.length - 1, Math.max(0, state.size + d)); lsSet('sk-size', state.size);
      el('content').style.setProperty('--rs', SIZES[state.size] + 'px');
      el('zLab').textContent = Math.round(100 * SIZES[state.size] / 19) + '%';
    }
    el('zOut').addEventListener('click', function(){ zoom(-1); });
    el('zIn').addEventListener('click', function(){ zoom(1); });
    var lb = el('listenBtn');
    if (lb) lb.addEventListener('click', function(){ toggleSpeech(lb); });

    app.querySelectorAll('.copybtn').forEach(function(btn){
      btn.addEventListener('click', function(){
        var p = story.parts[parseInt(btn.getAttribute('data-prompt-for'), 10)];
        var text = [p.scene, story.charsheet, story.style, p.ratio].filter(Boolean).join(' ');
        function done(ok){ btn.textContent = ok ? 'Copied' : 'Could not copy'; setTimeout(function(){ btn.textContent = 'Copy picture prompt'; }, 1800); }
        function fallback(){
          var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
          ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
          var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
          document.body.removeChild(ta); done(ok);
        }
        try { navigator.clipboard.writeText(text).then(function(){ done(true); }, fallback); } catch (e) { fallback(); }
      });
    });

    /* try-it checklist: remember ticks per story */
    var boxes = app.querySelectorAll('.check input');
    if (boxes.length){
      var key = 'sk-ticks-' + story.id, saved = lsGet(key, []), tally = app.querySelector('.tally');
      var emptyMsg = tally ? tally.textContent : '';
      var upd = function(){
        var c = 0; boxes.forEach(function(b){ if (b.checked) c++; });
        if (tally) tally.textContent = c === 0 ? emptyMsg : c === boxes.length ? 'All ' + c + '! Wonderful trying.' : c + ' of ' + boxes.length + ' done. Lovely trying!';
      };
      boxes.forEach(function(b){
        if (saved.indexOf(b.id) >= 0) b.checked = true;
        b.addEventListener('change', function(){
          var ids = []; boxes.forEach(function(x){ if (x.checked) ids.push(x.id); }); lsSet(key, ids); upd();
        });
      });
      upd();
    }
  }

  /* ---------- Listen (read aloud) ---------- */
  var speaking = false;
  function stopSpeech(){
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
    speaking = false;
    var b = document.getElementById('listenBtn'); if (b){ b.textContent = 'Listen'; b.setAttribute('aria-pressed', 'false'); }
  }
  function toggleSpeech(btn){
    if (speaking){ stopSpeech(); return; }
    var nodes = app.querySelectorAll('article.part');
    var text = '';
    nodes.forEach(function(a){
      var c = a.querySelector('.pbody').cloneNode(true);
      c.querySelectorAll('.note,.pnum,.chip,.copybtn,table').forEach(function(x){ x.remove(); });
      text += c.textContent.replace(/\s+/g, ' ').trim() + '. ';
    });
    try {
      var u = new SpeechSynthesisUtterance(text);
      u.rate = 0.9; u.lang = 'en-IN';
      u.onend = u.onerror = function(){ speaking = false; var b = document.getElementById('listenBtn'); if (b){ b.textContent = 'Listen'; b.setAttribute('aria-pressed', 'false'); } };
      speaking = true; btn.textContent = 'Stop'; btn.setAttribute('aria-pressed', 'true');
      window.speechSynthesis.speak(u);
    } catch (e) { stopSpeech(); }
  }

  /* ---------- Main ---------- */
  function render(){
    var r = parseHash();
    if (r.home) renderHome(); else renderReader(r.story, r.idx);
  }
  window.addEventListener('hashchange', render);
  document.addEventListener('keydown', function(e){
    var r = parseHash();
    if (r.home || state.mode !== 'one') return;
    var t = e.target && e.target.tagName;
    if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA') return;
    var n = total(r.story);
    if (e.key === 'ArrowRight' && r.idx < n - 1) go(hashFor(r.story, r.idx + 1));
    if (e.key === 'ArrowLeft' && r.idx > 0) go(hashFor(r.story, r.idx - 1));
  });
  render();
})();
