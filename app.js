"use strict";

const problemsByTopic = {
    greedy: {
        name: "Twins", contestId: 160, index: "A",
        reason: "Practise deciding which coins to take first."
    },
    "binary search": {
        name: "Interesting drink", contestId: 706, index: "B",
        reason: "Find how many prices fit within a budget."
    },
    math: {
        name: "Calculating Function", contestId: 486, index: "A",
        reason: "Look for a pattern in an alternating sum."
    },
    sortings: {
        name: "Helpful Maths", contestId: 339, index: "A",
        reason: "Arrange the terms of a sum in increasing order."
    }
};

const topicSelect = document.getElementById("topic");
const problemName = document.getElementById("problem-name");
const problemMeta = document.getElementById("problem-meta");
const problemReason = document.getElementById("problem-reason");
const problemLink = document.getElementById("problem-link");
const pickAnother = document.getElementById("pick-another");

const cfForm = document.getElementById("cf-form");
const cfInput = document.getElementById("cf-handle");
const cfButton = document.getElementById("cf-connect");
const cfStatus = document.getElementById("cf-status");
const cfName = document.getElementById("cf-name");
const cfRating = document.getElementById("cf-rating");

let cfProfile = null;
let practicePool = [];

function displayProblem(problem, reason) {
    problemName.textContent = problem.name;
    const reference = "Codeforces " + problem.contestId + problem.index;
    problemMeta.textContent = Number.isFinite(problem.rating)
        ? reference + " · Rating " + problem.rating
        : reference + " · Sample problem";

    problemReason.textContent = reason;
    problemLink.href = "https://codeforces.com/problemset/problem/" +
        problem.contestId + "/" + problem.index;
    problemLink.textContent = "Open problem ↗";
    problemLink.style.display = "";
}

function showSampleCard() {
    const tag = topicSelect.value;
    const sample = problemsByTopic[tag];

    if (sample) {
        displayProblem(sample, sample.reason);
        return;
    }

    const label = topicSelect.selectedOptions[0].textContent;
    const url = new URL("https://codeforces.com/problemset");
    url.searchParams.set("tags", tag);

    problemName.textContent = label;
    problemMeta.textContent = "Codeforces problem collection";
    problemReason.textContent = "Connect your handle for an unsolved problem in this topic.";
    problemLink.href = url.href;
    problemLink.textContent = "Browse problems ↗";
    problemLink.style.display = "";
}

function showRandomProblem() {
    if (practicePool.length === 0) return;

    const problem = takeRandom(practicePool);
    const target = Math.max(800, cfProfile.rating ?? 800);
    const topic = topicSelect.selectedOptions[0].textContent;

    const reason = Math.abs(problem.rating - target) <= RATING_RANGE
    ? `Unsolved ${topic} problem within ${RATING_RANGE} points of your target (${target}).`
    : `Closest available difficulty for an unsolved ${topic} problem. Your target is ${target}.`;

    displayProblem(problem, reason);
    pickAnother.hidden = practicePool.length === 0;
}

function startPracticeRound() {
    pickAnother.hidden = true;

    if (!cfProfile) {
        showSampleCard();
        return;
    }

    practicePool = makePracticePool(topicSelect.value, cfProfile);

    if (practicePool.length === 0) {
        problemName.textContent = "No unsolved rated problems for this topic";
        problemMeta.textContent = "";
        problemReason.textContent = "Choose another topic to continue.";
        problemLink.removeAttribute("href");
        problemLink.style.display = "none";
        return;
    }

    showRandomProblem();
}

cfForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (cfButton.disabled) return;

    const handle = cfInput.value.trim();

    if (!handle || /[\s;]/.test(handle)) {
        cfStatus.textContent = "Enter one Codeforces handle.";
        return;
    }

    cfInput.disabled = true;
    cfButton.disabled = true;
    cfStatus.textContent =
    `Connected to ${user.handle}. Found ${solved.size} solved problems in public submissions.`;

    try {
        const [user] = await readCodeforces("user.info", { handles: handle });

        cfStatus.textContent = `Checking accepted submissions for ${user.handle}…`;
        const solved = await loadSolvedIds(user.handle);

        cfStatus.textContent = "Loading the problem catalogue…";
        await loadCatalogue();

        cfProfile = { handle: user.handle, rating: user.rating ?? null, solved };
        cfName.textContent = cfProfile.handle;
        cfRating.textContent = cfProfile.rating ?? "Unrated";
        cfStatus.textContent = `Connected to ${user.handle}. ${solved.size} problems solved.`;

        startPracticeRound();
    } catch (error) {
        cfStatus.textContent = "Could not load practice data. " + error.message;
    } finally {
        cfInput.disabled = false;
        cfButton.disabled = false;
    }
});

topicSelect.addEventListener("change", startPracticeRound);
pickAnother.addEventListener("click", showRandomProblem);
startPracticeRound();