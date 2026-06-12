const feedbackInput = document.querySelector("#feedbackInput");
const submissionCount = document.querySelector("#submissionCount");
const analyzeButton = document.querySelector("#analyzeButton");
const clearButton = document.querySelector("#clearButton");
const sampleButton = document.querySelector("#sampleButton");
const fileInput = document.querySelector("#feedbackFile");
const metricThemes = document.querySelector("#metricThemes");
const metricUrgent = document.querySelector("#metricUrgent");
const metricSentiment = document.querySelector("#metricSentiment");
const themesList = document.querySelector("#themesList");
const quotesList = document.querySelector("#quotesList");
const briefOutput = document.querySelector("#briefOutput");
const copyButton = document.querySelector("#copyButton");
const exportButton = document.querySelector("#exportButton");
const toast = document.querySelector("#toast");
const canvas = document.querySelector("#pulseCanvas");
const ctx = canvas.getContext("2d");

const sampleFeedback = [
  "The bus stop on Maple Street is too dark at night and seniors do not feel safe waiting there.",
  "We need more weekend youth programs. Teens are hanging around because there is nothing affordable after school.",
  "Trash pickup has been missed on Oak Avenue three times this month and the alley is attracting pests.",
  "The new clinic hours are helpful, but several neighbors still need Spanish-language appointment reminders.",
  "Crosswalk timing by the library is too short for older residents and parents with strollers.",
  "Rent keeps rising and people are scared they will be displaced before winter.",
  "The community garden is great, but water access is unreliable and volunteers need a simple schedule.",
  "There should be more lighting near the park entrance. People avoid it after sunset.",
  "Food pantry lines are long. Families asked for evening pickup because daytime hours conflict with work.",
  "The city website is hard to use on phones, especially for reporting broken streetlights.",
  "Please add benches near the health center. People with mobility issues wait outside for rides.",
  "Residents appreciate the cleanup day and want monthly updates about what requests were fixed."
].join("\n");

const themeSeeds = [
  {
    label: "Transit and Street Safety",
    words: ["bus", "stop", "crosswalk", "traffic", "street", "sidewalk", "lighting", "light", "walk", "signal"]
  },
  {
    label: "Housing Stability",
    words: ["rent", "housing", "landlord", "eviction", "displaced", "shelter", "winter", "affordable"]
  },
  {
    label: "Youth and Family Services",
    words: ["youth", "teen", "child", "children", "school", "program", "after", "family", "families", "parent"]
  },
  {
    label: "Food Access",
    words: ["food", "pantry", "meal", "groceries", "pickup", "hungry", "line", "families"]
  },
  {
    label: "Health and Accessibility",
    words: ["clinic", "health", "appointment", "senior", "seniors", "mobility", "disabled", "bench", "benches"]
  },
  {
    label: "Sanitation and Public Space",
    words: ["trash", "pickup", "alley", "park", "cleanup", "garden", "water", "pests", "volunteers"]
  },
  {
    label: "Communication and Language Access",
    words: ["website", "phone", "updates", "reminders", "spanish", "language", "reporting", "information"]
  }
];

const stopWords = new Set([
  "the",
  "and",
  "for",
  "are",
  "but",
  "with",
  "that",
  "this",
  "from",
  "have",
  "has",
  "was",
  "were",
  "there",
  "their",
  "they",
  "them",
  "need",
  "needs",
  "please",
  "more",
  "because",
  "about",
  "near",
  "after",
  "before",
  "still",
  "into",
  "than",
  "then",
  "been",
  "also",
  "very",
  "will",
  "would",
  "could",
  "should"
]);

const negativeWords = new Set([
  "unsafe",
  "dark",
  "missed",
  "scared",
  "hard",
  "broken",
  "long",
  "conflict",
  "unreliable",
  "avoid",
  "rising",
  "displaced",
  "pests",
  "short",
  "worried"
]);

const positiveWords = new Set([
  "helpful",
  "great",
  "appreciate",
  "fixed",
  "affordable",
  "reliable",
  "safe",
  "simple",
  "clean"
]);

const urgentWords = new Set([
  "unsafe",
  "scared",
  "winter",
  "seniors",
  "senior",
  "children",
  "disabled",
  "mobility",
  "eviction",
  "dark",
  "night",
  "broken",
  "hungry",
  "displaced"
]);

let latestAnalysis = null;

function normalizeWord(word) {
  return word
    .toLowerCase()
    .replace(/[^a-z0-9'-]/g, "")
    .replace(/s$/, "");
}

function splitSubmissions(rawText) {
  const lineItems = rawText
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 12);

  if (lineItems.length > 1) return lineItems;

  return rawText
    .split(/(?<=[.!?])\s+(?=[A-Z])/)
    .map((line) => line.trim())
    .filter((line) => line.length > 12);
}

function tokenize(text) {
  return text
    .toLowerCase()
    .split(/\s+/)
    .map(normalizeWord)
    .filter((word) => word.length > 2 && !stopWords.has(word));
}

function scoreTheme(tokens, seed) {
  const seedWords = new Set(seed.words.map(normalizeWord));
  return tokens.reduce((score, token) => score + (seedWords.has(token) ? 1 : 0), 0);
}

function getSentiment(tokens) {
  const positive = tokens.filter((token) => positiveWords.has(token)).length;
  const negative = tokens.filter((token) => negativeWords.has(token)).length;
  return positive - negative;
}

function getTopKeywords(items, limit = 5) {
  const counts = new Map();
  items.forEach((item) => {
    item.tokens.forEach((token) => counts.set(token, (counts.get(token) || 0) + 1));
  });
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([word]) => word);
}

function chooseFallbackTheme(tokens) {
  const topWord = tokens.find((token) => !urgentWords.has(token)) || "Community Requests";
  return `${topWord.charAt(0).toUpperCase()}${topWord.slice(1)} Concerns`;
}

function analyzeFeedback(rawText) {
  const submissions = splitSubmissions(rawText);
  const groups = new Map();
  let urgentCount = 0;
  let sentimentTotal = 0;

  submissions.forEach((text) => {
    const tokens = tokenize(text);
    const scoredThemes = themeSeeds
      .map((seed) => ({ label: seed.label, score: scoreTheme(tokens, seed) }))
      .sort((a, b) => b.score - a.score);
    const label = scoredThemes[0]?.score > 0 ? scoredThemes[0].label : chooseFallbackTheme(tokens);
    const urgency = tokens.filter((token) => urgentWords.has(token)).length;
    const sentiment = getSentiment(tokens);

    if (urgency > 0) urgentCount += 1;
    sentimentTotal += sentiment;

    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push({ text, tokens, urgency, sentiment });
  });

  const themes = [...groups.entries()]
    .map(([label, items]) => {
      const negative = items.reduce((sum, item) => sum + Math.max(0, -item.sentiment), 0);
      const urgent = items.reduce((sum, item) => sum + item.urgency, 0);
      const score = items.length * 18 + urgent * 16 + negative * 8;
      const keywords = getTopKeywords(items);
      const representative = [...items].sort(
        (a, b) => b.urgency - a.urgency || Math.abs(b.sentiment) - Math.abs(a.sentiment)
      )[0];

      return {
        label,
        count: items.length,
        score,
        urgent,
        sentiment: items.reduce((sum, item) => sum + item.sentiment, 0),
        keywords,
        quote: representative?.text || "",
        summary: buildThemeSummary(label, items.length, keywords, urgent)
      };
    })
    .sort((a, b) => b.score - a.score || b.count - a.count);

  return {
    submissions,
    themes,
    urgentCount,
    tone: sentimentTotal < -1 ? "Concerned" : sentimentTotal > 1 ? "Positive" : "Mixed"
  };
}

function buildThemeSummary(label, count, keywords, urgent) {
  const keywordText = keywords.slice(0, 3).join(", ");
  const urgencyText = urgent > 0 ? " Several comments include urgency or vulnerable-resident signals." : "";
  return `${count} submission${count === 1 ? "" : "s"} clustered around ${label.toLowerCase()}${keywordText ? `, especially ${keywordText}` : ""}.${urgencyText}`;
}

function buildBrief(analysis) {
  if (!analysis || analysis.themes.length === 0) {
    return "Run analysis to generate a concise brief with top concerns, resident impact, and suggested next steps.";
  }

  const topThemes = analysis.themes.slice(0, 3);
  const themeLines = topThemes
    .map((theme, index) => {
      const action = suggestAction(theme);
      return `${index + 1}. ${theme.label}: ${theme.summary} Suggested response: ${action}`;
    })
    .join("\n");

  return `CivicPulse analyzed ${analysis.submissions.length} community submission${analysis.submissions.length === 1 ? "" : "s"} and identified ${analysis.themes.length} priority theme${analysis.themes.length === 1 ? "" : "s"}. Overall tone is ${analysis.tone.toLowerCase()}, with ${analysis.urgentCount} comment${analysis.urgentCount === 1 ? "" : "s"} containing urgency signals.\n\nTop priorities:\n${themeLines}\n\nRecommended next step: assign an owner for the highest-ranked theme, confirm the pattern with frontline staff, and publish a plain-language update for residents within two weeks.`;
}

function suggestAction(theme) {
  const label = theme.label.toLowerCase();
  if (label.includes("transit") || label.includes("street")) return "Share locations with public works and request a safety walk-through.";
  if (label.includes("housing")) return "Route residents to housing support partners and flag displacement risk in leadership reporting.";
  if (label.includes("youth")) return "Test one low-cost evening or weekend program slot with partner organizations.";
  if (label.includes("food")) return "Pilot an evening pickup window and track line length changes.";
  if (label.includes("health") || label.includes("accessibility")) return "Audit appointment access, seating, language support, and mobility barriers.";
  if (label.includes("sanitation") || label.includes("space")) return "Create a service ticket list with dates, locations, and visible follow-up.";
  if (label.includes("communication")) return "Rewrite the resident update in mobile-first language and add translated reminders.";
  return "Review representative quotes with staff and define a small response that can be completed this month.";
}

function renderAnalysis(analysis) {
  latestAnalysis = analysis;
  metricThemes.textContent = analysis.themes.length;
  metricUrgent.textContent = analysis.urgentCount;
  metricSentiment.textContent = analysis.tone;
  briefOutput.textContent = buildBrief(analysis);

  if (analysis.themes.length === 0) {
    themesList.className = "themes-list empty-state";
    quotesList.className = "quotes-list empty-state";
    themesList.innerHTML = "<p>Add feedback and run analysis to see priority clusters.</p>";
    quotesList.innerHTML = "<p>Quotes will appear here after analysis.</p>";
    drawEmptyCanvas();
    return;
  }

  themesList.className = "themes-list";
  quotesList.className = "quotes-list";
  themesList.innerHTML = analysis.themes
    .map(
      (theme, index) => `
      <article class="theme-item">
        <div class="theme-topline">
          <div class="theme-name"><span class="rank">${index + 1}</span>${escapeHtml(theme.label)}</div>
          <span class="theme-score">${Math.round(theme.score)} pts</span>
        </div>
        <p>${escapeHtml(theme.summary)}</p>
        <div class="keyword-row">
          ${theme.keywords.map((word) => `<span class="keyword">${escapeHtml(word)}</span>`).join("")}
        </div>
      </article>
    `
    )
    .join("");

  quotesList.innerHTML = analysis.themes
    .slice(0, 5)
    .map(
      (theme) => `
      <blockquote class="quote">
        <p>${escapeHtml(theme.quote)}</p>
        <span>${escapeHtml(theme.label)}</span>
      </blockquote>
    `
    )
    .join("");

  drawCanvas(analysis.themes);
}

function drawEmptyCanvas() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#fbfdfc";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#607078";
  ctx.font = "600 18px Inter, sans-serif";
  ctx.fillText("Priority visualization will appear after analysis", 42, 145);
}

function drawCanvas(themes) {
  const width = canvas.width;
  const height = canvas.height;
  const palette = ["#1d6b57", "#c85f4a", "#386fa4", "#b68022", "#5f6f52", "#864f6f"];
  const maxScore = Math.max(...themes.map((theme) => theme.score), 1);

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#fbfdfc";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#162023";
  ctx.font = "800 18px Inter, sans-serif";
  ctx.fillText("Priority by theme", 32, 38);
  ctx.font = "600 12px Inter, sans-serif";
  ctx.fillStyle = "#607078";
  ctx.fillText("Frequency + urgency + negative sentiment", 32, 58);

  themes.slice(0, 5).forEach((theme, index) => {
    const y = 92 + index * 34;
    const barWidth = Math.max(28, (theme.score / maxScore) * 350);
    ctx.fillStyle = "#e7efeb";
    roundRect(ctx, 202, y - 15, 370, 20, 7);
    ctx.fill();
    ctx.fillStyle = palette[index % palette.length];
    roundRect(ctx, 202, y - 15, barWidth, 20, 7);
    ctx.fill();
    ctx.fillStyle = "#26363b";
    ctx.font = "700 12px Inter, sans-serif";
    ctx.fillText(trimLabel(theme.label), 32, y);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 11px Inter, sans-serif";
    ctx.fillText(String(theme.count), 212, y);
  });
}

function roundRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

function trimLabel(label) {
  return label.length > 22 ? `${label.slice(0, 21)}...` : label;
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };
    return entities[character];
  });
}

function updateCount() {
  const count = splitSubmissions(feedbackInput.value).length;
  submissionCount.textContent = `${count} item${count === 1 ? "" : "s"}`;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => toast.classList.remove("show"), 2200);
}

function exportCsv() {
  if (!latestAnalysis || latestAnalysis.themes.length === 0) {
    showToast("Run analysis before exporting.");
    return;
  }

  const rows = [
    ["rank", "theme", "submissions", "priority_score", "urgency_signals", "keywords", "representative_quote"],
    ...latestAnalysis.themes.map((theme, index) => [
      index + 1,
      theme.label,
      theme.count,
      Math.round(theme.score),
      theme.urgent,
      theme.keywords.join("|"),
      theme.quote
    ])
  ];
  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "civicpulse-analysis.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function csvCell(value) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

analyzeButton.addEventListener("click", () => {
  const analysis = analyzeFeedback(feedbackInput.value);
  renderAnalysis(analysis);
  showToast(analysis.submissions.length ? "Feedback analyzed." : "Add at least one detailed comment.");
});

clearButton.addEventListener("click", () => {
  feedbackInput.value = "";
  updateCount();
  renderAnalysis({ submissions: [], themes: [], urgentCount: 0, tone: "Neutral" });
});

sampleButton.addEventListener("click", () => {
  feedbackInput.value = sampleFeedback;
  updateCount();
  renderAnalysis(analyzeFeedback(sampleFeedback));
  showToast("Sample feedback loaded.");
});

feedbackInput.addEventListener("input", updateCount);

fileInput.addEventListener("change", async (event) => {
  const [file] = event.target.files;
  if (!file) return;
  feedbackInput.value = await file.text();
  updateCount();
  renderAnalysis(analyzeFeedback(feedbackInput.value));
  showToast(`${file.name} imported.`);
});

copyButton.addEventListener("click", async () => {
  await navigator.clipboard.writeText(briefOutput.textContent.trim());
  showToast("Brief copied.");
});

exportButton.addEventListener("click", exportCsv);

updateCount();
drawEmptyCanvas();
