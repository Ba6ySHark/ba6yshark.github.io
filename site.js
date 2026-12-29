// Navigation, scroll effects and the copy button.
(() => {
    // -- Mobile menu --
    const menuButton = document.getElementById('menu-btn');
    const navList = document.getElementById('nav-list');

    function setMenu(open) {
        navList.classList.toggle('open', open);
        menuButton.setAttribute('aria-expanded', open);
    }
    menuButton.addEventListener('click', () => setMenu(!navList.classList.contains('open')));
    document.addEventListener('click', event => {
        if (!menuButton.contains(event.target)) setMenu(false);
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && navList.classList.contains('open')) {
            setMenu(false);
            menuButton.focus();
        }
    });

    // -- Scroll effects --
    const root = document.documentElement;
    const photo = document.getElementById('backdrop-photo');
    const timeline = document.getElementById('timeline');
    const jobs = [...timeline.querySelectorAll('.job')];
    const sections = [...document.querySelectorAll('main > section')];
    const links = [...navList.querySelectorAll('a')];
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const clamp = value => Math.min(Math.max(value, 0), 1);

    function update() {
        const view = window.innerHeight;
        const end = root.scrollHeight - view;

        // Pan the photo from the peaks to the lake, dimming it once there is text to read
        const pan = reducedMotion.matches ? 0 : clamp(scrollY / Math.max(end, 1));
        photo.style.transform = `translate3d(0, ${-pan * 37.5}%, 0)`;
        root.style.setProperty('--dim', clamp(scrollY / (view * 0.7)));

        // Highlight the section being read
        let current = sections.findLastIndex(section => section.getBoundingClientRect().top <= view * 0.4);
        if (scrollY >= end - 2) current = sections.length - 1;
        links.forEach((link, i) => {
            if (i === Math.max(current, 0)) link.setAttribute('aria-current', 'true');
            else link.removeAttribute('aria-current');
        });

        // Fill the timeline down to the reading line
        const line = view * 0.6;
        const box = timeline.getBoundingClientRect();
        const railTop = box.top + parseFloat(getComputedStyle(timeline, '::before').top);
        timeline.style.setProperty('--progress', clamp((line - railTop) / (box.bottom - railTop)));
        jobs.forEach(job => {
            const dot = job.getBoundingClientRect().top + parseFloat(getComputedStyle(job, '::before').top);
            job.classList.toggle('reached', dot <= line);
        });
    }

    let queued = false;
    function queueUpdate() {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => { queued = false; update(); });
    }
    addEventListener('scroll', queueUpdate, { passive: true });
    addEventListener('resize', queueUpdate);
    addEventListener('load', queueUpdate);
    update();

    // -- Particles only animate while the hero is on screen --
    const particles = window.pJSDom?.[0]?.pJS;
    if (particles) {
        new IntersectionObserver(([entry]) => {
            const run = entry.isIntersecting && !reducedMotion.matches;
            if (run === particles.particles.move.enable) return;
            particles.particles.move.enable = run;
            if (run) particles.fn.vendors.draw();
        }).observe(document.getElementById('home'));
    }

    // -- On phones, jobs start with one highlight (style.css hides the rest) unless marked data-open --
    jobs.forEach(job => {
        const extra = job.querySelectorAll('article > ul > li').length - 1;
        if (extra < 1 || 'open' in job.dataset) return;
        const title = job.querySelector('h3').textContent;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'job-more';
        const setOpen = open => {
            job.classList.toggle('collapsed', !open);
            button.textContent = open ? 'Show less' : `Show ${extra} more`;
            button.setAttribute('aria-expanded', open);
            button.setAttribute('aria-label', `${button.textContent}: ${title}`);
        };
        button.addEventListener('click', () => setOpen(job.classList.contains('collapsed')));
        setOpen(false);
        job.querySelector('article > ul').after(button);
    });

    // -- Copy button: copies the text of the link beside it --
    const copyButton = document.getElementById('copy-email');
    const copyLabel = copyButton.textContent;
    let resetTimer;
    copyButton.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(copyButton.previousElementSibling.textContent.trim());
            copyButton.textContent = 'Copied';
        } catch {
            copyButton.textContent = "Couldn't copy";
        }
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => { copyButton.textContent = copyLabel; }, 2000);
    });

    document.getElementById('year').textContent = new Date().getFullYear();
})();
