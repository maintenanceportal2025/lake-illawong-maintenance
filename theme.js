/**
 * Theme V1.0.0 - Shared colour schemes for Lake Illawong pages.
 * LAST UPDATED: 26 December 2026
 *
 * Deploy as theme.js (no version in the filename), beside the pages.
 * Status: TRIAL. The default scheme matches Unified Design System v2.4.
 *
 * USAGE
 *   In <head>:  <script src="theme.js"></script>
 *   In CSS:     var(--theme-bg-1, #1e40af)  var(--theme-bg-2, #1e3a8a)  var(--theme-link, #bfdbfe)
 *   Switch:     <div id="themePicker"></div>, then Theme.picker('themePicker')
 *
 * To change or add a scheme, edit SCHEMES only.
 * The choice is remembered on each device (localStorage 'lakeIllawongTheme'), per web address.
 * Priority and status colours are deliberately not themed.
 */
(function (global) {
    'use strict';

    var SCHEMES = {
        classic: { name: 'Classic Blue', bg1: '#1e40af', bg2: '#1e3a8a', link: '#bfdbfe' },
        water:   { name: 'Lake Water',   bg1: '#0b4f6c', bg2: '#083b52', link: '#b8e6ee' },
        sunset:  { name: 'Sunset',       bg1: '#7a3b4f', bg2: '#5a2a3b', link: '#ffd9c2' },
        night:   { name: 'Night',        bg1: '#0f2942', bg2: '#071a2e', link: '#8fd8e6' }
    };
    var DEFAULT = 'classic';
    var KEY = 'lakeIllawongTheme';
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
        box.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;';
        Object.keys(SCHEMES).forEach(function (id) {
            var s = SCHEMES[id], b = document.createElement('button');
            b.type = 'button';
            b.setAttribute('data-theme', id);
            b.style.cssText = 'min-height:44px;padding:8px 14px;border:2px solid;border-radius:2px;color:#fff;font:600 0.9rem inherit;font-family:inherit;cursor:pointer;background:linear-gradient(135deg,' + s.bg1 + ',' + s.bg2 + ');';
            b.appendChild(document.createElement('span'));
            b.appendChild(document.createTextNode(s.name));
            b.addEventListener('click', function () { set(id); });
            box.appendChild(b);
        });
        pickers.push(box);
        apply(chosen);
    }

    // The sign-in box (VerificationModal) follows the scheme without editing that shared file.
    var css = document.createElement('style');
    css.textContent = 'html #vmModal{background:linear-gradient(90deg,var(--theme-bg-1,#1e40af) 0%,var(--theme-bg-2,#1e3a8a) 100%);}';
    document.head.appendChild(css);

    apply(stored());
    // Re-read after Back, or after a change in another tab
    global.addEventListener('pageshow', function () { apply(stored()); });
    global.addEventListener('storage', function (e) { if (e.key === KEY) apply(stored()); });

    global.Theme = { picker: picker, set: set, current: function () { return chosen; }, version: '1.0.0' };
})(window);
