(function () {
  'use strict';
  var CACHE = 'med-library-v1'; // same name as in sw.js
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var page = $('page'), tree = $('tree'), body = document.body;

  // ---- Site map ----
  function toApp(prefix) {
    return function (a) { return { path: prefix + a[0], icon: a[1], name: a[2], url: a[3], opt: a[4] || {} }; };
  }
  var top = MED.top.map(toApp(''));
  var groups = MED.groups.map(function (g) { return { path: g[0], icon: g[1], name: g[2], apps: g[3].map(toApp(g[0] + '/')) }; });
  var apps = top.concat.apply(top, groups.map(function (g) { return g.apps; }));
  var find = function (list, path) { return list.filter(function (x) { return x.path === path; })[0]; };
  var link = function (x, text) { return '<a href="#/' + x.path + '">' + x.icon + esc(text || x.name) + '</a>'; };

  // ---- Menu ----
  var chevron = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 6l5 5 5-5" stroke="currentColor" stroke-width="2"/></svg>';
  tree.innerHTML = '<li><div class="row"><a href="#/">Home</a></div></li>' +
    top.map(function (a) { return '<li data-app><div class="row">' + link(a) + '</div></li>'; }).join('') +
    groups.map(function (g) {
      return '<li data-group="' + g.path + '"><div class="row">' + link(g) +
        (g.apps.length ? '<button aria-expanded="false" aria-label="Show ' + esc(g.name) + ' apps">' + chevron + '</button>' : '') + '</div>' +
        (g.apps.length ? '<ul hidden>' + g.apps.map(function (a) { return '<li data-app><div class="row">' + link(a) + '</div></li>'; }).join('') + '</ul>' : '') + '</li>';
    }).join('');
  function expand(li, on) {
    var b = li.querySelector('button'), ul = li.querySelector('ul');
    if (b) { b.setAttribute('aria-expanded', on); ul.hidden = !on; }
  }
  tree.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b) expand(b.closest('li'), b.getAttribute('aria-expanded') !== 'true');
    else if (e.target.closest('a')) drawer(false);
  });
  function drawer(open) {
    body.classList.toggle('open', open);
    $('shade').hidden = !open;
    $('menu').setAttribute('aria-expanded', open);
  }
  $('menu').addEventListener('click', function () { drawer(true); $('side').querySelector('.brand').focus(); });
  $('side').querySelector('.brand').addEventListener('click', function () { drawer(false); });
  $('shade').addEventListener('click', function () { drawer(false); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && body.classList.contains('open')) { drawer(false); $('menu').focus(); } });

  // ---- Search: filters the menu by app or group name ----
  $('find').addEventListener('input', function () {
    var q = this.value.trim().toLowerCase(), any = false;
    var hit = function (el) { return el.textContent.toLowerCase().indexOf(q) >= 0; };
    [].forEach.call(tree.children, function (li) {
      var on = !q;
      if (q && li.dataset.group) {
        var whole = hit(li.querySelector('.row'));
        [].forEach.call(li.querySelectorAll('[data-app]'), function (a) { a.hidden = !(whole || hit(a)); if (!a.hidden) on = true; });
        on = on || whole;
        expand(li, on);
      } else if (q) on = hit(li);
      else { [].forEach.call(li.querySelectorAll('[data-app]'), function (a) { a.hidden = false; }); }
      li.hidden = !on;
      any = any || on;
    });
    $('none').hidden = any;
    if (!q) mark();
  });

  // ---- Pages ----
  function card(g) {
    var items = g.apps.map(function (a) {
      return '<li><a href="#/' + a.path + '">' + a.icon + esc(a.opt.home || a.name) + (a.opt.beta ? ' (BETA)' : '') + '</a></li>';
    }).join('');
    return '<section class="card"><h3>' + link(g) + '</h3><ul>' + items + '</ul></section>';
  }
  function video(id, title) {
    var list = id.indexOf('PL') === 0;
    return '<figure><iframe loading="lazy" allowfullscreen title="' + esc(title) + '" src="https://www.youtube-nocookie.com/embed/' + (list ? 'videoseries?list=' : '') + id + '"></iframe>' +
      '<figcaption><a target="_blank" rel="noopener" href="https://www.youtube.com/' + (list ? 'playlist?list=' : 'watch?v=') + id + '">' + esc(title) + '</a></figcaption></figure>';
  }
  function home() {
    return '<div class="wrap"><div class="hero"><h1>MED Library</h1><p>by Mark_Antonee RA54</p>' +
      '<div class="tools"><button id="install" hidden>Install app</button><button id="save" hidden>Save all apps for offline use (about 25 MB)</button><p id="note" role="status"></p></div></div>' +
      '<h2>💻Applications</h2><div class="grid">' +
      top.map(function (a) { return '<section class="card"><h3>' + link(a) + '</h3></section>'; }).join('') +
      MED.homeOrder.map(function (p) { return card(find(groups, p)); }).join('') +
      '<section class="card plain"><h3>IN PROGRESS</h3><ul>' + MED.inProgress.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></section></div>' +
      '<h2>📺Youtube</h2>' +
      '<h3><a target="_blank" rel="noopener" href="https://www.youtube.com/@mark_antonee9592">Mark_Antonee</a></h3><div class="videos">' +
      video('WJ-FLUp3FIM', 'Med in One Page - Sepsis [For นศพ./Extern/Intern]') +
      video('JJOkwaUFgZI', 'Med Topic Review - Alcohol Drinking Part 1 - คนไข้กินเหล้าเท่าไร') + '</div>' +
      '<h3><a target="_blank" rel="noopener" href="https://www.youtube.com/@medifluous">Medifluous</a></h3><div class="videos">' +
      video('PL5-xyqO_aK0RGyKOxReJmJ1MMqXLxlmlY', 'Common Notify for Extern') +
      video('PL5-xyqO_aK0RucG9ABVvODi0qYF_zI-_Q', 'Random pearls') + '</div>' +
      // The support section shows itself only once assets/support-qr.png exists
      '<section id="support" hidden><h2 class="center" lang="th">ร่วมสนับสนุน ออกเงินค่าเลี้ยงชาเขียว Matcha ผมได้ที่ QR Code นี้</h2><div class="support"><img id="qr" alt="QR code for supporting Mark_Antonee"></div></section>' +
      '<div class="support"><img src="assets/photo.jpg" alt="Mark_Antonee" width="900" height="861" loading="lazy"></div>' +
      '<footer><a target="_blank" rel="noopener" href="https://www.facebook.com/profile.php?id=61595802609997">Facebook</a><a target="_blank" rel="noopener" href="https://www.youtube.com/@mark_antonee9592">YouTube</a></footer></div>';
  }
  function route() { return decodeURI(location.hash.replace(/^#\/?/, '')).replace(/\/$/, ''); }
  function mark() {
    var now = '#/' + route();
    [].forEach.call(tree.querySelectorAll('a'), function (a) {
      if (a.getAttribute('href') === now) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    [].forEach.call(tree.querySelectorAll('[data-group]'), function (li) { expand(li, now.split('/')[1] === li.dataset.group); });
  }
  function show() {
    var path = route() === 'home' ? '' : route(), app = find(apps, path), group = find(groups, path);
    if (path && !app && !group) { location.replace('#/'); return; }
    body.classList.toggle('inapp', !!app);
    $('full').hidden = !app;
    var here = app || group;
    $('where').textContent = here ? here.icon + here.name : 'MED Library';
    document.title = here ? here.name + ' · MED Library' : 'MED Library';
    if (app) {
      // A new frame each time: changing the address of an existing one would add an extra Back step
      var f = document.createElement('iframe');
      f.title = app.name; f.src = app.url; f.allow = 'fullscreen; clipboard-write; web-share; screen-wake-lock; vibrate; autoplay';
      page.replaceChildren(f);
      $('full').href = app.url;
    } else if (group) {
      page.innerHTML = '<div class="wrap"><h1>' + group.icon + esc(group.name) + '</h1>' +
        (group.apps.length ? '<div class="grid">' + group.apps.map(function (a) { return '<section class="card"><h3>' + link(a) + '</h3></section>'; }).join('') + '</div>' : '<p>No apps here yet.</p>') + '</div>';
    } else { page.innerHTML = home(); homeTools(); }
    mark();
    scrollTo(0, 0);
  }

  // ---- Install, offline ----
  var installer = null, saving = false, note = '', root = false;
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installer = e; homeTools(); });
  addEventListener('appinstalled', function () { installer = null; homeTools(); });
  function homeTools() {
    if (!$('install')) return;
    var standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    $('install').hidden = !installer;
    $('install').onclick = function () { installer.prompt(); installer = null; homeTools(); };
    $('save').hidden = !root;
    $('save').disabled = saving;
    $('save').onclick = saveAll;
    $('note').textContent = note || (ios && !standalone ? 'To install on iPhone or iPad: tap Share, then Add to Home Screen.' : '');
    var qr = $('qr');
    if (!qr.src) { qr.onload = function () { $('support').hidden = false; }; qr.src = 'assets/support-qr.png'; }
  }
  function tell(t) { note = t; homeTools(); }
  function saveAll() {
    var urls = [];
    apps.forEach(function (a) { [a.url.split('#')[0]].concat(a.opt.also || []).forEach(function (u) { urls.push([u, a.name]); }); });
    var done = 0, failed = [], next = 0;
    saving = true; tell('Saving 0 of ' + urls.length + '…');
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
    caches.open(CACHE).then(function (c) {
      function one() {
        if (next >= urls.length) return Promise.resolve();
        var item = urls[next++], u = item[0], own = u.indexOf('http') !== 0;
        return fetch(u, own ? { cache: 'no-cache' } : { mode: 'no-cors' }).then(function (r) {
          if (!r.ok && r.type !== 'opaque') throw 0;
          return c.put(u, r);
        }).catch(function () { if (failed.indexOf(item[1]) < 0) failed.push(item[1]); }).then(function () { tell('Saving ' + (++done) + ' of ' + urls.length + '…'); return one(); });
      }
      return Promise.all([one(), one(), one(), one()]);
    }).then(function () {
      saving = false;
      tell(failed.length ? 'Not fully saved: ' + failed.join(', ') + '. Try again when the connection is better.' : 'All apps are saved and open without internet. Pathogen Map pictures are saved as you view them.');
    }, function () { saving = false; tell('This browser could not save the apps.'); });
  }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').then(function (r) {
      // Apps in other repositories can open offline only when this page is at the root of the site
      root = new URL(r.scope).pathname === '/';
      homeTools();
    }).catch(function () {});
  }

  addEventListener('hashchange', function () { drawer(false); show(); });
  show();
})();
