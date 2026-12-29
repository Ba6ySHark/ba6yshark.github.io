// Small live version of the Pathfinding Algorithms Visualizer project.
(() => {
    const canvas = document.getElementById('pf-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const status = document.getElementById('pf-status');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const NAMES = { astar: 'A*', dijkstra: 'Dijkstra', bfs: 'BFS', dfs: 'DFS' };
    const ROWS = 13;

    let cols, cell, start, goal, walls, result, shown = 0, frame = 0, started = false;

    const at = (x, y) => y * cols + x;
    const algorithm = () => document.querySelector('input[name="algo"]:checked').value;

    function neighbours(i) {
        const x = i % cols, y = Math.floor(i / cols), list = [];
        if (y > 0) list.push(i - cols);
        if (x < cols - 1) list.push(i + 1);
        if (y < ROWS - 1) list.push(i + cols);
        if (x > 0) list.push(i - 1);
        return list.filter(n => !walls.has(n));
    }

    const distanceToGoal = i =>
        Math.abs(i % cols - goal % cols) + Math.abs(Math.floor(i / cols) - Math.floor(goal / cols));

    // Returns the cells in the order they were visited, and the path if there is one.
    function search(kind) {
        const cost = new Map([[start, 0]]);
        const parent = new Map();
        const open = [start];
        const closed = new Set();
        const visited = [];

        while (open.length) {
            let current;
            if (kind === 'bfs') current = open.shift();
            else if (kind === 'dfs') current = open.pop();
            else {
                const score = i => cost.get(i) + (kind === 'astar' ? distanceToGoal(i) : 0);
                let best = 0;
                for (let k = 1; k < open.length; k++) {
                    const difference = score(open[k]) - score(open[best]);
                    const closer = kind === 'astar' && distanceToGoal(open[k]) < distanceToGoal(open[best]);
                    if (difference < 0 || (difference === 0 && closer)) best = k;
                }
                current = open.splice(best, 1)[0];
            }
            if (closed.has(current)) continue;
            closed.add(current);
            visited.push(current);
            if (current === goal) break;

            for (const next of neighbours(current)) {
                if (closed.has(next)) continue;
                const newCost = cost.get(current) + 1;
                // DFS always follows its latest discovery; the others keep the cheapest route.
                if (kind !== 'dfs' && cost.has(next) && cost.get(next) <= newCost) continue;
                cost.set(next, newCost);
                parent.set(next, current);
                open.push(next);
            }
        }

        const path = [];
        if (closed.has(goal)) {
            for (let i = goal; i !== undefined; i = parent.get(i)) path.unshift(i);
        }
        return { visited, path };
    }

    function fillCell(i, colour) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.roundRect((i % cols) * cell + 1, Math.floor(i / cols) * cell + 1, cell - 2, cell - 2, 4);
        ctx.fill();
    }

    function draw() {
        ctx.clearRect(0, 0, cols * cell, ROWS * cell);
        for (let i = 0; i < cols * ROWS; i++) {
            fillCell(i, walls.has(i) ? 'rgba(226, 240, 247, 0.78)' : 'rgba(214, 236, 246, 0.06)');
        }
        if (result) {
            const { visited, path } = result;
            const seen = Math.min(shown, visited.length);
            for (let k = 0; k < seen; k++) {
                fillCell(visited[k], seen - k < 6 && seen < visited.length
                    ? 'rgba(169, 214, 229, 0.85)' : 'rgba(75, 150, 180, 0.55)');
            }
            for (let k = 0; k < Math.min(shown - visited.length, path.length); k++) fillCell(path[k], '#ffb27a');
        }
        for (const i of [start, goal]) {
            fillCell(i, '#ffb27a');
            const x = (i % cols + 0.5) * cell, y = (Math.floor(i / cols) + 0.5) * cell;
            ctx.fillStyle = '#0a1119';
            ctx.beginPath();
            if (i === start) {
                ctx.moveTo(x - cell * 0.16, y - cell * 0.22);
                ctx.lineTo(x + cell * 0.24, y);
                ctx.lineTo(x - cell * 0.16, y + cell * 0.22);
            } else {
                ctx.arc(x, y, cell * 0.2, 0, Math.PI * 2);
            }
            ctx.fill();
        }
    }

    function report() {
        const { visited, path } = result;
        status.textContent = path.length
            ? `${NAMES[algorithm()]} visited ${visited.length} cells and found a ${path.length - 1}-step path. Draw walls to change it.`
            : `${NAMES[algorithm()]} visited ${visited.length} cells and found no way through.`;
    }

    function run(animate = true) {
        cancelAnimationFrame(frame);
        result = search(algorithm());
        const total = result.visited.length + result.path.length;
        if (!animate || reducedMotion.matches) {
            shown = total;
            draw();
            report();
            return;
        }
        shown = 0;
        let last;
        const step = now => {
            // About 90 cells a second, whatever the display's refresh rate
            shown = Math.min(total, shown + (last === undefined ? 1 : (now - last) * 0.09));
            last = now;
            draw();
            if (shown < total) frame = requestAnimationFrame(step);
            else report();
        };
        frame = requestAnimationFrame(step);
    }

    function shuffle() {
        do {
            walls = new Set();
            for (let i = 0; i < cols * ROWS; i++) {
                if (i !== start && i !== goal && Math.random() < 0.28) walls.add(i);
            }
        } while (!search('bfs').path.length);
    }

    function layout() {
        const width = canvas.clientWidth;
        if (!width) return;
        const wanted = width < 460 ? 15 : 23;
        const ratio = window.devicePixelRatio || 1;
        cell = width / wanted;
        canvas.style.height = `${cell * ROWS}px`;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(cell * ROWS * ratio);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        if (wanted !== cols) {
            cancelAnimationFrame(frame);
            cols = wanted;
            start = at(1, Math.floor(ROWS / 2));
            goal = at(cols - 2, Math.floor(ROWS / 2));
            result = undefined;
            shuffle();
            if (started) run(false);
        }
        draw();
    }

    // Drawing walls: the first cell decides whether this stroke adds or erases.
    let adding = null, lastPoint = null;

    function paint(event) {
        const box = canvas.getBoundingClientRect();
        const point = { x: (event.clientX - box.left) / cell, y: (event.clientY - box.top) / cell };
        const from = lastPoint || point;
        lastPoint = point;

        // Walk from the previous point so quick strokes don't leave gaps
        const steps = Math.ceil(Math.max(Math.abs(point.x - from.x), Math.abs(point.y - from.y)) * 2) || 1;
        let changed = false;
        for (let k = 0; k <= steps; k++) {
            const x = Math.floor(from.x + (point.x - from.x) * k / steps);
            const y = Math.floor(from.y + (point.y - from.y) * k / steps);
            if (x < 0 || y < 0 || x >= cols || y >= ROWS) continue;
            const i = at(x, y);
            if (i === start || i === goal) continue;
            if (adding === null) adding = !walls.has(i);
            if (walls.has(i) === adding) continue;
            if (adding) walls.add(i); else walls.delete(i);
            changed = true;
        }
        if (changed) { started = true; run(false); }
    }

    canvas.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        adding = lastPoint = null;
        canvas.setPointerCapture(event.pointerId);
        paint(event);
    });
    canvas.addEventListener('pointermove', event => {
        if (canvas.hasPointerCapture(event.pointerId)) paint(event);
    });

    document.querySelectorAll('input[name="algo"]').forEach(input =>
        input.addEventListener('change', () => { started = true; run(); }));
    document.getElementById('pf-shuffle').addEventListener('click', () => { started = true; shuffle(); run(); });
    document.getElementById('pf-clear').addEventListener('click', () => { started = true; walls.clear(); run(); });

    new ResizeObserver(layout).observe(canvas);
    layout();

    // First run happens when the grid scrolls into view
    new IntersectionObserver((entries, observer) => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer.disconnect();
        if (!started) { started = true; run(); }
    }, { threshold: 0.5 }).observe(canvas);
})();
