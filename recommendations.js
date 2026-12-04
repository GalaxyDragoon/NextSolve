const RATING_RANGE = 300;
let catalogue = [];
let lastApiCall = 0;

function problemId(problem) {
    return `${problem.contestId}-${problem.index}`;
}

async function readCodeforces(method, params = {}) {
    // Space out the requests when reading several pages of submissions.
    const delay = Math.max(0, 2100 - (Date.now() - lastApiCall));
    await new Promise(resolve => setTimeout(resolve, delay));
    lastApiCall = Date.now();

    const url = new URL(`https://codeforces.com/api/${method}`);
    url.search = new URLSearchParams(params).toString();

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok || data.status !== "OK") {
        throw new Error(data.comment || `Codeforces returned ${response.status}`);
    }

    return data.result;
}

async function loadSolvedIds(handle, onProgress = () => {}) {
    const key = `nextsolve.solved.v1.${handle.toLowerCase()}`;
    const pageSize = 1000;
    const oneDay = 24 * 60 * 60 * 1000;
    let cached = null;

    try {
        const saved = JSON.parse(localStorage.getItem(key));
        if (
            saved &&
            Array.isArray(saved.solved) &&
            Number.isSafeInteger(saved.newestId) &&
            Date.now() - saved.fullScanAt < oneDay
        ) {
            cached = saved;
        }
    } catch {
        // A full scan also works when browser storage is unavailable.
    }

    const solved = new Set(cached?.solved ?? []);
    let newestId = null;
    let checked = 0;

    for (let from = 1; ; from += pageSize) {
        onProgress(checked);

        const page = await readCodeforces("user.status", {
            handle,
            from,
            count: pageSize
        });

        if (from === 1 && page.length > 0) newestId = page[0].id;

        for (const submission of page) {
            if (submission.verdict === "OK") {
                solved.add(problemId(submission.problem));
            }
        }

        checked += page.length;
        const reachedSavedHistory =
            cached && page.some(submission => submission.id === cached.newestId);

        if (reachedSavedHistory || page.length < pageSize) break;
    }

    // Save only after every required page has loaded successfully.
    try {
        localStorage.setItem(key, JSON.stringify({
            newestId,
            solved: [...solved],
            fullScanAt: cached?.fullScanAt ?? Date.now()
        }));
    } catch {
        // The current session can still use the completed scan.
    }

    return solved;
}

async function loadCatalogue() {
    if (catalogue.length === 0) {
        const result = await readCodeforces("problemset.problems");
        catalogue = result.problems;
    }
}

function makePracticePool(tag, profile) {
    const target = Math.max(800, profile.rating ?? 800);

    const eligible = catalogue.filter(problem =>
        problem.contestId != null &&
        Number.isFinite(problem.rating) &&
        problem.tags.includes(tag) &&
        !profile.solved.has(problemId(problem))
    );

    if (eligible.length === 0) return [];

    const gap = problem => Math.abs(problem.rating - target);
    const nearestGap = eligible.reduce(
        (best, problem) => Math.min(best, gap(problem)),
        Infinity
    );

    return eligible.filter(problem => gap(problem) <= Math.max(RATING_RANGE, nearestGap));
}

function takeRandom(pool) {
    const index = Math.floor(Math.random() * pool.length);
    return pool.splice(index, 1)[0];
}