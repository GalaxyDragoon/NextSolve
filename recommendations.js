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

async function loadSolvedIds(handle) {
    const solved = new Set();
    const pageSize = 1000;

    for (let from = 1; ; from += pageSize) {
        const submissions = await readCodeforces("user.status", {
            handle,
            from,
            count: pageSize
        });

        for (const submission of submissions) {
            if (submission.verdict === "OK") {
                solved.add(problemId(submission.problem));
            }
        }

        if (submissions.length < pageSize) return solved;
    }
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