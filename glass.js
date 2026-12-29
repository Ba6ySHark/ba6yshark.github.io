// Liquid glass: bends the page behind each .glass pane along its rim, like a lens.
// Only Chromium can use an SVG filter as a backdrop-filter; other browsers keep
// the plain blur from style.css.
(() => {
    const isChromium = /Chrome\//.test(navigator.userAgent);
    const reduced = matchMedia('(prefers-reduced-transparency: reduce)').matches;
    if (!isChromium || reduced || matchMedia('(max-width: 760px)').matches) return;

    const NS = 'http://www.w3.org/2000/svg';
    const RESOLUTION = 0.5;   // the map is smooth, so half size is enough
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0';
    document.body.append(svg);

    // Red/green encode how far to shift each pixel in x/y; mid-grey means "don't".
    function displacementMap(width, height, radius, rim) {
        const canvas = document.createElement('canvas');
        const w = canvas.width = Math.max(1, Math.round(width * RESOLUTION));
        const h = canvas.height = Math.max(1, Math.round(height * RESOLUTION));
        const ctx = canvas.getContext('2d');
        const image = ctx.createImageData(w, h);

        for (let y = 0, i = 0; y < h; y++) {
            for (let x = 0; x < w; x++, i += 4) {
                const px = (x + 0.5) / RESOLUTION - width / 2;
                const py = (y + 0.5) / RESOLUTION - height / 2;
                const qx = Math.abs(px) - (width / 2 - radius);
                const qy = Math.abs(py) - (height / 2 - radius);
                const cx = Math.max(qx, 0), cy = Math.max(qy, 0);
                const length = Math.hypot(cx, cy);
                const depth = radius - length - Math.min(Math.max(qx, qy), 0);

                let nx = 0, ny = 0;
                if (length > 0) { nx = cx / length; ny = cy / length; }
                else if (qx > qy) nx = 1;
                else ny = 1;

                const t = Math.min(Math.max(1 - depth / rim, 0), 1);
                const bend = 1 - Math.sqrt(1 - t * t);
                image.data[i] = 127.5 - Math.sign(px) * nx * bend * 127.5;
                image.data[i + 1] = 127.5 - Math.sign(py) * ny * bend * 127.5;
                image.data[i + 2] = 128;
                image.data[i + 3] = 255;
            }
        }
        ctx.putImageData(image, 0, 0);
        return canvas.toDataURL();
    }

    function make(name, attributes, parent) {
        const node = document.createElementNS(NS, name);
        for (const key in attributes) node.setAttribute(key, attributes[key]);
        parent.append(node);
        return node;
    }

    const filters = new Map();
    let nextId = 0;

    function refract(pane) {
        const width = pane.offsetWidth, height = pane.offsetHeight;
        if (!width || !height) return;
        const shortest = Math.min(width, height);
        const radius = Math.min(parseFloat(getComputedStyle(pane).borderTopLeftRadius) || 0, shortest / 2);
        const rim = Math.min(30, shortest / 2.5);

        filters.get(pane)?.remove();
        const id = `glass-${nextId++}`;   // a new id makes Chrome repaint the filter
        const filter = make('filter', {
            id, x: 0, y: 0, width, height,
            filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB'
        }, svg);
        make('feImage', {
            href: displacementMap(width, height, radius, rim),
            x: 0, y: 0, width, height, preserveAspectRatio: 'none', result: 'map'
        }, filter);
        make('feDisplacementMap', {
            in: 'SourceGraphic', in2: 'map', scale: rim * 3.2,
            xChannelSelector: 'R', yChannelSelector: 'G'
        }, filter);
        filters.set(pane, filter);
        pane.style.backdropFilter = `blur(7px) url(#${id}) saturate(1.35)`;
    }

    const pending = new Set();
    let timer;
    const observer = new ResizeObserver(entries => {
        entries.forEach(entry => pending.add(entry.target));
        clearTimeout(timer);
        timer = setTimeout(() => { pending.forEach(refract); pending.clear(); }, 120);
    });
    document.querySelectorAll('.glass').forEach(pane => observer.observe(pane));
})();
