"use strict";

const PROFILE_KEY = "nextsolve.dashboard.profile";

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

let activeUser = null;
let cfProfile = null;
let practicePool = [];
let displayedProblem = null;
let loading = false;

function readSavedProfile() {
    try {
        const profile = JSON.parse(localStorage.getItem(PROFILE_KEY));

        if (typeof profile?.handle === "string" && profile.handle.trim()) {
            return profile;
        }
    } catch {
        // The page can also run without saved browser data.
    }

    return null;
}

function saveData(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch {
        return false;
    }
}

function showCardMessage(title, detail) {
    displayedProblem = null;
    problemName.textContent = title;
    problemMeta.textContent = "";
    problemReason.textContent = detail;

    problemLink.removeAttribute("href");
    problemLink.style.display = "none";
    pickAnother.hidden = true;
}

function showLoggedOut() {
    activeUser = null;
    cfProfile = null;
    practicePool = [];

    cfInput.value = "";
    cfInput.readOnly = false;
    cfInput.disabled = false;
    cfButton.disabled = false;
    cfButton.textContent = "Log in";

    cfName.textContent = "—";
    cfRating.textContent = "—";
    cfStatus.textContent = "";

    showCardMessage(
        "Log in to get a recommendation",
        "Enter your Codeforces username and choose a practice topic."
    );
}

function showProfile(user) {
    activeUser = user;

    cfInput.value = user.handle;
    cfInput.readOnly = true;
    cfName.textContent = user.handle;
    cfRating.textContent = user.rating ?? "Unrated";
    cfButton.textContent = "Log out";
}

function showRandomProblem() {
    if (!cfProfile || practicePool.length === 0) return;

    const problem = takeRandom(practicePool);
    const topic = topicSelect.selectedOptions[0].textContent;
    const target = Math.max(800, cfProfile.rating ?? 800);
    const withinRange = Math.abs(problem.rating - target) <= RATING_RANGE;

    displayedProblem = problem;

    problemName.textContent = problem.name;
    problemMeta.textContent =
        `Codeforces ${problem.contestId}${problem.index} · Rating ${problem.rating}`;

    problemReason.textContent = withinRange
        ? `Unsolved ${topic} problem within ${RATING_RANGE} points of your target (${target}).`
        : `Closest available difficulty for an unsolved ${topic} problem. Your target is ${target}.`;

    problemLink.href =
        `https://codeforces.com/problemset/problem/${problem.contestId}/${problem.index}`;
    problemLink.textContent = "Open problem ↗";
    problemLink.style.display = "";

    pickAnother.hidden = practicePool.length === 0;
}

function startPracticeRound() {
    if (!cfProfile) return;

    practicePool = makePracticePool(topicSelect.value, cfProfile);

    if (practicePool.length === 0) {
        showCardMessage(
            "No unsolved rated problems for this topic",
            "Choose another topic to get a recommendation."
        );
        return;
    }

    showRandomProblem();
}

async function loadPractice(handle) {
    if (loading) return;
    loading = true;

    // Each login gets its own request token. Logging out invalidates it.
    const request = ++requestNumber;

    cfProfile = null;
    practicePool = [];
    cfInput.readOnly = true;
    cfButton.disabled = !activeUser;

    cfStatus.textContent = `Checking ${handle} on Codeforces…`;
    showCardMessage(
        "Finding an unsolved problem…",
        "Checking your Codeforces profile."
    );

    try {
        const [user] = await readCodeforces("user.info", { handles: handle });
        if (request !== requestNumber) return;

        const profile = { handle: user.handle, rating: user.rating ?? null };
        showProfile(profile);
        cfButton.disabled = false;

        const saved = saveData(PROFILE_KEY, profile);
        cfStatus.textContent = saved
            ? `Logged in as ${user.handle}.`
            : `Using ${user.handle} for this visit. Browser storage is unavailable.`;

        problemReason.textContent = "Checking your accepted submissions…";

        const solved = await loadSolvedIds(user.handle, checked => {
            if (request === requestNumber && checked > 0) {
                problemReason.textContent =
                    `Checked ${checked.toLocaleString()} submissions. Reading the next page…`;
            }
        });

        if (request !== requestNumber) return;

        problemReason.textContent = "Loading the problem catalogue…";
        await loadCatalogue();

        if (request !== requestNumber) return;

        cfProfile = { ...profile, solved };
        startPracticeRound();
    } catch (error) {
        if (request !== requestNumber) return;

        cfStatus.textContent = `Could not load practice data. ${error.message}`;

        if (activeUser) {
            showCardMessage(
                "Couldn’t refresh recommendations",
                "Refresh the page to retry, or log out to use another handle."
            );
        } else {
            showCardMessage(
                "Couldn’t load this profile",
                "Check your handle and press Log in to retry."
            );
        }
    } finally {
        if (request === requestNumber) {
            loading = false;
            cfInput.readOnly = Boolean(activeUser);
            cfButton.disabled = false;
        }
    }
}

let requestNumber = 0;

function logOut() {
    try {
        localStorage.removeItem(PROFILE_KEY);
    } catch {
        cfStatus.textContent =
            "Your browser could not clear the saved profile. Check its storage settings and retry.";
        return;
    }

    requestNumber++;
    loading = false;
    showLoggedOut();
    cfStatus.textContent = "Logged out.";
    cfInput.focus();
}

cfForm.addEventListener("submit", event => {
    event.preventDefault();

    if (activeUser) {
        logOut();
        return;
    }

    const handle = cfInput.value.trim();

    if (!handle || /[\s;]/.test(handle)) {
        cfStatus.textContent = "Enter one Codeforces handle.";
        return;
    }

    loadPractice(handle);
});

topicSelect.addEventListener("change", startPracticeRound);
pickAnother.addEventListener("click", showRandomProblem);

problemLink.addEventListener("click", () => {
    if (!cfProfile || !displayedProblem) return;

    const { contestId, index, name } = displayedProblem;

    saveData(`nextsolve.dashboard.last.${cfProfile.handle.toLowerCase()}`, {
        contestId,
        index,
        name,
        topic: topicSelect.selectedOptions[0].textContent
    });
});

// Keep this page in sync if the user changes profiles in another tab.
window.addEventListener("storage", event => {
    if (event.key !== PROFILE_KEY && event.key !== null) return;

    const saved = readSavedProfile();
    if (saved?.handle === activeUser?.handle) return;

    requestNumber++;
    loading = false;
    showLoggedOut();

    if (saved) {
        showProfile(saved);
        loadPractice(saved.handle);
    }
});

// Restore the last profile when Practice opens.
const savedProfile = readSavedProfile();

if (savedProfile) {
    showProfile(savedProfile);
    loadPractice(savedProfile.handle);
} else {
    showLoggedOut();
}

const lessonsNavLink = document.querySelector('nav a[href="lessons.html"]');

function updateLessonsLink() {
    const url = new URL("lessons.html", window.location.href);
    url.searchParams.set("topic", topicSelect.value);
    lessonsNavLink.href = url.href;
}

if (lessonsNavLink) {
    topicSelect.addEventListener("change", updateLessonsLink);
    updateLessonsLink();
}