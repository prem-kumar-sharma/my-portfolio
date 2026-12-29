/* Prem Kumar Sharma, portfolio. Plain JavaScript, no libraries.
   The page is fully readable without this file. */
(function () {
    'use strict';
    var $ = function (s, c) { return (c || document).querySelector(s); };
    var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
    var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };

    $('#year').textContent = new Date().getFullYear();

    /* Header, active link, floating button, route map: one scroll handler */
    var nav = $('#nav'), links = $$('.nav__links a'), pill = $('#float-cta');
    var sections = links.map(function (a) { return $(a.getAttribute('href')); });
    var quiet = ['#top', '#mentor', '#contact', '.footer'].map(function (s) { return $(s); });

    var map = $('#map'), chapters = $$('.chapter'), stops = $$('.stop', map), walker = $('#walker');
    var legs = $$('mask path', map), move4 = $('#move4'), move5 = $('#move5');
    var len4 = move4.getTotalLength(), len5 = move5.getTotalLength();
    var wide = matchMedia('(min-width: 821px)');
    var shown = -1;

    // Progress runs from 1 (chapter one) to 5 (chapter five).
    function progress(vh) {
        if (!wide.matches) {
            var m = map.getBoundingClientRect();
            return 1 + 4 * clamp((vh * 0.75 - m.top) / (m.height * 0.8));
        }
        var p = 1;
        chapters.forEach(function (c, i) {
            if (i) p += clamp((vh * 0.95 - c.getBoundingClientRect().top) / (vh * 0.6));
        });
        return p;
    }
    function drawMap(p) {
        if (Math.abs(p - shown) < 0.002) return;
        shown = p;
        legs.forEach(function (path) {
            path.style.strokeDashoffset = 1.02 * (1 - clamp(p - (+path.getAttribute('data-leg') - 1)));
        });
        stops.forEach(function (s) { s.classList.toggle('is-on', p >= +s.getAttribute('data-stop') - 0.08); });
        var pt = p > 4 ? move5.getPointAtLength(len5 * clamp(p - 4)) : move4.getPointAtLength(len4 * clamp(p - 3));
        walker.setAttribute('transform', 'translate(' + pt.x + ' ' + pt.y + ')');
    }

    var ticking = false;
    function onScroll() {
        ticking = false;
        var vh = innerHeight;
        nav.classList.toggle('is-scrolled', scrollY > 30);
        var on = -1;
        sections.forEach(function (s, i) { if (s.getBoundingClientRect().top < vh * 0.45) on = i; });
        links.forEach(function (a, i) { a.classList.toggle('is-active', i === on); });
        pill.classList.toggle('is-visible', !quiet.some(function (el) {
            var r = el.getBoundingClientRect();
            return r.top < vh * 0.95 && r.bottom > vh * 0.05;
        }));
        drawMap(reduced ? 5 : progress(vh));
    }
    function request() { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }
    addEventListener('scroll', request, { passive: true });
    addEventListener('resize', request);
    onScroll();

    /* Mobile menu */
    var menu = $('#menu'), menuBtn = $('#menu-btn');
    function setMenu(open) {
        menu.hidden = !open;
        menuBtn.setAttribute('aria-expanded', String(open));
        menuBtn.textContent = open ? 'Close' : 'Menu';
        document.body.style.overflow = open ? 'hidden' : '';
    }
    menuBtn.addEventListener('click', function () { setMenu(menu.hidden); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    addEventListener('resize', function () { if (innerWidth > 1080 && !menu.hidden) setMenu(false); });

    /* Experience rows */
    $$('.job__row').forEach(function (row) {
        row.addEventListener('click', function () {
            row.setAttribute('aria-expanded', String(row.parentElement.classList.toggle('is-open')));
        });
    });

    /* Photo and anime switch */
    var meImg = $('#me-img'), meBtn = $('#me-btn');
    meBtn.addEventListener('click', function () {
        var anime = meImg.classList.toggle('is-anime');
        meImg.src = anime ? 'img/prem-wave.webp' : 'MYPIC.webp';
        meImg.alt = anime ? 'Anime illustration of Prem waving' : 'Photo of Prem at his laptop';
        meBtn.textContent = anime ? 'Show real me' : 'Show anime me';
        meBtn.setAttribute('aria-pressed', String(anime));
    });

    /* YouTube: load the player only when asked */
    $$('.video').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var title = $('.video__title', btn).textContent;
            var box = document.createElement('div');
            box.className = 'video';
            var thumb = document.createElement('div');
            thumb.className = 'video__thumb';
            var frame = document.createElement('iframe');
            frame.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(btn.getAttribute('data-yt')) + '?autoplay=1&rel=0';
            frame.title = title;
            frame.allow = 'autoplay; encrypted-media; picture-in-picture';
            frame.allowFullscreen = true;
            var t = document.createElement('span');
            t.className = 'video__title';
            t.textContent = title;
            thumb.appendChild(frame);
            box.appendChild(thumb);
            box.appendChild(t);
            btn.replaceWith(box);
        });
    });
    var tabs = $$('.tabs button');
    tabs.forEach(function (tab, i) {
        tab.addEventListener('click', function () {
            tabs.forEach(function (t) {
                t.setAttribute('aria-selected', String(t === tab));
                document.getElementById(t.getAttribute('aria-controls')).hidden = t !== tab;
            });
        });
        tab.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { var n = tabs[1 - i]; n.focus(); n.click(); }
        });
    });

    /* Certificates */
    var box = $('#lightbox'), boxImg = $('#lightbox-img');
    $$('.cert').forEach(function (c) {
        c.addEventListener('click', function () {
            boxImg.src = c.getAttribute('data-full');
            boxImg.alt = $('strong', c).textContent + ' certificate';
            box.showModal();
        });
    });
    $('#lightbox-close').addEventListener('click', function () { box.close(); });
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });

    /* Copy email */
    var mail = $('#copy-email'), state = $('.email__state', mail), timer;
    mail.addEventListener('click', function () {
        var address = mail.getAttribute('data-email');
        var fallback = function () { location.href = 'mailto:' + address; };
        if (!navigator.clipboard) return fallback();
        navigator.clipboard.writeText(address).then(function () {
            state.textContent = 'Copied';
            clearTimeout(timer);
            timer = setTimeout(function () { state.textContent = 'Copy'; }, 2200);
        }, fallback);
    });

    /* Terminal */
    (function () {
        var term = $('#term'), out = $('#term-out'), inp = $('#term-in'), hist = [], at = 0;
        function toggle(open) {
            term.hidden = !open;
            pill.hidden = open;
            if (open) inp.focus();
        }
        $('#term-open').addEventListener('click', function () { toggle(term.hidden); });
        $('#term-close').addEventListener('click', function () { toggle(false); });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') { if (!term.hidden) toggle(false); if (!menu.hidden) setMenu(false); }
            if (e.key === '`' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); toggle(term.hidden); }
        });

        var commands = {
            help: function () {
                return [
                    ['Available commands:', 'acc'],
                    '  whoami       who is prem?',
                    '  mentor       book a 1:1 call',
                    '  experience   recent roles',
                    '  research     what I work on now',
                    '  skills       tech stack',
                    '  contact      get in touch',
                    '  socials      where to find me',
                    '  clear        clear the screen',
                    '  exit         close the terminal'
                ];
            },
            whoami: function () {
                return [
                    ['Prem Kumar Sharma', 'acc'],
                    '  MS by Research (CSE) @ IIIT Hyderabad',
                    '  Building SARAL AI @ Precog Lab',
                    '  Ex-research @ IIT Bombay · Ex-GenAI Engineer @ LOQO AI',
                    "  IIT Madras BS '25 · Minor: Economics & Finance",
                    '  Mentor · Creator @insightbyprem (7.5K subs, 1.7M+ views)',
                    '  Based in Hyderabad, India'
                ];
            },
            experience: function () {
                return [
                    ['Recent experience:', 'acc'],
                    '  2026–now    Research Associate @ Precog, IIIT Hyderabad',
                    '  2026–now    Mentor @ Geekashram',
                    '  2025–now    AI Strategy Consultant @ Thundergits',
                    '  2025–now    Digital Content Creator @ YouTube',
                    '  2025–2026   Project Associate @ IIT Bombay (ANRF-PAIR)',
                    '  2024–2025   Generative AI Engineer @ LOQO AI'
                ];
            },
            research: function () {
                return [
                    ['Now @ IIIT Hyderabad:', 'acc'],
                    '  · MS by Research in Computer Science & Engineering',
                    '  · Advisor: Prof. Ponnurangam Kumaraguru (PK)',
                    '  · Building SARAL AI @ Precog Lab',
                    '  · RAG systems, AI agents and grounded answers',
                    ['Previously @ IIT Bombay:', 'acc'],
                    '  · Deepfake detection in biometric fingerprints',
                    '  · Wavelet transforms & time-frequency analysis',
                    '  · Post-hoc explainability & evaluation pipelines',
                    '  · ANRF-PAIR program: 7 institutes, 100+ researchers, 13 projects'
                ];
            },
            skills: function () {
                return [
                    ['Top skills:', 'acc'],
                    '  Languages    Python, SQL, JavaScript, Java',
                    '  GenAI        GPT-4/5, LLaMA, BERT, RAG, Fine-tuning',
                    '  Agentic AI   CrewAI, LangChain, MCP, Claude Code',
                    '  ML/Research  Scikit-learn, XGBoost, Wavelets, CV, NLP',
                    '  Infra        Docker, PostgreSQL, Redis, AWS, GCP'
                ];
            },
            contact: function () {
                return [
                    ['Get in touch:', 'acc'],
                    '  Email     insightbyprem.business@gmail.com',
                    '  Topmate   topmate.io/prem_kumar_sharma'
                ];
            },
            socials: function () {
                return [
                    ['Find me online:', 'acc'],
                    '  LinkedIn   linkedin.com/in/prem-kumar-sharma-a499b1201',
                    '  GitHub     github.com/prem-kumar-sharma',
                    '  YouTube    youtube.com/@insightbyprem',
                    '  Instagram  instagram.com/prem.kr_sharma'
                ];
            },
            mentor: function () {
                setTimeout(function () { window.open('https://topmate.io/prem_kumar_sharma', '_blank', 'noopener'); }, 600);
                return [['Opening Topmate to book a 1:1 call…', 'acc']];
            },
            'sudo hire prem': function () {
                setTimeout(function () { window.open('https://topmate.io/prem_kumar_sharma', '_blank', 'noopener'); }, 600);
                return [['Permission granted. Opening Topmate…', 'acc']];
            }
        };

        function line(text, cls) {
            var div = document.createElement('div');
            div.className = 'term__line' + (cls ? ' term__' + cls : '');
            div.textContent = text;
            out.appendChild(div);
        }
        inp.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault();
                at = Math.max(0, Math.min(hist.length, at + (e.key === 'ArrowUp' ? -1 : 1)));
                inp.value = hist[at] || '';
                return;
            }
            if (e.key !== 'Enter' || !inp.value.trim()) return;
            var raw = inp.value.trim(), cmd = raw.toLowerCase().replace(/\s+/g, ' ');
            inp.value = '';
            hist.push(raw);
            at = hist.length;
            line('$ ' + raw, 'cmd');
            if (cmd === 'clear') { out.textContent = ''; return; }
            if (cmd === 'exit') { toggle(false); return; }
            if (Object.prototype.hasOwnProperty.call(commands, cmd)) {
                commands[cmd]().forEach(function (l) { Array.isArray(l) ? line(l[0], l[1]) : line(l); });
            } else {
                line('  "' + raw + '" is not a command. Type help to see the list.', 'err');
            }
            out.scrollTop = out.scrollHeight;
        });
    })();
})();
