/* Prem Kumar Sharma, portfolio. film.js moves the story; vendor/matter.min.js is the
   physics for the skills, loaded only when that section comes near. */
(function () {
    'use strict';
    var $ = function (s, c) { return (c || document).querySelector(s); };
    var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
    if (!window.PremFilm) document.documentElement.className = '';
    var cinema = document.documentElement.classList.contains('cinema');
    if (!cinema) { $('#story').removeAttribute('id'); $('.shot--bihar').id = 'story'; }
    var film = cinema ? PremFilm() : null;
    var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };

    $('#year').textContent = new Date().getFullYear();

    /* Header, active link, floating button, route map: one scroll handler */
    var nav = $('#nav'), links = $$('.nav__links a'), pill = $('#float-cta');
    var sections = links.map(function (a) { var h = a.getAttribute('href'); return $(h === '#story' ? '#film' : h); });
    var quiet = ['#film', '#saral', '#mentor', '#contact', '.footer'].map(function (s) { return $(s); });

    var map = $('#map'), stops = $$('.stop', map), walker = $('#walker');
    var legs = $$('mask path', map), move4 = $('#move4'), move5 = $('#move5');
    var len4 = move4.getTotalLength(), len5 = move5.getTotalLength();
    var shown = -1;

    // Progress runs from 1 (Bihar) to 5 (Hyderabad) while the map crosses the screen.
    function progress(vh) {
        var m = map.getBoundingClientRect();
        return 1 + 4 * clamp((vh * 0.7 - m.top) / (vh * 0.62));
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
        drawMap(cinema ? progress(vh) : 5);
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
    var meBox = $('#me-frame'), meBtn = $('#me-btn');
    meBtn.addEventListener('click', function () {
        var anime = meBox.classList.toggle('is-anime');
        meBox.classList.remove('is-flash');
        void meBox.offsetWidth;
        meBox.classList.add('is-flash');
        meBtn.textContent = anime ? 'Show real me' : 'Show anime me';
        meBtn.setAttribute('aria-pressed', String(anime));
    });

    /* The film shows one caption at a time; screen readers get all five as plain text */
    if (cinema) (function () {
        var text = document.createElement('div');
        text.className = 'sr';
        $$('.cap').forEach(function (c) {
            $$('.cap__when, h3, p:not(.cap__when):not(.viz p)', c).forEach(function (el) { var n = el.cloneNode(true); n.className = ''; text.appendChild(n); });
            c.setAttribute('aria-hidden', 'true');
        });
        $('#film').appendChild(text);
    })();

    /* Things that arrive when you reach them */
    if (cinema) (function () {
        $$('main h2').forEach(function (h) {
            var n = 0, text = h.textContent;
            h.setAttribute('aria-label', text);
            h.textContent = '';
            text.split(' ').forEach(function (word, i) {
                if (i) h.appendChild(document.createTextNode(' '));
                var w = document.createElement('span');
                w.className = 'pop';
                w.setAttribute('aria-hidden', 'true');
                Array.from(word).forEach(function (ch) {
                    var b = document.createElement('b');
                    b.textContent = ch;
                    b.style.setProperty('--i', n++);
                    w.appendChild(b);
                });
                h.appendChild(w);
            });
        });
        var number = function (sel) { $$(sel).forEach(function (el, i) { el.style.setProperty('--n', i); }); };
        number('.job'); number('.card'); number('.cert');
        $$('.crowd a').forEach(function (a) { $$('.faces svg', a).forEach(function (f, i) { f.style.setProperty('--n', i); }); });
        $$('.card').forEach(function (c, i) { c.style.setProperty('--r', [-7, 5, 9][i % 3] + 'deg'); });
        [['.content__img', '-14vw'], ['.mentor img', '14vw'], ['.me', '-14vw'], ['.map', '-12vw']].forEach(function (p) { var el = $(p[0]); el.classList.add('slam'); el.style.setProperty('--from', p[1]); });
        $$('.mock__plot path').forEach(function (p) { p.setAttribute('pathLength', '1'); });
        var seen = new IntersectionObserver(function (list) {
            list.forEach(function (e) {
                if (!e.isIntersecting) return;
                seen.unobserve(e.target);
                e.target.classList.add('in');
                if (e.target.classList.contains('mock')) { setTimeout(function () { e.target.classList.add('say-1'); }, 900); setTimeout(function () { e.target.classList.add('say-2'); }, 2300); }
            });
        }, { rootMargin: '0px 0px -14% 0px' });
        $$('main h2, .jobs, .cards, .certs, .mock, .crowd, .slam').forEach(function (el) { seen.observe(el); });

        /* Covers lean towards the pointer */
        if (matchMedia('(hover: hover)').matches) $$('.card').forEach(function (c) {
            c.addEventListener('pointermove', function (e) {
                var b = c.firstElementChild.getBoundingClientRect();
                c.style.setProperty('--ry', ((e.clientX - b.left) / b.width - 0.5) * 24 + 'deg');
                c.style.setProperty('--rx', (0.5 - (e.clientY - b.top) / b.height) * 20 + 'deg');
            });
            c.addEventListener('pointerleave', function () { c.style.setProperty('--ry', '0deg'); c.style.setProperty('--rx', '0deg'); });
        });

        /* Skills: a bag you can rummage in. The list stays one tap away. */
        var bag = $('#bag'), list = $('#skills-list'), foot = document.createElement('p'), flip = document.createElement('button');
        var hues = ['#ffd21f', '#ff9d90', '#8ed3ff', '#5fd08f', '#ffffff', '#a9b8ff'], tags = [];
        foot.className = 'bag__foot';
        $$('div', list).forEach(function (row, i) {
            var key = document.createElement('span');
            key.className = 'bag__key';
            key.textContent = $('dt', row).textContent;
            key.style.setProperty('--c', hues[i]);
            foot.appendChild(key);
            $('dd', row).textContent.split(/, (?![^(]*\))/).forEach(function (name) {
                var t = document.createElement('span');
                t.textContent = name;
                t.style.setProperty('--c', hues[i]);
                bag.appendChild(t);
                tags.push(t);
            });
        });
        bag.setAttribute('aria-hidden', 'true');
        flip.textContent = 'Show as a list';
        foot.insertBefore(flip, foot.firstChild);
        bag.after(foot);
        bag.hidden = false;
        list.hidden = true;
        flip.addEventListener('click', function () {
            var asList = list.hidden;
            list.hidden = !asList;
            bag.hidden = asList;
            flip.textContent = asList ? 'Back to the bag' : 'Show as a list';
        });
        var area = 0;
        tags.forEach(function (t) { t.w = t.offsetWidth; t.h = t.offsetHeight; area += (t.w + 6) * (t.h + 6); t.style.visibility = 'hidden'; });
        bag.style.height = Math.max(330, area / bag.clientWidth * (innerWidth > 820 ? 1.16 : 1) + 70) + 'px';

        function pour() {
            var M = Matter, engine = M.Engine.create(), world = engine.world, bw = bag.clientWidth, bh = bag.clientHeight, on = false, held = null, prev = 0;
            engine.gravity.y = 1.15;
            var wall = function (x, y, w, h) { return M.Bodies.rectangle(x, y, w, h, { isStatic: true }); };
            M.Composite.add(world, [wall(bw / 2, bh + 40, bw + 200, 80), wall(-40, bh / 2 - 900, 80, bh + 2400), wall(bw + 40, bh / 2 - 900, 80, bh + 2400)]);
            tags.forEach(function (t, i) {
                t.body = M.Bodies.rectangle(bw * (0.2 + 0.6 * Math.random()), -50 - i * 34, t.w, t.h, { chamfer: { radius: t.h / 2 - 1 }, restitution: 0.32, friction: 0.35, angle: (Math.random() - 0.5) * 1.6 });
                t.style.visibility = '';
                M.Composite.add(world, t.body);
            });
            function tick(now) {
                if (!on) return;
                M.Engine.update(engine, Math.min(24, now - prev || 16));
                prev = now;
                tags.forEach(function (t) { t.style.transform = 'translate(' + (t.body.position.x - t.w / 2) + 'px,' + (t.body.position.y - t.h / 2) + 'px) rotate(' + t.body.angle + 'rad)'; });
                requestAnimationFrame(tick);
            }
            new IntersectionObserver(function (e) { var v = e[0].isIntersecting; if (v && !on) { on = true; prev = performance.now(); requestAnimationFrame(tick); } else if (!v) on = false; }).observe(bag);
            var spot = function (e) { var b = bag.getBoundingClientRect(); return { x: e.clientX - b.left - 3, y: e.clientY - b.top }; };
            tags.forEach(function (t) {
                t.addEventListener('pointerdown', function (e) {
                    e.preventDefault();
                    t.setPointerCapture(e.pointerId);
                    t.classList.add('held');
                    var p = spot(e);
                    held = M.Constraint.create({ pointA: p, bodyB: t.body, pointB: { x: p.x - t.body.position.x, y: p.y - t.body.position.y }, stiffness: 0.12, damping: 0.08, length: 0 });
                    M.Composite.add(world, held);
                });
                t.addEventListener('pointermove', function (e) { if (held) held.pointA = spot(e); });
                var drop = function () { if (held) M.Composite.remove(world, held); held = null; t.classList.remove('held'); };
                t.addEventListener('click', function () { // a tap makes it jump
                    M.Body.setVelocity(t.body, { x: (Math.random() - 0.5) * 9, y: -13 });
                    M.Body.setAngularVelocity(t.body, (Math.random() - 0.5) * 0.35);
                });
                t.addEventListener('pointerup', drop);
                t.addEventListener('pointercancel', drop);
            });
            addEventListener('resize', function () { if (Math.abs(bag.clientWidth - bw) > 4 && !bag.hidden) { bw = bag.clientWidth; world.bodies[2] && M.Body.setPosition(world.bodies[2], { x: bw + 40, y: bh / 2 - 900 }); } });
        }
        new IntersectionObserver(function (e, o) {
            if (!e[0].isIntersecting) return;
            o.disconnect();
            var js = document.createElement('script');
            js.src = 'vendor/matter.min.js';
            js.onload = pour;
            js.onerror = function () { flip.click(); foot.hidden = true; };
            document.head.appendChild(js);
        }, { rootMargin: '-120px' }).observe(bag);
    })();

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
            if (film) film.launch();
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
