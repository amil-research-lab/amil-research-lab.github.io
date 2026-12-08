/* ==========================================================================
   The Research Atlas — map engine
   Vanilla JS, no dependencies. Data: assets/js/atlas-data.js
   ========================================================================== */
(function () {
    'use strict';

    var A = window.ATLAS;
    if (!A) return;

    var SVGNS = 'http://www.w3.org/2000/svg';
    var wrap = document.getElementById('mapWrap');
    var svg = document.getElementById('map');
    var labelLayer = document.getElementById('labels');
    var panel = document.getElementById('panel');
    var panelBody = document.getElementById('panelBody');
    var tooltip = document.getElementById('tooltip');
    var search = document.querySelector('.search');
    var input = document.getElementById('q');
    var results = document.getElementById('results');
    var hint = document.getElementById('hint');
    var live = document.getElementById('live');
    var colophon = document.querySelector('.colophon');

    var W = A.meta.w, H = A.meta.h, FRAME = A.meta.frame;
    var COUNT = A.meta.counts;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ------------------------------------------------------------------ data */
    var nodes = new Map();
    var all = [];
    var entries = [];

    function norm(s) {
        return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/[\u2013\u2014]/g, '-');
    }

    A.domains.forEach(function (d) {
        d.kind = 'field';
        d.domainNode = d;
        nodes.set(d.id, d);
        all.push(d);
        d.subs.forEach(function (s) {
            s.kind = 'sub';
            s.domainNode = d;
            s.subNode = s;
            nodes.set(s.id, s);
            all.push(s);
            s.leaves.forEach(function (lf) {
                lf.kind = 'leaf';
                lf.domainNode = d;
                lf.subNode = s;
                lf.color = d.color;
                nodes.set(lf.id, lf);
                all.push(lf);
            });
        });
    });

    all.forEach(function (n) {
        var pathNames = n.level === 0 ? [] : n.level === 1 ? [n.domainNode.name] :
            [n.domainNode.name, n.subNode.name];
        n.pathNames = pathNames;
        n.area = Math.max(1, (n.bbox[2] - n.bbox[0]) * (n.bbox[3] - n.bbox[1]));
        n.searchText = norm([n.name, (n.aka || []).join(' '), n.gloss || '', n.blurb || '',
            pathNames.join(' ')].join(' '));
        entries.push(n);
    });

    function childrenOf(n) {
        if (n.level === 0) return n.subs;
        if (n.level === 1) return n.leaves;
        return [];
    }
    function parentOf(n) {
        return n.level === 0 ? null : (n.level === 1 ? n.domainNode : n.subNode);
    }
    function labelFor(n) {
        return n.level === 0 ? 'Field' : n.level === 1 ? 'Subfield' : 'Specialism';
    }
    function nodeColor(n) {
        return n.level === 0 ? n.color : n.domainNode.color;
    }
    function safe(s) {
        return String(s).replace(/[&<>"]/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
        });
    }

    /* ------------------------------------------------------------------ SVG */
    var lotLayer = document.createElementNS(SVGNS, 'g');
    var gridPath = document.createElementNS(SVGNS, 'path');
    var subLayer = document.createElementNS(SVGNS, 'g');
    var hoverOutline = document.createElementNS(SVGNS, 'path');
    var selectOutline = document.createElementNS(SVGNS, 'path');
    var matchLayer = document.createElementNS(SVGNS, 'g');
    var defs = document.createElementNS(SVGNS, 'defs');
    var clip = document.createElementNS(SVGNS, 'clipPath');
    var clipRect = document.createElementNS(SVGNS, 'rect');
    clip.setAttribute('id', 'sheetClip');
    clipRect.setAttribute('x', FRAME[0]);
    clipRect.setAttribute('y', FRAME[1]);
    clipRect.setAttribute('width', FRAME[2] - FRAME[0]);
    clipRect.setAttribute('height', FRAME[3] - FRAME[1]);
    clip.appendChild(clipRect);
    defs.appendChild(clip);
    svg.appendChild(defs);

    var paper = document.createElementNS(SVGNS, 'rect');
    paper.setAttribute('x', 0); paper.setAttribute('y', 0);
    paper.setAttribute('width', W); paper.setAttribute('height', H);
    paper.setAttribute('fill', '#F6F2E9');
    svg.appendChild(paper);

    var frame = document.createElementNS(SVGNS, 'rect');
    frame.setAttribute('x', FRAME[0]); frame.setAttribute('y', FRAME[1]);
    frame.setAttribute('width', FRAME[2] - FRAME[0]);
    frame.setAttribute('height', FRAME[3] - FRAME[1]);
    frame.setAttribute('id', 'frame');

    lotLayer.setAttribute('clip-path', 'url(#sheetClip)');
    svg.appendChild(lotLayer);

    A.domains.forEach(function (d) {
        d.subs.forEach(function (s) {
            s.leaves.forEach(function (lf) {
                var p = document.createElementNS(SVGNS, 'path');
                p.setAttribute('d', lf.d);
                p.setAttribute('fill', lf.fill);
                p.setAttribute('stroke', lf.fill);
                p.setAttribute('class', 'lot');
                p.setAttribute('data-id', lf.id);
                p.setAttribute('data-domain', d.id);
                lotLayer.appendChild(p);
            });
        });
    });

    gridPath.setAttribute('id', 'grid');
    gridPath.setAttribute('d', A.borders.grid || '');
    svg.appendChild(gridPath);

    subLayer.setAttribute('id', 'subBorders');
    A.domains.forEach(function (d) {
        var p = document.createElementNS(SVGNS, 'path');
        p.setAttribute('d', (A.borders.subByDomain || {})[d.id] || '');
        p.setAttribute('stroke', d.ink);
        p.setAttribute('data-domain', d.id);
        subLayer.appendChild(p);
    });
    svg.appendChild(subLayer);

    var domainHalo = document.createElementNS(SVGNS, 'path');
    domainHalo.setAttribute('d', A.borders.domain || '');
    domainHalo.setAttribute('fill', 'none');
    domainHalo.setAttribute('stroke', '#F6F2E9');
    domainHalo.setAttribute('stroke-width', '7');
    domainHalo.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.appendChild(domainHalo);

    var domainLine = document.createElementNS(SVGNS, 'path');
    domainLine.setAttribute('d', A.borders.domain || '');
    domainLine.setAttribute('fill', 'none');
    domainLine.setAttribute('stroke', '#26241E');
    domainLine.setAttribute('stroke-opacity', '.82');
    domainLine.setAttribute('stroke-width', '1.45');
    domainLine.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.appendChild(domainLine);

    hoverOutline.setAttribute('id', 'hoverOutline');
    selectOutline.setAttribute('id', 'selectOutline');
    matchLayer.setAttribute('id', 'matchLayer');
    svg.appendChild(matchLayer);
    svg.appendChild(hoverOutline);
    svg.appendChild(selectOutline);
    svg.appendChild(frame);

    /* ------------------------------------------------------------------ camera */
    var view = { k: 1, cx: W / 2, cy: H / 2, fit: 1, min: .2, max: 8 };
    var rw = 1, rh = 1;
    var hasInteracted = false;
    var anim = null;

    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

    function size() {
        rw = wrap.clientWidth || 1;
        rh = wrap.clientHeight || 1;
    }

    function chromeTop() {
        var wr = wrap.getBoundingClientRect();
        var bottom = 0;
        ['.masthead', '.search'].forEach(function (sel) {
            var el = document.querySelector(sel);
            if (!el) return;
            var r = el.getBoundingClientRect();
            if (r.height) bottom = Math.max(bottom, r.bottom - wr.top);
        });
        return Math.max(54, bottom + 12);
    }

    function computeFit() {
        size();
        var mobile = rw < 821;
        if (mobile) {
            view.fit = Math.max(rw / W, rh / H) * 1.02;
            view.min = view.fit * .96;
        } else {
            var left = 22, right = 22, top = chromeTop(), bottom = 40;
            var aw = Math.max(200, rw - left - right);
            var ah = Math.max(200, rh - top - bottom);
            view.fit = Math.min(aw / W, ah / H);
            view.min = view.fit * .92;
        }
        view.max = Math.max(7.5, view.fit * 8);
    }

    function apply() {
        view.k = clamp(view.k, view.min, view.max);
        var vw = rw / view.k, vh = rh / view.k;
        svg.setAttribute('viewBox', (view.cx - vw / 2) + ' ' + (view.cy - vh / 2) + ' ' + vw + ' ' + vh);
        svg.setAttribute('preserveAspectRatio', 'none');

        var atHome = view.k <= view.fit * 1.02 && !document.body.classList.contains('panel-open');
        colophon.classList.toggle('is-hidden', !atHome);
        var g = Math.pow(clamp((view.k - 1.4) / 2.2, 0, 1), 1.2);
        gridPath.style.opacity = (.1 + g * .48).toFixed(3);
        var sb = clamp((view.k - .78) / .55, 0, 1);
        subLayer.style.opacity = (.55 + .45 * sb).toFixed(3);
        positionLabels();
        if (performance.now() - lastLayout > 110) layoutLabels();
    }

    function fitView(instant) {
        computeFit();
        var left = 22, right = 22, top = chromeTop(), bottom = 40;
        var targetK, targetCx, targetCy;
        if (rw < 821) {
            targetK = view.fit;
            targetCx = W / 2 + 30;
            targetCy = H / 2 - 16;
        } else {
            var aw = rw - left - right, ah = rh - top - bottom;
            targetK = view.fit;
            var dx = left + aw / 2, dy = top + Math.min(ah, H * targetK) / 2;
            targetCx = W / 2 - (dx - rw / 2) / targetK;
            targetCy = H / 2 - (dy - rh / 2) / targetK;
        }
        if (instant || reduce) {
            view.k = targetK; view.cx = targetCx; view.cy = targetCy;
            clampView(); apply(); layoutLabels();
        } else {
            flyTo(targetCx, targetCy, targetK, 620);
        }
    }

    function clampView() {
        var vw = rw / view.k, vh = rh / view.k;
        var isPanel = document.body.classList.contains('panel-open');
        var extraX = 0, extraY = 0;
        if (isPanel) {
            if (rw < 821) extraY = panel.offsetHeight / view.k;
            else extraX = panel.offsetWidth / view.k;
        }
        var mx = (isPanel ? 80 : 0) + extraX;
        var my = (isPanel ? 80 : 0) + extraY;
        if (vw >= W) view.cx = W / 2;
        else view.cx = clamp(view.cx, vw / 2 - mx, W - vw / 2 + mx);
        if (vh >= H) {
            var slack = (vh - H) / 2 + 40 / view.k;
            view.cy = clamp(view.cy, H / 2 - slack, H / 2 + slack);
        } else {
            view.cy = clamp(view.cy, vh / 2 - my, H - vh / 2 + my);
        }
    }

    function flyTo(cx, cy, k, ms) {
        if (reduce) {
            view.cx = cx; view.cy = cy; view.k = k;
            clampView(); apply(); layoutLabels();
            return;
        }
        if (anim) cancelAnimationFrame(anim.raf);
        var start = { k: view.k, cx: view.cx, cy: view.cy };
        var t0 = performance.now();
        var dur = ms || 480;
        anim = { id: ++animSeq };
        function step(t) {
            var p = clamp((t - t0) / dur, 0, 1), e = ease(p);
            view.k = start.k + (k - start.k) * e;
            view.cx = start.cx + (cx - start.cx) * e;
            view.cy = start.cy + (cy - start.cy) * e;
            apply();
            if (p < 1) anim.raf = requestAnimationFrame(step);
            else { anim = null; clampView(); apply(); layoutLabels(); }
        }
        anim.raf = requestAnimationFrame(step);
    }
    var animSeq = 0;

    function zoomAt(mx, my, factor) {
        var wx = view.cx + (mx - rw / 2) / view.k;
        var wy = view.cy + (my - rh / 2) / view.k;
        var nk = clamp(view.k * factor, view.min, view.max);
        if (nk === view.k) return;
        view.k = nk;
        view.cx = wx - (mx - rw / 2) / nk;
        view.cy = wy - (my - rh / 2) / nk;
        clampView();
        apply();
    }

    /* ------------------------------------------------------------------ labels */
    var labels = [];
    var ctx2d = document.createElement('canvas').getContext('2d');
    var lastLayout = 0;

    function textWidth(t, weight, size, spacing) {
        ctx2d.font = weight + ' ' + size + 'px Inter, sans-serif';
        return ctx2d.measureText(t).width + (spacing || 0) * Math.max(0, t.length - 1);
    }

    function wrapWords(t, maxW, weight, size, spacing) {
        var words = t.split(' ');
        var lines = [], line = '';
        words.forEach(function (w) {
            var test = line ? line + ' ' + w : w;
            if (textWidth(test, weight, size, spacing) > maxW && line) {
                lines.push(line); line = w;
            } else line = test;
        });
        if (line) lines.push(line);
        return lines;
    }

    function makeLabels() {
        labels.forEach(function (l) { l.el.remove(); });
        labels = [];
        all.forEach(function (n) {
            var el = document.createElement('button');
            el.type = 'button';
            el.tabIndex = -1;
            el.className = 'lbl l' + n.level;
            el.setAttribute('data-id', n.id);
            el.setAttribute('aria-label', n.name + ', ' + labelFor(n));
            var w, h;
            if (n.level === 0) {
                var num = document.createElement('span');
                num.className = 'num';
                num.textContent = String(n.num).padStart(2, '0');
                var nm = document.createElement('span');
                nm.className = 'name';
                var lines = wrapWords(n.short.toUpperCase(), 152, 650, 12.5, 1.56);
                nm.innerHTML = lines.map(safe).join('<br>');
                el.appendChild(num); el.appendChild(nm);
                w = Math.max.apply(null, lines.map(function (l) { return textWidth(l, 650, 12.5, 1.56); })) + 12;
                h = 9 + 2 + lines.length * 14.8;
            } else {
                var nm2 = document.createElement('span');
                nm2.className = 'name';
                nm2.textContent = n.name;
                el.appendChild(nm2);
                var fs = n.level === 1 ? 10.5 : 9.5;
                w = textWidth(n.name, n.level === 1 ? 550 : 450, fs, 0) + 10;
                h = fs * 1.35 + 3;
            }
            el.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
            el.addEventListener('pointerenter', function (e) { setHover(n, e.clientX, e.clientY); });
            el.addEventListener('pointerleave', function () { clearHover(); });
            el.addEventListener('click', function (e) {
                e.stopPropagation();
                selectNode(n);
            });
            labelLayer.appendChild(el);
            labels.push({ node: n, el: el, w: w, h: h, level: n.level });
        });
        positionLabels();
    }

    function screenOf(wx, wy) {
        return {
            x: (wx - (view.cx - rw / (2 * view.k))) * view.k,
            y: (wy - (view.cy - rh / (2 * view.k))) * view.k
        };
    }

    function positionLabels() {
        for (var i = 0; i < labels.length; i++) {
            var l = labels[i];
            var p = screenOf(l.node.label[0], l.node.label[1]);
            l.px = p.x; l.py = p.y;
            l.el.style.transform = 'translate3d(' + p.x + 'px,' + p.y + 'px,0) translate(-50%,-50%)';
        }
    }

    function uiRects() {
        var wr = wrap.getBoundingClientRect();
        var out = [];
        ['.masthead', '.search', '.top-actions', '.legend', '.zoom'].forEach(function (sel) {
            var el = document.querySelector(sel);
            if (!el) return;
            var r = el.getBoundingClientRect();
            if (r.width && r.height) out.push({ x: r.left - wr.left, y: r.top - wr.top, w: r.width, h: r.height });
        });
        if (document.body.classList.contains('panel-open')) {
            var pr = panel.getBoundingClientRect();
            out.push({ x: pr.left - wr.left, y: pr.top - wr.top, w: pr.width, h: pr.height });
        }
        return out;
    }

    function layoutLabels() {
        lastLayout = performance.now();
        if (!labels.length) return;
        var block = uiRects();
        var placed = [];
        var list = labels.slice().sort(function (a, b) {
            if (a.level !== b.level) return a.level - b.level;
            return b.node.area - a.node.area;
        });
        for (var i = 0; i < list.length; i++) {
            var l = list[i];
            var n = l.node;
            var show = true;
            if (n.level === 0 && view.k > 2.95) show = false;
            if (n.level === 1 && view.k < 1.12) show = false;
            if (n.level === 2 && view.k < 2.55) show = false;
            if (show) {
                var x = l.px, y = l.py;
                var pad = 3;
                if (x < -l.w || x > rw + l.w || y < -l.h || y > rh + l.h) show = false;
                if (x - l.w / 2 < 3 || x + l.w / 2 > rw - 3 || y - l.h / 2 < 3 || y + l.h / 2 > rh - 3) show = false;
                var bx = x - l.w / 2 - pad, by = y - l.h / 2 - pad, bw = l.w + pad * 2, bh = l.h + pad * 2;
                if (show) {
                    for (var b = 0; b < block.length; b++) {
                        var q = block[b];
                        if (bx < q.x + q.w && bx + bw > q.x && by < q.y + q.h && by + bh > q.y) { show = false; break; }
                    }
                }
                if (show) {
                    for (var j = 0; j < placed.length; j++) {
                        var r = placed[j];
                        if (bx < r.x + r.w && bx + bw > r.x && by < r.y + r.h && by + bh > r.y) { show = false; break; }
                    }
                }
                if (show) placed.push({ x: bx, y: by, w: bw, h: bh });
                l.el.classList.toggle('on', show);
            } else {
                l.el.classList.remove('on');
            }
            if (n.level === 0) l.el.classList.toggle('fade', view.k > 2.35);
        }
    }

    /* ------------------------------------------------------------------ hover */
    var hovered = null;

    function levelAt(k) {
        return k < 1.36 ? 0 : k < 2.7 ? 1 : 2;
    }

    function nodeAt(lf) {
        var lvl = levelAt(view.k);
        if (lvl === 0) return lf.domainNode;
        if (lvl === 1) return lf.subNode;
        return lf;
    }

    function setHover(n, x, y) {
        if (!n) return clearHover();
        if (hovered === n) { moveTooltip(x, y); return; }
        hovered = n;
        hoverOutline.setAttribute('d', n.outline || n.d || '');
        hoverOutline.classList.add('on');
        var line = n.level === 2 ? n.gloss : n.blurb || '';
        if (n.level === 0 && line.length > 150) line = line.split('. ')[0] + '.';
        tooltip.innerHTML = '<span class="tt-name">' + safe(n.name) + '</span>' +
            '<span class="tt-meta">' + labelFor(n) + (n.level === 0 ? ' · ' + n.n_subs + ' subfields' : '') + '</span>' +
            '<span class="tt-line">' + safe(line) + '</span>';
        tooltip.classList.add('on');
        moveTooltip(x, y);
    }

    function moveTooltip(x, y) {
        if (!tooltip.classList.contains('on')) return;
        var pad = 14, tw = tooltip.offsetWidth, th = tooltip.offsetHeight;
        var left = x + pad, top = y + pad;
        if (left + tw > window.innerWidth - 8) left = x - tw - pad;
        if (top + th > window.innerHeight - 8) top = y - th - pad;
        tooltip.style.left = Math.max(8, left) + 'px';
        tooltip.style.top = Math.max(8, top) + 'px';
        tooltip.style.transform = 'none';
    }

    function clearHover() {
        hovered = null;
        hoverOutline.classList.remove('on');
        tooltip.classList.remove('on');
    }

    /* ------------------------------------------------------------------ selection */
    var selected = null;

    function focusNode(n, instant) {
        var b = n.bbox.slice();
        var bw = Math.max(n.level === 2 ? 140 : 76, b[2] - b[0]), bh = Math.max(n.level === 2 ? 140 : 76, b[3] - b[1]);
        var bcx = (b[0] + b[2]) / 2, bcy = (b[1] + b[3]) / 2;
        var mobile = rw < 821;
        var left = 20, right = 20, top = chromeTop() + 2, bottom = 26;
        if (document.body.classList.contains('panel-open')) {
            var pr = panel.getBoundingClientRect();
            if (mobile) bottom = pr.height + 12;
            else right = pr.width;
        }
        var aw = Math.max(160, rw - left - right);
        var ah = Math.max(120, rh - top - bottom);
        var kTarget = Math.min(aw / (bw + 30), ah / (bh + 30));
        var cap = n.level === 0 ? 2.8 : n.level === 1 ? 4.6 : 4.8;
        kTarget = clamp(kTarget, Math.min(view.fit * 1.05, cap), cap);
        if (n.level === 1) kTarget = Math.max(kTarget, rw < 821 ? 2.85 : 3.2);
        if (n.level === 2) kTarget = Math.max(kTarget, 4.2);
        var dx = left + aw / 2, dy = top + ah / 2;
        var cx = bcx - (dx - rw / 2) / kTarget;
        var cy = bcy - (dy - rh / 2) / kTarget;
        hasInteracted = true;
        if (instant || reduce) {
            view.k = kTarget; view.cx = cx; view.cy = cy;
            clampView(); apply(); layoutLabels();
        } else {
            flyTo(cx, cy, kTarget, 520);
        }
    }

    function selectNode(n, opts) {
        opts = opts || {};
        hideHint();
        selected = n;
        selectOutline.setAttribute('d', n.outline || n.d || '');
        selectOutline.classList.add('on');
        labels.forEach(function (l) { l.el.classList.toggle('sel', l.node === n); });
        clearHover();
        openPanel(n);
        if (opts.hash !== false) {
            try { history.replaceState(null, '', '#' + n.id); } catch (e) { }
        }
        live.textContent = labelFor(n) + ' selected: ' + n.name;
        focusNode(n, opts.instant);
        requestAnimationFrame(layoutLabels);
    }

    function deselect() {
        clearHover();
        selected = null;
        selectOutline.classList.remove('on');
        labels.forEach(function (l) { l.el.classList.remove('sel'); });
        document.body.classList.remove('panel-open');
        panel.setAttribute('aria-hidden', 'true');
        var tx = view.cx, ty = view.cy;
        clampView();
        var nx = view.cx, ny = view.cy;
        if (Math.abs(nx - tx) > 0.5 || Math.abs(ny - ty) > 0.5) flyTo(nx, ny, view.k, 300);
        else apply();
        setTimeout(layoutLabels, 380);
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
        try { wrap.focus({ preventScroll: true }); } catch (e) { }
        requestAnimationFrame(layoutLabels);
    }

    function openPanel(n) {
        var d = n.domainNode;
        var kicker, html;
        if (n.level === 0) {
            kicker = 'Field ' + String(n.num).padStart(2, '0') + ' of ' + COUNT.domains;
            html =
                '<p class="lead">' + safe(n.blurb) + '</p>' +
                '<div class="facts">' +
                '<div><dd>' + n.n_subs + '</dd><dt>Subfields</dt></div>' +
                '<div><dd>' + n.n_leaves + '</dd><dt>Specialisms</dt></div>' +
                '</div>' +
                '<p class="fit"><b>Good fit if</b>' + safe(n.fit) + '</p>' +
                '<h3>Questions this field asks</h3><ul class="qs">' +
                n.questions.map(function (q) { return '<li>' + safe(q) + '</li>'; }).join('') + '</ul>' +
                '<h3>Subfields</h3><div class="chips">' +
                n.subs.map(function (s) {
                    return '<button class="chip" data-node="' + s.id + '">' + safe(s.name) +
                        '<span class="n">' + s.n + '</span></button>';
                }).join('') + '</div>' +
                '<h3>Adjacent fields</h3><div class="relations">' +
                (n.neighbours || []).map(function (id) {
                    var x = nodes.get(id);
                    return x ? '<button data-node="' + x.id + '">' + safe(x.name) + '</button>' : '';
                }).join('') + '</div>' +
                '<p class="panel-note">Density is information: fields with more specialisms are drawn denser. Area is room to read, not importance.</p>';
        } else if (n.level === 1) {
            kicker = 'Subfield · ' + d.short;
            html =
                '<p class="lead">' + safe(n.blurb) + '</p>' +
                '<div class="facts"><div><dd>' + n.n + '</dd><dt>Specialisms</dt></div></div>' +
                '<p class="fit"><b>Good fit if</b>' + safe(n.fit) + '</p>' +
                '<h3>Questions this subfield asks</h3><ul class="qs">' +
                n.questions.map(function (q) { return '<li>' + safe(q) + '</li>'; }).join('') + '</ul>' +
                '<h3>Specialisms</h3><div class="chips">' +
                n.leaves.map(function (lf) {
                    return '<button class="chip" data-node="' + lf.id + '">' + safe(lf.name) + '</button>';
                }).join('') + '</div>' +
                '<h3>Part of</h3><div class="relations">' +
                '<button data-node="' + d.id + '">' + safe(d.name) + '</button>' +
                '</div>' +
                '<h3>Neighbouring subfields</h3><div class="relations">' +
                d.subs.filter(function (x) { return x !== n; }).map(function (x) {
                    return '<button data-node="' + x.id + '">' + safe(x.name) + '</button>';
                }).join('') + '</div>' +
                '<p class="panel-note">A navigational label, not a border. Many papers sit between two subfields.</p>';
        } else {
            kicker = 'Specialism · ' + n.subNode.name;
            html =
                '<p class="lead">' + safe(n.gloss) + '</p>' +
                '<p class="leaf-context">' + safe(n.subNode.blurb) + '</p>' +
                '<p class="fit"><b>Good fit if</b>' + safe(n.fit) + '</p>' +
                '<h3>Questions this specialism asks</h3><ul class="qs">' +
                n.questions.map(function (q) { return '<li>' + safe(q) + '</li>'; }).join('') + '</ul>' +
                '<h3>Where it sits</h3><div class="relations">' +
                '<button data-node="' + d.id + '">' + safe(d.name) + '</button>' +
                '<span>·</span><button data-node="' + n.sub + '">' + safe(n.subNode.name) + '</button>' +
                '</div>' +
                '<h3>Other specialisms here</h3><div class="chips">' +
                n.subNode.leaves.filter(function (x) { return x !== n; }).map(function (x) {
                    return '<button class="chip" data-node="' + x.id + '">' + safe(x.name) + '</button>';
                }).join('') + '</div>' +
                '<p class="panel-note">A specialism is a way into a subfield, not a required first step. Read the neighbours, then follow the questions.</p>';
        }
        panel.querySelector('.panel-kicker').textContent = kicker;
        panel.querySelector('.panel-head h2').textContent = n.name;
        panelBody.innerHTML = html;
        panelBody.scrollTop = 0;
        document.body.classList.add('panel-open');
        panel.setAttribute('aria-hidden', 'false');
        setTimeout(layoutLabels, 380);
        panelBody.querySelectorAll('[data-node]').forEach(function (b) {
            b.addEventListener('click', function () {
                var x = nodes.get(b.getAttribute('data-node'));
                if (x) selectNode(x);
            });
        });
    }

    /* ------------------------------------------------------------------ search */
    var matches = [];
    var activeIdx = -1;

    function scoreNode(n, q) {
        var name = norm(n.name), s = 0;
        if (name === q) s = 1200;
        else if (name.indexOf(q) === 0) s = 900;
        else if (new RegExp('\\b' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(name)) s = 700;
        else if (name.indexOf(q) !== -1) s = 500;
        (n.aka || []).forEach(function (a) {
            var x = norm(a);
            if (x === q) s = Math.max(s, 800);
            else if (x.indexOf(q) === 0) s = Math.max(s, 600);
            else if (x.indexOf(q) !== -1) s = Math.max(s, 380);
        });
        if ((n.gloss || '').toLowerCase().indexOf(q) !== -1) s = Math.max(s, 150);
        if (n.searchText.indexOf(q) !== -1) s = Math.max(s, 80);
        if (s) s += n.level === 0 ? 30 : n.level === 1 ? 15 : 0;
        return s;
    }

    function runSearch(q) {
        q = norm(q).trim();
        if (!q) return [];
        return entries.map(function (n) { return { n: n, s: scoreNode(n, q) }; })
            .filter(function (x) { return x.s > 0; })
            .sort(function (a, b) { return b.s - a.s || a.n.level - b.n.level || a.n.name.localeCompare(b.n.name); })
            .slice(0, 10).map(function (x) { return x.n; });
    }

    function drawMatches(list) {
        matchLayer.innerHTML = '';
        list.slice(0, 40).forEach(function (n) {
            var p = document.createElementNS(SVGNS, 'path');
            p.setAttribute('d', n.outline || n.d || '');
            matchLayer.appendChild(p);
        });
    }

    function renderResults(q, list) {
        activeIdx = -1;
        if (!q) {
            results.classList.remove('open');
            results.innerHTML = '';
            drawMatches([]);
            return;
        }
        var total = 0;
        entries.forEach(function (n) { if (scoreNode(n, norm(q).trim()) > 0) total++; });
        var html = '<div class="results-head">' + (total ? total + (total === 1 ? ' match' : ' matches') : 'Nothing found') + '</div>';
        if (!list.length) {
            html += '<div class="empty">No field, subfield, or specialism matches “' + safe(q) + '”. Try a broader word, or open the index.</div>';
        } else {
            html += list.map(function (n, i) {
                var path = n.level === 0 ? 'Field' : n.level === 1 ? n.domainNode.name :
                    n.domainNode.name + ' · ' + n.subNode.name;
                return '<button class="result" role="option" data-id="' + n.id + '" data-i="' + i + '">' +
                    '<span class="dot" style="background:' + n.domainNode.color + '"></span>' +
                    '<span class="txt"><span class="nm">' + highlight(n.name, q) + '</span>' +
                    '<span class="path">' + safe(path) + '</span></span>' +
                    '<span class="lvl">' + labelFor(n) + '</span></button>';
            }).join('');
        }
        results.innerHTML = html;
        results.classList.add('open');
        input.setAttribute('aria-expanded', 'true');
        drawMatches(list);
        results.querySelectorAll('.result').forEach(function (b) {
            b.addEventListener('click', function () {
                var n = nodes.get(b.getAttribute('data-id'));
                clearSearch();
                if (n) selectNode(n);
            });
        });
    }

    function highlight(text, q) {
        var i = norm(text).indexOf(norm(q));
        if (i < 0) return safe(text);
        return safe(text.slice(0, i)) + '<mark>' + safe(text.slice(i, i + q.length)) + '</mark>' + safe(text.slice(i + q.length));
    }

    function clearSearch() {
        input.value = '';
        search.classList.remove('has-value');
        results.classList.remove('open');
        results.innerHTML = '';
        input.setAttribute('aria-expanded', 'false');
        drawMatches([]);
    }

    var searchTimer = null;
    input.addEventListener('input', function () {
        clearTimeout(searchTimer);
        var q = input.value;
        search.classList.toggle('has-value', !!q);
        searchTimer = setTimeout(function () {
            matches = runSearch(q);
            renderResults(q, matches);
        }, 60);
    });

    input.addEventListener('keydown', function (e) {
        var opts = results.querySelectorAll('.result');
        if (e.key === 'Escape') {
            if (results.classList.contains('open')) { results.classList.remove('open'); e.stopPropagation(); }
            else if (input.value) { clearSearch(); e.stopPropagation(); }
            else {
                input.blur();
                if (document.body.classList.contains('panel-open')) deselect();
            }
            return;
        }
        if (!opts.length) return;
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            activeIdx = (activeIdx + 1) % opts.length;
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            activeIdx = (activeIdx - 1 + opts.length) % opts.length;
        } else if (e.key === 'Enter') {
            e.preventDefault();
            var pick = opts[activeIdx >= 0 ? activeIdx : 0];
            var n = nodes.get(pick.getAttribute('data-id'));
            clearSearch();
            if (n) selectNode(n);
            return;
        } else return;
        opts.forEach(function (o, i) { o.classList.toggle('active', i === activeIdx); });
        if (opts[activeIdx]) {
            input.setAttribute('aria-activedescendant', opts[activeIdx].id || '');
            opts[activeIdx].scrollIntoView({ block: 'nearest' });
        }
    });

    document.querySelector('.search .clear').addEventListener('click', function () {
        clearSearch();
        input.focus();
    });

    document.addEventListener('pointerdown', function (e) {
        if (!e.target.closest || !e.target.closest('.search')) {
            if (results.classList.contains('open')) {
                results.classList.remove('open');
                input.setAttribute('aria-expanded', 'false');
            }
        }
    });

    /* ------------------------------------------------------------------ index */
    var indexDialog = document.getElementById('indexDialog');
    var indexBody = document.getElementById('indexBody');
    var indexInput = document.getElementById('indexFilter');
    var indexCount = document.getElementById('indexCount');

    function renderIndex(q) {
        q = norm(q || '').trim();
        var total = 0;
        var html = '';
        A.domains.forEach(function (d) {
            var dHit = !q || norm(d.name + ' ' + d.short + ' ' + (d.aka || []).join(' ')).indexOf(q) !== -1;
            var subsHtml = '';
            var fieldCount = 0;
            d.subs.forEach(function (s) {
                var sHit = dHit || !q || norm(s.name + ' ' + (s.aka || []).join(' ')).indexOf(q) !== -1;
                var leaves = s.leaves.filter(function (lf) {
                    return dHit || sHit || !q || norm(lf.name + ' ' + (lf.aka || []).join(' ')).indexOf(q) !== -1;
                });
                if (!sHit && !leaves.length) return;
                if (dHit) leaves = s.leaves;
                fieldCount += leaves.length;
                subsHtml += '<div class="ix-sub"><button data-node="' + s.id + '">' + safe(s.name) + '</button>' +
                    '<div class="leaves">' + leaves.map(function (lf, i) {
                        return (i ? '<span class="dot">·</span>' : '') + '<button data-node="' + lf.id + '">' + safe(lf.name) + '</button>';
                    }).join('') + '</div></div>';
            });
            if (!subsHtml) return;
            total += fieldCount;
            html += '<div class="ix-field"><button class="ix-domain" data-node="' + d.id + '">' +
                '<span class="n">' + String(d.num).padStart(2, '0') + '</span>' +
                '<span class="nm">' + safe(d.name) + '</span>' +
                '<span class="c">' + d.n_subs + ' · ' + d.n_leaves + '</span></button>' + subsHtml + '</div>';
        });
        indexBody.innerHTML = html || '<p style="color:var(--muted);font-size:12px">Nothing matches that filter.</p>';
        indexCount.textContent = total + (total === 1 ? ' specialism' : ' specialisms');
        indexBody.querySelectorAll('[data-node]').forEach(function (b) {
            b.addEventListener('click', function () {
                var n = nodes.get(b.getAttribute('data-node'));
                if (!n) return;
                indexDialog.close();
                selectNode(n);
            });
        });
    }

    indexInput.addEventListener('input', function () { renderIndex(indexInput.value); });

    indexDialog.querySelectorAll('[data-close]').forEach(function (b) {
        b.addEventListener('click', function () { indexDialog.close(); });
    });
    indexDialog.addEventListener('click', function (e) {
        if (e.target === indexDialog) indexDialog.close();
    });

    function openIndex() {
        indexInput.value = '';
        renderIndex('');
        indexDialog.showModal();
        setTimeout(function () { indexInput.focus(); }, 30);
    }

    /* ------------------------------------------------------------------ dialogs */
    function wireDialog(id, opener) {
        var dlg = document.getElementById(id);
        opener.addEventListener('click', function () {
            dlg.showModal();
        });
        dlg.querySelectorAll('[data-close]').forEach(function (b) {
            b.addEventListener('click', function () { dlg.close(); });
        });
        dlg.addEventListener('click', function (e) {
            if (e.target === dlg) dlg.close();
        });
        return dlg;
    }
    wireDialog('helpDialog', document.getElementById('helpBtn'));
    document.getElementById('indexBtn').addEventListener('click', openIndex);

    document.querySelectorAll('[data-open-index]').forEach(function (b) {
        b.addEventListener('click', function () {
            var h = document.getElementById('helpDialog');
            if (h.open) h.close();
            openIndex();
        });
    });

    document.getElementById('helpSearch').addEventListener('click', function () {
        document.getElementById('helpDialog').close();
        input.focus();
    });

    /* ------------------------------------------------------------------ interaction */
    var pointers = new Map();
    var drag = null;
    var pinch = null;

    wrap.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button !== 0) return;
        wrap.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        hideHint();
        if (pointers.size === 1) {
            drag = { x: e.clientX, y: e.clientY, moved: false, cx: view.cx, cy: view.cy };
            wrap.classList.add('is-dragging');
        } else if (pointers.size === 2) {
            var pts = Array.from(pointers.values());
            pinch = {
                d: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
                k: view.k,
                cx: view.cx, cy: view.cy,
                mx: (pts[0].x + pts[1].x) / 2, my: (pts[0].y + pts[1].y) / 2
            };
            drag = null;
        }
    });

    wrap.addEventListener('pointermove', function (e) {
        if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.size === 2 && pinch) {
            var pts = Array.from(pointers.values());
            var dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
            var nk = clamp(pinch.k * (dist / Math.max(1, pinch.d)), view.min, view.max);
            var wr = wrap.getBoundingClientRect();
            var mx = (pts[0].x + pts[1].x) / 2 - wr.left, my = (pts[0].y + pts[1].y) / 2 - wr.top;
            var wx = pinch.cx + (pinch.mx - wr.left - rw / 2) / pinch.k;
            var wy = pinch.cy + (pinch.my - wr.top - rh / 2) / pinch.k;
            view.k = nk;
            view.cx = wx - (mx - rw / 2) / nk;
            view.cy = wy - (my - rh / 2) / nk;
            hasInteracted = true;
            clampView(); apply();
            return;
        }
        if (drag && pointers.size === 1) {
            var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
            if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
            if (drag.moved) {
                view.cx = drag.cx - dx / view.k;
                view.cy = drag.cy - dy / view.k;
                hasInteracted = true;
                clearHover();
                clampView(); apply();
            }
            return;
        }
        if (e.pointerType === 'mouse' && !drag) {
            var t = e.target;
            var lbl = t && t.closest ? t.closest('.lbl') : null;
            if (lbl) {
                var ln = nodes.get(lbl.getAttribute('data-id'));
                if (ln) setHover(ln, e.clientX, e.clientY);
                return;
            }
            var lot = t && t.closest ? t.closest('.lot') : null;
            if (lot) {
                var lf = nodes.get(lot.getAttribute('data-id'));
                if (lf) setHover(nodeAt(lf), e.clientX, e.clientY);
            } else clearHover();
        }
    });

    function endPointer(e) {
        var wasDrag = drag && drag.moved;
        pointers.delete(e.pointerId);
        if (pointers.size < 2) pinch = null;
        if (pointers.size === 1) {
            var p = Array.from(pointers.values())[0];
            drag = { x: p.x, y: p.y, moved: false, cx: view.cx, cy: view.cy };
            return;
        }
        if (pointers.size === 0) {
            wrap.classList.remove('is-dragging');
            if (drag && !drag.moved && !wasDrag && e.type === 'pointerup') {
                var el = document.elementFromPoint(e.clientX, e.clientY);
                var lot = el && el.closest ? el.closest('.lot') : null;
                if (lot) {
                    var lf = nodes.get(lot.getAttribute('data-id'));
                    if (lf) selectNode(nodeAt(lf));
                } else if (el && el.closest && el.closest('.lbl')) {
                    /* handled by label */
                } else if (Math.abs(e.clientX - drag.x) < 5) {
                    deselect();
                }
            }
            drag = null;
        }
    }
    wrap.addEventListener('pointerup', endPointer);
    wrap.addEventListener('pointercancel', function (e) {
        pointers.delete(e.pointerId);
        drag = null; pinch = null;
        wrap.classList.remove('is-dragging');
    });
    wrap.addEventListener('pointerleave', function () { if (!drag) clearHover(); });

    wrap.addEventListener('wheel', function (e) {
        e.preventDefault();
        hideHint();
        var wr = wrap.getBoundingClientRect();
        var factor = Math.exp(-e.deltaY * 0.00135);
        zoomAt(e.clientX - wr.left, e.clientY - wr.top, factor);
        hasInteracted = true;
    }, { passive: false });

    wrap.addEventListener('dblclick', function (e) {
        if (e.target.closest && e.target.closest('.lbl')) return;
        var wr = wrap.getBoundingClientRect();
        zoomAt(e.clientX - wr.left, e.clientY - wr.top, 1.7);
        hasInteracted = true;
    });

    document.getElementById('zoomIn').addEventListener('click', function () {
        zoomAt(rw / 2, rh / 2, 1.5); hasInteracted = true;
    });
    document.getElementById('zoomOut').addEventListener('click', function () {
        zoomAt(rw / 2, rh / 2, 1 / 1.5); hasInteracted = true;
    });
    document.getElementById('zoomFit').addEventListener('click', function () {
        hasInteracted = false;
        fitView(false);
    });

    document.getElementById('homeBtn').addEventListener('click', function () {
        clearHover();
        clearSearch();
        if (document.activeElement === input) input.blur();
        if (document.body.classList.contains('panel-open') || selected) deselect();
        hasInteracted = false;
        fitView(false);
    });

    var fullBtn = document.getElementById('fullBtn');
    if (!document.documentElement.requestFullscreen) fullBtn.style.display = 'none';
    fullBtn.addEventListener('click', function () {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(function () { });
        } else document.exitFullscreen();
    });

    /* panel controls */
    document.getElementById('panelClose').addEventListener('click', deselect);
    document.getElementById('copyLink').addEventListener('click', function () {
        if (!selected) return;
        var btn = this;
        var url = location.href;
        function done(t) {
            btn.textContent = t;
            setTimeout(function () { btn.innerHTML = copyIcon + 'Copy link'; }, 1500);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(function () { done('Copied'); }, function () { done('Press Ctrl+C'); });
        } else done('Press Ctrl+C');
    });
    var copyIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
    document.getElementById('copyLink').innerHTML = copyIcon + 'Copy link';
    document.getElementById('zoomTo').addEventListener('click', function () {
        if (selected) focusNode(selected);
    });

    /* ------------------------------------------------------------------ keyboard */
    document.addEventListener('keydown', function (e) {
        if (e.target.matches('input, textarea, select')) return;
        if (e.key === 'Escape') {
            if (document.activeElement === input) return;
            if (panel.classList.contains('open') || document.body.classList.contains('panel-open')) deselect();
        }
    });

    wrap.addEventListener('keydown', function (e) {
        var step = 90;
        if (e.key === 'ArrowLeft') { view.cx -= step / view.k; }
        else if (e.key === 'ArrowRight') { view.cx += step / view.k; }
        else if (e.key === 'ArrowUp') { view.cy -= step / view.k; }
        else if (e.key === 'ArrowDown') { view.cy += step / view.k; }
        else if (e.key === '+' || e.key === '=') { zoomAt(rw / 2, rh / 2, 1.3); }
        else if (e.key === '-' || e.key === '_') { zoomAt(rw / 2, rh / 2, 1 / 1.3); }
        else if (e.key === '0') { fitView(false); return; }
        else return;
        e.preventDefault();
        clampView(); apply();
    });

    /* ------------------------------------------------------------------ hint / init */
    var hintTimer = null;
    function showHint() {
        if (reduce || window.innerWidth < 560) return;
        hint.innerHTML = '<b>Scroll</b> to zoom <span class="sep">·</span> <b>Drag</b> to pan <span class="sep">·</span> <b>Click</b> a region to read it';
        hint.classList.add('show');
        hintTimer = setTimeout(hideHint, 9000);
    }
    function hideHint() {
        clearTimeout(hintTimer);
        hint.classList.remove('show');
    }

    function onResize() {
        var oldFit = view.fit;
        computeFit();
        if (!hasInteracted) fitView(true);
        else {
            view.k = clamp(view.k, view.min, view.max);
            clampView(); apply(); layoutLabels();
        }
    }
    if (window.ResizeObserver) new ResizeObserver(onResize).observe(wrap);
    window.addEventListener('resize', onResize);

    function boot() {
        size();
        computeFit();
        fitView(true);
        buildLabelsAndStart();
    }

    function buildLabelsAndStart() {
        makeLabels();
        layoutLabels();
        document.body.classList.add('ready');
        var h = '';
        try { h = decodeURIComponent((location.hash || '').replace(/^#/, '')); } catch (err) { h = ''; }
        if (h && nodes.has(h)) {
            selectNode(nodes.get(h), { instant: true });
            hideHint();
        } else {
            setTimeout(showHint, 900);
        }
        setTimeout(function () { layoutLabels(); }, 250);
    }

    if (document.fonts && document.fonts.ready) {
        Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 900); })])
            .then(boot);
    } else boot();

    window.addEventListener('hashchange', function () {
        var h = '';
        try { h = decodeURIComponent((location.hash || '').replace(/^#/, '')); } catch (err) { h = ''; }
        if (h && nodes.has(h)) {
            if (!selected || selected.id !== h) selectNode(nodes.get(h), { instant: true });
        } else if (selected) deselect();
    });

    /* stats */
    document.getElementById('statLine').innerHTML =
        '<b>' + COUNT.domains + '</b> fields · <b>' + COUNT.subs + '</b> subfields · <b>' + COUNT.leaves + '</b> specialisms';
})();
