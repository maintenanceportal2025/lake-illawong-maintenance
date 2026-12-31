/* Portal-only V1 theme, based on existing theme.js. Opt-in HTML root required. */
(function (global) {
    'use strict';
    if (!['hub','resident','operations','zonerep'].includes(document.documentElement.getAttribute('data-lake-page'))) return;

    var SCHEMES = {
        harbour: { name: 'Harbour Blue', bg1: '#234c75', bg2: '#142e4c', link: '#c0def5' },
        classic: { name: 'Classic Blue', bg1: '#1e40af', bg2: '#1e3a8a', link: '#bfdbfe' },
        water:   { name: 'Lake Water',   bg1: '#0b4f6c', bg2: '#083b52', link: '#b8e6ee' },
        sunset:  { name: 'Sunset',       bg1: '#7a3b4f', bg2: '#5a2a3b', link: '#ffd9c2' },
        night:   { name: 'Night',        bg1: '#0f2942', bg2: '#071a2e', link: '#8fd8e6' }
    };
    var DEFAULT = 'harbour';
    var KEY = 'lakeIllawongPortalThemeV1';
    var chosen = DEFAULT;
    var pickers = [];

    function stored() {
        try {
            var v = global.localStorage.getItem(KEY);
            return SCHEMES.hasOwnProperty(v) ? v : DEFAULT;
        } catch (e) { return chosen; }
    }

    function apply(id) {
        chosen = id;
        var s = SCHEMES[id], root = document.documentElement.style;
        root.setProperty('--theme-bg-1', s.bg1);
        root.setProperty('--theme-bg-2', s.bg2);
        root.setProperty('--theme-link', s.link);
        pickers.forEach(function (box) {
            Array.prototype.forEach.call(box.querySelectorAll('button'), function (b) {
                var on = b.getAttribute('data-theme') === id;
                b.setAttribute('aria-pressed', on ? 'true' : 'false');
                b.style.borderColor = on ? '#ffffff' : 'rgba(255,255,255,0.25)';
                b.firstChild.textContent = on ? '\u2713 ' : '';
            });
        });
    }

    function set(id) {
        if (!SCHEMES.hasOwnProperty(id)) return;
        try { global.localStorage.setItem(KEY, id); } catch (e) {}
        apply(id);
    }

    function picker(elementId) {
        var box = document.getElementById(elementId);
        if (!box) return;
        box.setAttribute('role', 'group');
        box.setAttribute('aria-label', 'Colour scheme');
        if (pickers.includes(box)) return;
        var label = document.createElement('div');
        label.className = 'theme-label';
        label.textContent = 'Portal colour scheme';
        box.appendChild(label);
        Object.keys(SCHEMES).forEach(function (id) {
            var s = SCHEMES[id], b = document.createElement('button');
            b.type = 'button';
            b.setAttribute('data-theme', id);
            b.style.background = 'linear-gradient(135deg,' + s.bg1 + ',' + s.bg2 + ')';
            b.appendChild(document.createElement('span'));
            b.appendChild(document.createTextNode(s.name));
            b.addEventListener('click', function () { set(id); });
            box.appendChild(b);
        });
        pickers.push(box);
        apply(chosen);
    }


    apply(stored());
    // Re-read after Back, or after a change in another tab
    global.addEventListener('pageshow', function () { apply(stored()); });
    global.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) apply(stored()); });

    global.Theme = { picker: picker, set: set, current: function () { return chosen; }, version: '1.0.0' };
})(window);
