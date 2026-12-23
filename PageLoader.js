/**
 * PageLoader V1.0.5 - Full-screen loading cover with a themed lake picture and a visible checklist.
 * LAST UPDATED: December 2026
 *
 * Deployed as PageLoader.js (no version in the filename), shared by any page that loads data.
 *
 * VERSION HISTORY:
 * - V1.0.5 (Dec 2026): Leaving transition is now a blur dissolve (the picture and words melt away
 *   and the page comes into focus), replacing the wave lift. No page changes needed.
 * - V1.0.4 (Dec 2026): Leaving transition is now the screen lifting like a blind with a wave along
 *   its bottom edge, replacing the fade. No page changes needed.
 * - V1.0.3 (Dec 2026): Slower, smoother fade into the page (1.2 seconds, was 0.6). No other change.
 * - V1.0.2 (Dec 2026): When loading ends, shows "Loading finished" briefly, then fades into the
 *   page instead of switching suddenly. No page changes needed.
 * - V1.0.1 (Dec 2026): Background now matches the Noticeboard loader (95% white), so the page
 *   outline shows faintly behind. No other change.
 * - V1.0.0 (Dec 2026): Initial release. Themes: 'boat' (the Noticeboard / Facilities Booking
 *   sailboat, unchanged) and 'jetty' (maintenance).
 *
 * USAGE (first thing inside <body>):
 *   PageLoader.start({ title, theme, backUrl, steps: [{ id, loading, done }] });
 *   PageLoader.active(id)   PageLoader.done(id)   PageLoader.note(text)
 *   PageLoader.fail(id, text, { retry: fn, skipLabel: text, skip: fn })
 *   PageLoader.finish()     PageLoader.remove()
 * An unknown theme shows the sailboat. Calls made after the cover has gone do nothing.
 *
 * CONSUMERS: MaintenanceModule
 */
(function (global) {
    'use strict';

    var START_LIMIT_MS = 20000;   // nothing started by now: offer a way out
    var HOLD_MS = 900;            // how long "Loading finished" stays up
    var DISSOLVE_MS = 1800;       // blur dissolve into the page

    var CSS =
        '.pl-cover{position:fixed;inset:0;z-index:3000;background:rgba(255,255,255,0.95);display:flex;flex-direction:column;align-items:center;overflow-y:auto;padding:20px;touch-action:pan-y;overscroll-behavior:contain;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;}' +
        '.pl-box{margin:auto;display:flex;flex-direction:column;align-items:center;text-align:center;}' +
        'html.pl-lock,html.pl-lock body{overflow:hidden;}' +
        '.pl-art{width:168px;height:116px;margin-bottom:14px;overflow:visible;}' +
        '.pl-title{font-size:1.2rem;font-weight:600;color:#1e3a8a;margin:0 0 10px;}' +
        '.pl-steps{list-style:none;margin:0;padding:0;text-align:left;}' +
        '.pl-steps li{font-size:1rem;font-weight:500;line-height:2;color:#64748b;}' +
        '.pl-steps li:before{content:"\\25CB";display:inline-block;width:1.6em;}' +
        '.pl-steps li.on{color:#1e293b;}.pl-steps li.on:before{content:"\\25CF";color:#1e40af;animation:plPulse 1s ease-in-out infinite alternate;}' +
        '.pl-steps li.ok{color:#1e293b;}.pl-steps li.ok:before{content:"\\2713";color:#166534;}' +
        '.pl-steps li.bad{color:#dc2626;}.pl-steps li.bad:before{content:"\\2715";}' +
        '.pl-note{min-height:1.5em;margin:8px 0;font-size:0.9rem;color:#64748b;}' +
        '.pl-note.pl-finished{font-size:1rem;font-weight:600;color:#166534;}' +
        '.pl-cover.pl-dissolve{animation:plFocus ' + DISSOLVE_MS + 'ms ease-in-out forwards;}' +
        '.pl-cover.pl-dissolve .pl-box{animation:plMelt ' + DISSOLVE_MS + 'ms ease-in forwards;}' +
        '@keyframes plFocus{0%{background:rgba(255,255,255,.95);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px)}55%{background:rgba(255,255,255,.2);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}100%{background:rgba(255,255,255,0);-webkit-backdrop-filter:blur(0);backdrop-filter:blur(0)}}' +
        '@keyframes plMelt{0%{opacity:1;filter:blur(0)}55%,100%{opacity:0;filter:blur(14px)}}' +
        '.pl-buttons{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;}' +
        '.pl-btn{min-height:44px;padding:10px 18px;border-radius:2px;border:1px solid #cbd5e1;background:#fff;color:#1e293b;font:600 0.9rem inherit;font-family:inherit;cursor:pointer;}' +
        '.pl-btn.primary{background:#1e40af;border-color:#1e40af;color:#fff;}' +
        '.pl-sun{transform-box:fill-box;transform-origin:center;animation:plSun 3s ease-in-out infinite;}' +
        '.pl-boat{transform-box:fill-box;transform-origin:50% 90%;animation:plBoat 3.2s ease-in-out infinite;}' +
        '.pl-arm{transform-origin:78px 40px;animation:plHammer 0.8s ease-in infinite alternate;}' +
        '.pl-wave-back{animation:plWave 5.5s linear infinite;}' +
        '.pl-wave-front{animation:plWave 3.4s linear infinite reverse;}' +
        '@keyframes plSun{0%,100%{transform:scale(1);opacity:.95}50%{transform:scale(1.12);opacity:1}}' +
        '@keyframes plBoat{0%,100%{transform:translateY(1px) rotate(-4deg)}50%{transform:translateY(-3px) rotate(4deg)}}' +
        '@keyframes plHammer{from{transform:rotate(-48deg)}to{transform:rotate(22deg)}}' +
        '@keyframes plWave{from{transform:translateX(0)}to{transform:translateX(-80px)}}' +
        '@keyframes plPulse{to{opacity:.3}}' +
        '@media (prefers-reduced-motion:reduce){.pl-cover.pl-dissolve{animation:none!important;}.pl-cover *,.pl-cover li:before{animation:none!important;}}';

    var BACK_WAVE = '<path class="pl-wave-back" d="M0 72 Q20 62 40 72 T80 72 T120 72 T160 72 T200 72 T240 72 T280 72 T320 72 V110 H0 Z" fill="#93c5fd" opacity="0.75"/>';
    var FRONT_WAVE = '<path class="pl-wave-front" d="M0 82 Q20 72 40 82 T80 82 T120 82 T160 82 T200 82 T240 82 T280 82 T320 82 V110 H0 Z" fill="#667eea" opacity="0.85"/>';
    var SUN = '<circle class="pl-sun" cx="125" cy="28" r="11" fill="#f6bf26"/>';

    var THEMES = {
        boat:
            '<g class="pl-boat">' +
            '<path d="M78 22 V62 H50 Z" fill="#667eea"/><path d="M82 30 V62 H104 Z" fill="#1e40af"/>' +
            '<rect x="79" y="18" width="2" height="46" fill="#475569"/><path d="M46 64 H112 L102 76 H56 Z" fill="#1e3a8a"/>' +
            '</g>',
        jetty:
            '<g fill="#8b5a2b"><rect x="28" y="66" width="104" height="7"/><rect x="38" y="73" width="6" height="30"/><rect x="77" y="73" width="6" height="30"/><rect x="116" y="73" width="6" height="30"/></g>' +
            '<g stroke="#1e3a8a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M62 64 L68 53 L60 40 M68 53 L82 64 M60 40 L78 40"/></g>' +
            '<circle cx="62" cy="27" r="8" fill="#1e3a8a"/><path d="M53 25 A9 9 0 0 1 71 25 Z" fill="#f6bf26"/>' +
            '<g class="pl-arm"><path d="M78 40 L96 48" stroke="#1e3a8a" stroke-width="5" stroke-linecap="round"/>' +
            '<path d="M95 48 L104 60" stroke="#8b5a2b" stroke-width="3"/><rect x="97" y="57" width="15" height="8" fill="#475569" transform="rotate(-35 104 61)"/></g>'
    };

    var cover = null, opts = null, startTimer = null;

    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text) e.textContent = text;
        return e;
    }
    function part(sel) { return cover ? cover.querySelector(sel) : null; }
    function step(id) {
        var s = null;
        if (opts) opts.steps.forEach(function (x) { if (x.id === id) s = x; });
        return s;
    }
    function setStep(id, cls, text) {
        var li = part('[data-step="' + id + '"]');
        if (li) { li.className = cls; li.textContent = text; }
    }
    function button(label, primary, fn) {
        var b = el('button', 'pl-btn' + (primary ? ' primary' : ''), label);
        b.type = 'button';
        b.onclick = fn;
        return b;
    }
    function buttons(list) {
        var box = part('.pl-buttons');
        if (!box) return;
        box.innerHTML = '';
        list.forEach(function (b) { box.appendChild(b); });
    }
    function backButton() {
        return button('Back to Portal', false, function () { global.location.href = opts.backUrl; });
    }
    function note(text) {
        var n = part('.pl-note');
        if (!n) return;
        n.textContent = text || '';
        // A slow load always has a way out
        if (text && opts.backUrl && !part('.pl-buttons').firstChild) buttons([backButton()]);
    }

    function remove() {
        clearTimeout(startTimer);
        if (cover && cover.parentNode) cover.parentNode.removeChild(cover);
        cover = null;
        document.documentElement.classList.remove('pl-lock');
    }

    function start(options) {
        remove();
        opts = options;
        if (!document.getElementById('pl-style')) {
            var style = el('style');
            style.id = 'pl-style';
            style.textContent = CSS;
            document.head.appendChild(style);
        }
        cover = el('div', 'pl-cover');
        cover.setAttribute('role', 'status');
        cover.setAttribute('aria-live', 'polite');
        cover.innerHTML =
            '<div class="pl-box"><svg class="pl-art" viewBox="0 0 160 110" aria-hidden="true" focusable="false">' +
            '<defs><clipPath id="plClip"><rect x="0" y="0" width="160" height="110"/></clipPath></defs>' + SUN +
            '<g clip-path="url(#plClip)">' + BACK_WAVE + (THEMES[opts.theme] || THEMES.boat) + FRONT_WAVE + '</g></svg>' +
            '<div class="pl-title"></div><ul class="pl-steps"></ul><div class="pl-note"></div><div class="pl-buttons"></div></div>';
        cover.querySelector('.pl-title').textContent = opts.title || '';
        opts.steps.forEach(function (s) {
            var li = el('li', '', s.loading);
            li.setAttribute('data-step', s.id);
            cover.querySelector('.pl-steps').appendChild(li);
        });
        document.body.appendChild(cover);
        document.documentElement.classList.add('pl-lock');

        startTimer = setTimeout(function () {
            note('This page has not started.');
            var list = [button('Try again', true, function () { global.location.reload(); })];
            if (opts.backUrl) list.push(backButton());
            buttons(list);
        }, START_LIMIT_MS);
    }

    global.PageLoader = {
        VERSION: '1.0.5',
        start: start,
        active: function (id) {
            var s = step(id);
            if (!s || !cover) return;
            clearTimeout(startTimer);
            note('');
            buttons([]);
            setStep(id, 'on', s.loading);
        },
        done: function (id) {
            var s = step(id);
            if (!s || !cover) return;
            note('');
            buttons([]);
            setStep(id, 'ok', s.done);
        },
        note: note,
        fail: function (id, text, actions) {
            if (!cover) return;
            clearTimeout(startTimer);
            actions = actions || {};
            setStep(id, 'bad', text);
            part('.pl-note').textContent = '';
            var list = [];
            if (actions.retry) list.push(button('Try again', true, actions.retry));
            if (actions.skip) list.push(button(actions.skipLabel || 'Continue', false, actions.skip));
            if (opts.backUrl) list.push(backButton());
            buttons(list);
        },
        // Say it has finished, then blur-dissolve into the page
        finish: function () {
            clearTimeout(startTimer);
            var mine = cover;
            if (!mine) return;
            var n = part('.pl-note');
            n.textContent = 'Loading finished';
            n.className = 'pl-note pl-finished';
            buttons([]);
            setTimeout(function () {
                if (cover !== mine) return;
                mine.classList.add('pl-dissolve');
                setTimeout(function () { if (cover === mine) remove(); }, DISSOLVE_MS);
            }, HOLD_MS);
        },
        remove: remove
    };
})(window);
