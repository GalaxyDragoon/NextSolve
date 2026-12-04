"use strict";

const lessons = [
    {
        id: "greedy",
        name: "Greedy Algorithms",
        icon: "G",
        level: "Beginner",
        description: "Learn how to make choices and prove that they lead to an optimal answer.",
        concept: "A greedy algorithm makes a locally preferred choice at each step. Its correctness depends on proving that this choice preserves an optimal solution.",
        example: "Given coins worth 2, 3 and 4, take strictly more than half their total value using as few coins as possible. Taking the largest coins first works because they give the greatest sum for any fixed number of coins.",
        question: "For coins [1, 2, 3, 6], how many coins must you take?",
        answer: "Two. Taking 6 alone gives exactly half. Taking 6 and 3 gives more than half."
    },
    {
        id: "sortings",
        name: "Sorting",
        icon: "↕",
        level: "Beginner",
        description: "Use ordering to simplify comparisons and optimise solutions.",
        concept: "Sorting rearranges elements into a useful order. In C++, sort(v.begin(), v.end()) sorts a vector in ascending order in O(n log n) time.",
        example: "To find the smallest difference between two values, sort the array and compare adjacent elements.",
        question: "What is the minimum difference between two elements of [8, 3, 15, 10]?",
        answer: "The sorted array is [3, 8, 10, 15]. The minimum difference is 2, between 8 and 10."
    },
    {
        id: "binary search",
        name: "Binary Search",
        icon: "½",
        level: "Beginner",
        description: "Find values and boundaries efficiently using logarithmic search.",
        concept: "Binary search repeatedly removes half the remaining search space. It requires an ordered search space or a monotonic condition.",
        example: "In [2, 4, 4, 7], upper_bound for 4 points to 7. Its index tells us that three elements are at most 4.",
        question: "How many elements in [1, 3, 3, 5, 9] are at most 3?",
        answer: "Three. In C++, upper_bound(v.begin(), v.end(), 3) - v.begin() returns 3."
    },
    {
        id: "two pointers",
        name: "Two Pointers",
        icon: "↔",
        level: "Beginner",
        description: "Process arrays efficiently by moving two indices.",
        concept: "For a sorted array, two pointers can find a target pair sum in O(n) time. Move the left pointer when the sum is too small and the right pointer when it is too large.",
        example: "For [1, 3, 5, 9] and target 8, discard 9 because 1 + 9 is too large. Then discard 1 because 1 + 5 is too small. The remaining pair gives 8.",
        question: "Which pair in [2, 4, 7, 11] sums to 11?",
        answer: "4 and 7."
    },
    {
        id: "number theory",
        name: "Number Theory",
        icon: "∑",
        level: "Intermediate",
        description: "Explore divisibility, GCD, primes and modular arithmetic.",
        concept: "Euclid's algorithm computes the greatest common divisor using gcd(a, b) = gcd(b, a % b). Stop when b equals zero.",
        example: "gcd(48, 18) becomes gcd(18, 12), then gcd(12, 6), then gcd(6, 0). The answer is 6.",
        question: "What is gcd(84, 30)?",
        answer: "6. In C++, you can use std::gcd(84, 30) from the numeric header."
    },
    {
        id: "graphs",
        name: "Graph Traversal",
        icon: "V",
        level: "Intermediate",
        description: "Explore connected structures using BFS and DFS.",
        concept: "A graph consists of vertices and edges. Breadth-first search uses a queue to explore vertices in increasing distance from a starting vertex.",
        example: "If A connects to B and C, and B connects to D, BFS from A reaches B and C at distance 1 and D at distance 2.",
        question: "Which traversal finds shortest paths in an unweighted graph?",
        answer: "Breadth-first search. It explores vertices in layers of increasing edge distance."
    },
    {
        id: "dp",
        name: "Dynamic Programming",
        icon: "DP",
        level: "Intermediate",
        description: "Break problems into smaller states and reuse their answers.",
        concept: "Dynamic programming stores answers to overlapping subproblems. A solution usually needs a state definition, base cases and a transition.",
        example: "If you may climb one or two stairs at a time, the number of ways to reach stair n is ways[n - 1] + ways[n - 2]. Start with ways[0] = 1 and ways[1] = 1.",
        question: "How many ways can you climb five stairs?",
        answer: "Eight. The sequence from stair zero is 1, 1, 2, 3, 5, 8."
    },
    {
        id: "data structures",
        name: "Segment Trees",
        icon: "ST",
        level: "Advanced",
        description: "Handle range queries and point updates efficiently.",
        concept: "A segment tree recursively divides an array into intervals. Each node stores information about its interval, such as the sum or minimum.",
        example: "For [2, 4, 1, 7], a sum segment tree stores 14 at the root. Its two children store 6 and 8.",
        question: "If the value 4 changes to 10, what is the new root sum?",
        answer: "20. A standard segment tree updates the affected path in O(log n) time."
    }
];

const library = document.getElementById("lesson-library");
const reader = document.getElementById("lesson-reader");

const searchInput = document.getElementById("lesson-search");
const difficultyFilter = document.getElementById("difficulty-filter");

const allTopics = document.getElementById("all-topics");
const recommendedTopics = document.getElementById("recommended-topics");

const continueSection = document.getElementById("continue-section");
const continueCard = document.getElementById("continue-card");

const completeButton = document.getElementById("complete-lesson");

function readStorage(key, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
        return fallback;
    }
}

function saveStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        console.warn("Could not save lesson progress.");
    }
}

const profile = readStorage("nextsolve.dashboard.profile", null);
const handle = profile?.handle?.toLowerCase() || "guest";

const completedKey = `nextsolve.lessons.completed.${handle}`;
const lastLessonKey = `nextsolve.lessons.last.${handle}`;

const savedLessons = readStorage(completedKey, []);

const completed = new Set(
    Array.isArray(savedLessons)
        ? savedLessons.filter(id => lessons.some(lesson => lesson.id === id))
        : []
);

let lastLesson = readStorage(lastLessonKey, null);
let currentLesson = null;

function createCard(lesson) {
    const card = document.createElement("button");

    card.type = "button";
    card.className = "lesson-card";

    const finished = completed.has(lesson.id);

    card.innerHTML = `
        <span class="card-top">
            <span class="topic-icon">${lesson.icon}</span>

            <span class="difficulty ${lesson.level.toLowerCase()}">
                ${lesson.level}
            </span>
        </span>

        <span class="topic-title">${lesson.name}</span>

        <span class="topic-description">
            ${lesson.description}
        </span>

        <span class="card-bottom ${finished ? "completed" : ""}">
            ${finished ? "✓ Completed · Review" : "Start lesson →"}
        </span>
    `;

    card.addEventListener("click", () => openLesson(lesson));

    return card;
}

function updateProgress() {
    const percentage = Math.round(
        completed.size / lessons.length * 100
    );

    document.getElementById("progress-title").textContent =
        completed.size === lessons.length
            ? "All available lessons completed!"
            : completed.size > 0
                ? "Keep learning"
                : "Start learning";

    document.getElementById("progress-text").textContent =
        `${completed.size} of ${lessons.length} lessons completed`;

    document.getElementById("overall-progress").style.width =
        `${percentage}%`;

    document.getElementById("progress-percent").textContent =
        `${percentage}%`;
}

function renderAllTopics() {
    allTopics.replaceChildren();

    const search = searchInput.value.trim().toLowerCase();
    const difficulty = difficultyFilter.value;

    const filtered = lessons.filter(lesson => {
        const searchableText =
            `${lesson.name} ${lesson.id} ${lesson.description}`.toLowerCase();

        const matchesSearch = searchableText.includes(search);

        const matchesDifficulty =
            difficulty === "all" || lesson.level === difficulty;

        return matchesSearch && matchesDifficulty;
    });

    if (filtered.length === 0) {
        allTopics.textContent = "No matching lessons found.";
        return;
    }

    filtered.forEach(lesson => {
        allTopics.appendChild(createCard(lesson));
    });
}

function renderRecommendations() {
    recommendedTopics.replaceChildren();

    const rating = profile?.rating ?? 800;

    let preferredLevel = "Beginner";

    if (rating >= 1600) {
        preferredLevel = "Advanced";
    } else if (rating >= 1200) {
        preferredLevel = "Intermediate";
    }

    const remaining = lessons.filter(
        lesson => !completed.has(lesson.id)
    );

    const preferred = remaining.filter(
        lesson => lesson.level === preferredLevel
    );

    const others = remaining.filter(
        lesson => lesson.level !== preferredLevel
    );

    const recommendations = [...preferred, ...others].slice(0, 3);

    document.getElementById("recommendation-info").textContent =
        Number.isFinite(profile?.rating)
            ? `Based on your ${profile.rating} Codeforces rating and unfinished lessons.`
            : "Suggested lessons based on your learning progress.";

    if (recommendations.length === 0) {
        recommendedTopics.textContent =
            "You've completed all available lessons.";
        return;
    }

    recommendations.forEach(lesson => {
        recommendedTopics.appendChild(createCard(lesson));
    });
}

function renderContinueLearning() {
    continueCard.replaceChildren();

    const lesson = lessons.find(
        item => item.id === lastLesson
    );

    if (!lesson || completed.has(lesson.id)) {
        continueSection.hidden = true;
        return;
    }

    continueSection.hidden = false;
    continueCard.appendChild(createCard(lesson));

    continueCard.querySelector(".card-bottom").textContent =
        "Continue lesson →";
}

function updateCompleteButton() {
    completeButton.textContent = completed.has(currentLesson.id)
        ? "✓ Completed · Undo"
        : "Mark as completed";
}

function openLesson(lesson) {
    currentLesson = lesson;
    lastLesson = lesson.id;

    saveStorage(lastLessonKey, lastLesson);

    library.hidden = true;
    reader.hidden = false;

    document.getElementById("reader-title").textContent =
        lesson.name;

    const level = document.getElementById("reader-level");

    level.textContent = lesson.level;
    level.className =
        `difficulty ${lesson.level.toLowerCase()}`;

    document.getElementById("reader-concept").textContent =
        lesson.concept;

    document.getElementById("reader-example").textContent =
        lesson.example;

    document.getElementById("reader-question").textContent =
        lesson.question;

    document.getElementById("reader-answer").textContent =
        lesson.answer;

    document.getElementById("answer-box").open = false;

    document.getElementById("practice-topic").href =
        `index.html?topic=${encodeURIComponent(lesson.id)}`;

    updateCompleteButton();

    window.scrollTo(0, 0);
}

function renderLibrary() {
    updateProgress();
    renderAllTopics();
    renderRecommendations();
    renderContinueLearning();
}

completeButton.addEventListener("click", () => {
    if (!currentLesson) return;

    if (completed.has(currentLesson.id)) {
        completed.delete(currentLesson.id);
    } else {
        completed.add(currentLesson.id);
    }

    saveStorage(completedKey, [...completed]);

    updateCompleteButton();
    renderLibrary();
});

document.getElementById("back-to-lessons")
    .addEventListener("click", () => {

        reader.hidden = true;
        library.hidden = false;

        const url = new URL(window.location.href);
        url.searchParams.delete("topic");

        window.history.replaceState(null, "", url);

        renderLibrary();
        window.scrollTo(0, 0);
    });

searchInput.addEventListener("input", renderAllTopics);
difficultyFilter.addEventListener("change", renderAllTopics);

renderLibrary();

const requestedTopic =
    new URLSearchParams(window.location.search).get("topic");

const requestedLesson = lessons.find(
    lesson => lesson.id === requestedTopic
);

if (requestedLesson) {
    openLesson(requestedLesson);
}