(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  function isSafeUrl(url) {
    if (typeof url !== 'string') return false;
    var trimmed = url.trim();
    if (!/^(https?:|mailto:)/i.test(trimmed)) return false;
    try {
      var parsed = new URL(trimmed);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:';
    } catch (e) {
      return false;
    }
  }

  function svgEl(tag, attrs, parent) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        node.setAttribute(k, String(attrs[k]));
      });
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function createIcon(kind) {
    var svg = svgEl('svg', {
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.9',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true'
    });
    if (kind === 'pdf') {
      svgEl('path', { d: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z' }, svg);
      svgEl('path', { d: 'M14 2v6h6M9 13h6M9 17h4' }, svg);
    } else if (kind === 'project') {
      svgEl('circle', { cx: '12', cy: '12', r: '9' }, svg);
      svgEl('path', { d: 'M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 0 0 18M12 3a14 14 0 0 1 0 18' }, svg);
    } else if (kind === 'code') {
      svgEl('path', { d: 'm8 7-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14' }, svg);
    } else if (kind === 'dataset') {
      svgEl('ellipse', { cx: '12', cy: '5', rx: '8', ry: '3' }, svg);
      svgEl('path', { d: 'M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3' }, svg);
    } else if (kind === 'video') {
      svgEl('polygon', { points: '6 4 20 12 6 20 6 4' }, svg);
    } else if (kind === 'slides') {
      svgEl('rect', { x: '3', y: '4', width: '18', height: '12', rx: '2' }, svg);
      svgEl('path', { d: 'M12 16v4M8 20h8' }, svg);
    } else if (kind === 'demo') {
      svgEl('path', { d: 'M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z' }, svg);
    } else if (kind === 'bibtex') {
      svgEl('path', { d: 'M10 11H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2v8a3 3 0 0 1-3 3M20 11h-4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2v8a3 3 0 0 1-3 3' }, svg);
    } else if (kind === 'copy') {
      svgEl('rect', { x: '10', y: '10', width: '11', height: '11', rx: '2' }, svg);
      svgEl('path', { d: 'M6 16H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' }, svg);
    } else if (kind === 'check') {
      svgEl('polyline', { points: '20 6 9 17 4 12' }, svg);
    } else if (kind === 'film') {
      svgEl('rect', { x: '2', y: '4', width: '20', height: '16', rx: '2' }, svg);
      svgEl('polygon', { points: '10 9 16 12 10 15 10 9' }, svg);
    } else if (kind === 'figure') {
      svgEl('rect', { x: '3', y: '4', width: '18', height: '16', rx: '2' }, svg);
      svgEl('circle', { cx: '8.5', cy: '9.5', r: '1.5' }, svg);
      svgEl('path', { d: 'm21 16-5-5-4 4-2-2-7 7' }, svg);
    } else {
      svgEl('path', { d: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3' }, svg);
    }
    return svg;
  }

  function appendRichParts(container, parts) {
    parts.forEach(function (part) {
      if (part.url && isSafeUrl(part.url)) {
        var a = document.createElement('a');
        a.href = part.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = part.text;
        container.appendChild(a);
      } else {
        container.appendChild(document.createTextNode(part.text));
      }
    });
  }

  function createAwardBadge(award, lead) {
    if (!award) return null;
    var span = document.createElement('span');
    var kindCls = award === 'Oral' ? 'badge-oral' : 'badge-spotlight';
    span.className = lead ? ('badge badge-lead ' + kindCls) : ('badge ' + kindCls);
    span.textContent = award;
    return span;
  }

  function renderPublications(pubs) {
    var container = document.getElementById('publications-list');
    if (!container || !Array.isArray(pubs)) return;

    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var ul = document.createElement('ul');
    ul.className = 'pub-items';

    pubs.forEach(function (pub) {
      var li = document.createElement('li');
      li.className = 'pub-item';
      li.id = 'pub-' + pub.id;

      // Left column: 4:3 video loop or crisp figure
      var mediaWrap = document.createElement('div');
      mediaWrap.className = 'pub-media';
      if (pub.media && typeof pub.media === 'string') {
        mediaWrap.classList.add('has-visual');
        if (/\.mp4(\?|$)/i.test(pub.media)) {
          var vid = document.createElement('video');
          vid.src = pub.media;
          vid.muted = true;
          vid.loop = true;
          vid.playsInline = true;
          vid.setAttribute('muted', '');
          vid.setAttribute('playsinline', '');
          vid.setAttribute('aria-label', 'Visual clip for ' + pub.title);
          if (!reducedMotion) {
            vid.autoplay = true;
            vid.setAttribute('autoplay', '');
          }
          mediaWrap.appendChild(vid);
        } else {
          var img = document.createElement('img');
          img.src = pub.media;
          img.alt = 'Figure from ' + pub.title;
          img.loading = 'lazy';
          mediaWrap.appendChild(img);
        }
      }
      li.appendChild(mediaWrap);

      // Right column: [Oral/Spotlight] Title -> Authors -> Venue -> TL;DR -> Pills -> BibTeX
      var body = document.createElement('div');
      body.className = 'pub-body';

      var titleEl = document.createElement('h3');
      titleEl.className = 'pub-title';
      var leadBadge = createAwardBadge(pub.award, true);
      if (leadBadge) titleEl.appendChild(leadBadge);

      var primaryLink = pub.links && pub.links.length > 0 ? pub.links[0].url : null;
      if (primaryLink && isSafeUrl(primaryLink)) {
        var titleA = document.createElement('a');
        titleA.href = primaryLink;
        titleA.target = '_blank';
        titleA.rel = 'noopener noreferrer';
        titleA.textContent = pub.title;
        titleEl.appendChild(titleA);
      } else {
        titleEl.appendChild(document.createTextNode(pub.title));
      }
      body.appendChild(titleEl);

      var eqList = Array.isArray(pub.equalAuthors) ? pub.equalAuthors : [];
      var authorsP = document.createElement('p');
      authorsP.className = 'pub-authors';
      pub.authors.forEach(function (name, idx) {
        if (idx > 0) authorsP.appendChild(document.createTextNode(', '));
        var suffix = eqList.indexOf(name) !== -1 ? '*' : '';
        if (name === 'Thaddäus Wiedemer') {
          var strong = document.createElement('span');
          strong.className = 'author-self';
          strong.textContent = name + suffix;
          authorsP.appendChild(strong);
        } else {
          authorsP.appendChild(document.createTextNode(name + suffix));
        }
      });
      body.appendChild(authorsP);

      var venueP = document.createElement('p');
      venueP.className = 'pub-venue-line';
      var venueSpan = document.createElement('span');
      venueSpan.className = 'pub-venue';
      venueSpan.textContent = pub.venue;
      venueP.appendChild(venueSpan);
      body.appendChild(venueP);

      if (pub.tldr) {
        var tldrP = document.createElement('p');
        tldrP.className = 'pub-tldr';
        tldrP.textContent = pub.tldr;
        body.appendChild(tldrP);
      }

      var actions = document.createElement('div');
      actions.className = 'pub-actions';

      (pub.links || []).forEach(function (lnk) {
        if (!isSafeUrl(lnk.url)) return;
        var a = document.createElement('a');
        a.className = lnk.icon === 'pdf' ? 'pill-btn pill-primary' : 'pill-btn';
        a.href = lnk.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.appendChild(createIcon(lnk.icon));
        var lbl = document.createElement('span');
        lbl.textContent = lnk.label;
        a.appendChild(lbl);
        actions.appendChild(a);
      });

      var bibBox = null;
      if (pub.bibtex) {
        var bibId = 'bib-' + pub.id;
        var bibBtn = document.createElement('button');
        bibBtn.type = 'button';
        bibBtn.className = 'pill-btn';
        bibBtn.setAttribute('aria-expanded', 'false');
        bibBtn.setAttribute('aria-controls', bibId);
        bibBtn.appendChild(createIcon('bibtex'));
        var bibLbl = document.createElement('span');
        bibLbl.textContent = 'BibTeX';
        bibBtn.appendChild(bibLbl);
        actions.appendChild(bibBtn);

        bibBox = document.createElement('div');
        bibBox.id = bibId;
        bibBox.className = 'bibtex-box';
        bibBox.hidden = true;

        var copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'bibtex-copy';
        copyBtn.setAttribute('aria-label', 'Copy BibTeX');
        copyBtn.setAttribute('title', 'Copy BibTeX');
        copyBtn.appendChild(createIcon('copy'));

        var pre = document.createElement('pre');
        pre.className = 'bibtex-pre';
        var code = document.createElement('code');
        code.textContent = pub.bibtex;
        pre.appendChild(code);

        copyBtn.addEventListener('click', function () {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(pub.bibtex).then(function () {
              copyBtn.replaceChildren(createIcon('check'));
              copyBtn.classList.add('copied');
              copyBtn.setAttribute('title', 'Copied');
              window.setTimeout(function () {
                copyBtn.replaceChildren(createIcon('copy'));
                copyBtn.classList.remove('copied');
                copyBtn.setAttribute('title', 'Copy BibTeX');
              }, 1600);
            }).catch(function () {
              var range = document.createRange();
              range.selectNodeContents(code);
              var sel = window.getSelection();
              if (sel) {
                sel.removeAllRanges();
                sel.addRange(range);
              }
            });
          }
        });
        bibBox.appendChild(copyBtn);
        bibBox.appendChild(pre);

        bibBtn.addEventListener('click', function () {
          var isOpen = !bibBox.hidden;
          bibBox.hidden = isOpen;
          bibBtn.setAttribute('aria-expanded', String(!isOpen));
        });
      }

      body.appendChild(actions);
      if (bibBox) body.appendChild(bibBox);
      li.appendChild(body);
      ul.appendChild(li);
    });

    container.replaceChildren(ul);
  }

  function renderTalks(talks) {
    var list = document.getElementById('talks-list');
    if (!list || !Array.isArray(talks)) return;
    var frag = document.createDocumentFragment();

    talks.forEach(function (t) {
      var li = document.createElement('li');
      li.className = 'talk-item';

      var dateEl = document.createElement('div');
      dateEl.className = 'talk-date';
      dateEl.textContent = t.date;
      li.appendChild(dateEl);

      var body = document.createElement('div');
      body.className = 'talk-body';
      var title = document.createElement('div');
      title.className = 'talk-title';
      title.textContent = t.title;
      body.appendChild(title);

      var venue = document.createElement('div');
      venue.className = 'talk-venue';
      venue.textContent = t.venue;
      var badge = createAwardBadge(t.award, false);
      if (badge) venue.appendChild(badge);
      body.appendChild(venue);
      li.appendChild(body);

      var actionWrap = document.createElement('div');
      actionWrap.className = 'talk-action';
      if (t.url && isSafeUrl(t.url)) {
        var a = document.createElement('a');
        a.className = 'pill-btn pill-fixed';
        a.href = t.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.appendChild(createIcon('video'));
        var lbl = document.createElement('span');
        lbl.textContent = 'Watch';
        a.appendChild(lbl);
        actionWrap.appendChild(a);
      }
      li.appendChild(actionWrap);

      frag.appendChild(li);
    });

    list.replaceChildren(frag);
  }

  function renderMedia(items) {
    var list = document.getElementById('media-list');
    if (!list || !Array.isArray(items)) return;
    var frag = document.createDocumentFragment();

    items.forEach(function (m) {
      var li = document.createElement('li');
      li.className = 'media-item';

      var dateEl = document.createElement('div');
      dateEl.className = 'media-date';
      dateEl.textContent = m.date;
      li.appendChild(dateEl);

      var body = document.createElement('div');
      body.className = 'media-body';

      var title = document.createElement('div');
      title.className = 'media-title';
      if (m.url && isSafeUrl(m.url)) {
        var ta = document.createElement('a');
        ta.href = m.url;
        ta.target = '_blank';
        ta.rel = 'noopener noreferrer';
        ta.textContent = m.title;
        title.appendChild(ta);
      } else {
        title.textContent = m.title;
      }
      body.appendChild(title);

      var meta = document.createElement('div');
      meta.className = 'media-meta';
      var outlet = document.createElement('span');
      outlet.className = 'media-outlet';
      outlet.textContent = m.outlet;
      meta.appendChild(outlet);
      if (m.paper) {
        meta.appendChild(document.createTextNode(' · on '));
        if (m.pubId && /^[a-z0-9-]+$/i.test(m.pubId)) {
          var pa = document.createElement('a');
          pa.className = 'media-paper-link';
          pa.href = 'index.html#pub-' + m.pubId;
          pa.textContent = m.paper;
          meta.appendChild(pa);
        } else {
          var paperSpan = document.createElement('span');
          paperSpan.className = 'media-paper-link';
          paperSpan.textContent = m.paper;
          meta.appendChild(paperSpan);
        }
      }
      body.appendChild(meta);
      li.appendChild(body);

      var act = document.createElement('div');
      act.className = 'media-action';
      if (m.url && isSafeUrl(m.url)) {
        var a = document.createElement('a');
        a.className = 'pill-btn pill-fixed';
        a.href = m.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.appendChild(createIcon(m.kind === 'video' ? 'video' : 'external'));
        var lbl = document.createElement('span');
        lbl.textContent = m.kind === 'video' ? 'Watch' : 'Read';
        a.appendChild(lbl);
        act.appendChild(a);
      }
      li.appendChild(act);

      frag.appendChild(li);
    });

    list.replaceChildren(frag);
  }

  function renderTimeline(listId, items, isEducation) {
    var list = document.getElementById(listId);
    if (!list || !Array.isArray(items)) return;
    var frag = document.createDocumentFragment();

    items.forEach(function (item) {
      var li = document.createElement('li');
      li.className = 'timeline-item';

      var period = document.createElement('div');
      period.className = 'tl-period';
      period.textContent = item.period;
      li.appendChild(period);

      var title = document.createElement('div');
      title.className = 'tl-title';
      title.textContent = isEducation ? item.degree : item.role;
      li.appendChild(title);

      var org = document.createElement('div');
      org.className = 'tl-org';
      if (!isEducation && item.orgUrl && isSafeUrl(item.orgUrl)) {
        var a = document.createElement('a');
        a.href = item.orgUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = item.org;
        org.appendChild(a);
        if (item.location) {
          org.appendChild(document.createTextNode(' · ' + item.location));
        }
      } else {
        org.textContent = isEducation ? item.institution : item.org;
      }
      li.appendChild(org);

      if (item.summaryParts && item.summaryParts.length > 0) {
        var sum = document.createElement('p');
        sum.className = 'tl-summary';
        appendRichParts(sum, item.summaryParts);
        li.appendChild(sum);
      }

      frag.appendChild(li);
    });

    list.replaceChildren(frag);
  }

  function renderStudents(students) {
    var list = document.getElementById('students-list');
    if (!list || !Array.isArray(students)) return;
    var frag = document.createDocumentFragment();

    students.forEach(function (s) {
      var li = document.createElement('li');
      li.className = 'student-item';

      var hdr = document.createElement('div');
      hdr.className = 'student-header';
      var nameEl = document.createElement('span');
      nameEl.className = 'student-name';
      if (s.url && isSafeUrl(s.url)) {
        var na = document.createElement('a');
        na.href = s.url;
        na.target = '_blank';
        na.rel = 'noopener noreferrer';
        na.textContent = s.name;
        nameEl.appendChild(na);
      } else {
        nameEl.textContent = s.name;
      }
      hdr.appendChild(nameEl);

      if (s.role) {
        var roleEl = document.createElement('span');
        roleEl.className = 'student-role';
        roleEl.textContent = s.role;
        hdr.appendChild(roleEl);
      }
      li.appendChild(hdr);

      if (s.now) {
        var nowEl = document.createElement('p');
        nowEl.className = 'student-now';
        nowEl.textContent = s.now;
        li.appendChild(nowEl);
      }

      if (s.papers && s.papers.length > 0) {
        var pWrap = document.createElement('div');
        pWrap.className = 'student-papers';
        s.papers.forEach(function (p) {
          if (!p.title) return;
          var el;
          if (p.pubId && /^[a-z0-9-]+$/i.test(p.pubId)) {
            el = document.createElement('a');
            el.className = 'pill-btn';
            el.href = 'index.html#pub-' + p.pubId;
          } else if (p.url && isSafeUrl(p.url)) {
            el = document.createElement('a');
            el.className = 'pill-btn';
            el.href = p.url;
            el.target = '_blank';
            el.rel = 'noopener noreferrer';
          } else {
            el = document.createElement('span');
            el.className = 'pill-btn pill-static';
          }
          el.appendChild(createIcon('pdf'));
          var lbl = document.createElement('span');
          lbl.textContent = p.title;
          el.appendChild(lbl);
          pWrap.appendChild(el);
        });
        li.appendChild(pWrap);
      }

      frag.appendChild(li);
    });

    list.replaceChildren(frag);
  }

  function initThemeToggle() {
    var btn = document.getElementById('theme-toggle');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      var next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try {
        window.localStorage.setItem('theme', next);
      } catch (e) {
        // Ignore storage errors in sandboxed/private contexts
      }
    });
  }

  function initMobileMenu() {
    var header = document.querySelector('.site-header');
    var btn = document.getElementById('menu-toggle');
    var nav = document.getElementById('primary-nav');
    if (!header || !btn || !nav) return;

    function setOpen(open) {
      header.classList.toggle('nav-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    }

    btn.addEventListener('click', function () {
      setOpen(!header.classList.contains('nav-open'));
    });

    nav.addEventListener('click', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('a')) {
        setOpen(false);
      }
    });

    document.addEventListener('click', function (ev) {
      if (header.classList.contains('nav-open') && !header.contains(ev.target)) {
        setOpen(false);
      }
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && header.classList.contains('nav-open')) {
        setOpen(false);
        btn.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 720 && header.classList.contains('nav-open')) {
        setOpen(false);
      }
    });
  }

  function init() {
    initThemeToggle();
    initMobileMenu();
    if (window.SITE_DATA) {
      renderPublications(window.SITE_DATA.publications);
      renderTalks(window.SITE_DATA.talks);
      renderMedia(window.SITE_DATA.media);
      renderTimeline('experience-list', window.SITE_DATA.experience, false);
      renderTimeline('education-list', window.SITE_DATA.education, true);
      renderStudents(window.SITE_DATA.students);
    }
    var yr = document.getElementById('footer-year');
    if (yr) yr.textContent = String(new Date().getFullYear());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
