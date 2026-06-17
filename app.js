// ============================================
// QA Flow Generator - Main Application Logic
// Powered by Google Gemini API (Free Tier)
// ============================================

// --- STATE ---
let selectedFormat = "structured";
let generatedFlows = [];

// --- DOM ELEMENTS ---
const generateBtn       = document.getElementById("generateBtn");
const requirementsInput = document.getElementById("requirementsInput");
const statusEl          = document.getElementById("status");
const resultsEl         = document.getElementById("results");
const formatBtns        = document.querySelectorAll(".format-btn");

// --- FORMAT SELECTOR ---
formatBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    formatBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    selectedFormat = btn.dataset.format;
  });
});

// --- PROMPTS ---
function getPrompt(requirements, format) {
  if (format === "structured") {
    return `You are a senior QA engineer. Analyze these software requirements and generate comprehensive test flows.

Requirements:
${requirements}

Return ONLY a valid JSON array. No markdown, no explanation, just raw JSON.
Each object must have:
- name: string (short test flow name)
- type: one of "Happy path", "Edge case", "Negative/Error"
- priority: one of "high", "medium", "low"
- preconditions: string (what must be true before the test)
- steps: array of strings (each step the tester takes)
- expected: string (what should happen at the end)

Generate 4-6 flows covering happy paths, edge cases, and error scenarios.`;
  }

  if (format === "playwright") {
    return `You are a senior QA automation engineer. Generate complete Playwright test code in JavaScript for these requirements:

${requirements}

Include imports, describe block, and multiple test cases for happy path and edge cases.
Return ONLY the JavaScript code, no markdown fences, no explanation.`;
  }

  if (format === "gherkin") {
    return `You are a senior QA engineer expert in BDD. Generate Gherkin scenarios for:

${requirements}

Include a Feature block and multiple Scenario blocks covering happy path, edge cases, and error cases.
Return ONLY the Gherkin syntax, no markdown, no explanation.`;
  }
}

// --- CALL GEMINI API (via local server) ---
async function callGemini(prompt) {
  const response = await fetch("http://localhost:3001/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Server error");
  }

  return data.result;
}

// --- RENDER STRUCTURED FLOWS ---
function renderFlows(flows) {
  const highCount  = flows.filter(f => f.priority === "high").length;
  const happyCount = flows.filter(f => f.type === "Happy path").length;

  let html = `
    <div class="summary-row">
      <div class="stat-card">
        <div class="stat-num">${flows.length}</div>
        <div class="stat-label">Total flows</div>
      </div>
      <div class="stat-card">
        <div class="stat-num">${highCount}</div>
        <div class="stat-label">High priority</div>
      </div>
      <div class="stat-card">
        <div class="stat-num">${happyCount}</div>
        <div class="stat-label">Happy paths</div>
      </div>
    </div>
  `;

  flows.forEach(flow => {
    const iconClass = flow.type === "Happy path" ? "icon-happy"
                    : flow.type === "Edge case"  ? "icon-edge"
                    : "icon-error";

    const icon = flow.type === "Happy path" ? "✓"
               : flow.type === "Edge case"  ? "⚠"
               : "✕";

    const priorityClass = `priority-${flow.priority}`;

    const stepsHtml = flow.steps.map((step, i) => `
      <li class="step-item">
        <span class="step-num">${i + 1}.</span>
        <span>${step}</span>
      </li>
    `).join("");

    html += `
      <div class="flow-card">
        <div class="flow-header">
          <div class="flow-icon ${iconClass}">${icon}</div>
          <div class="flow-meta">
            <div class="flow-name">${flow.name}</div>
            <div class="flow-type">${flow.type}</div>
          </div>
          <span class="priority-badge ${priorityClass}">${flow.priority}</span>
        </div>
        <div class="flow-body">
          <div class="section-label">Preconditions</div>
          <p style="font-size:13px; color:#555; line-height:1.5; margin-bottom:4px;">${flow.preconditions}</p>

          <div class="section-label">Steps</div>
          <ul class="steps-list">${stepsHtml}</ul>

          <div class="section-label">Expected outcome</div>
          <div class="expected-box">${flow.expected}</div>
        </div>
      </div>
    `;
  });

  html += `
    <div class="export-row">
      <button class="export-btn" onclick="exportJSON()">⬇ Export JSON</button>
      <button class="export-btn" onclick="copyMarkdown()">⎘ Copy Markdown</button>
    </div>
  `;

  return html;
}

// --- RENDER CODE OUTPUT ---
function renderCode(code) {
  return `
    <div class="flow-card">
      <div class="flow-body">
        <div class="code-block">${code.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</div>
        <div class="export-row" style="margin-top:12px;">
          <button class="export-btn" onclick="copyCode()">⎘ Copy code</button>
        </div>
      </div>
    </div>
  `;
}

// --- MAIN GENERATE FUNCTION ---
async function generate() {
  const requirements = requirementsInput.value.trim();

  if (!requirements) {
    statusEl.textContent = "Please enter some requirements first.";
    return;
  }

  generateBtn.disabled = true;
  generateBtn.textContent = "Generating...";
  statusEl.textContent = "Analyzing your requirements...";
  resultsEl.innerHTML = "";

  try {
    const prompt = getPrompt(requirements, selectedFormat);
    const result = await callGemini(prompt);

    if (selectedFormat === "structured") {
      // Strip any markdown fences Gemini adds
      let cleaned = result
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

      // Find the JSON array boundaries
      const start = cleaned.indexOf("[");
      const end   = cleaned.lastIndexOf("]");

      if (start === -1 || end === -1) {
        throw new Error("Could not find JSON in response. Try again.");
      }

      cleaned = cleaned.slice(start, end + 1);

      const flows    = JSON.parse(cleaned);
      generatedFlows = flows;
      resultsEl.innerHTML = renderFlows(flows);
      statusEl.textContent = `✓ Generated ${flows.length} test flows.`;

    } else {
      resultsEl.innerHTML = renderCode(result);
      statusEl.textContent = "✓ Done!";
    }

  } catch (err) {
    statusEl.textContent = `Error: ${err.message}`;
    console.error(err);
  }

  generateBtn.disabled = false;
  generateBtn.textContent = "Generate Test Flows";
}

// --- EXPORT FUNCTIONS ---
function exportJSON() {
  const blob = new Blob([JSON.stringify(generatedFlows, null, 2)], { type: "application/json" });
  const a    = document.createElement("a");
  a.href     = URL.createObjectURL(blob);
  a.download = "test-flows.json";
  a.click();
}

function copyMarkdown() {
  const md = generatedFlows.map((f, i) => `
## ${i + 1}. ${f.name}
**Type:** ${f.type} | **Priority:** ${f.priority}

**Preconditions:** ${f.preconditions}

**Steps:**
${f.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}

**Expected outcome:** ${f.expected}
  `).join("\n---\n");

  navigator.clipboard.writeText(md);
  statusEl.textContent = "✓ Copied to clipboard!";
}

function copyCode() {
  const code = document.querySelector(".code-block").textContent;
  navigator.clipboard.writeText(code);
  statusEl.textContent = "✓ Code copied!";
}

// --- BUTTON CLICK ---
generateBtn.addEventListener("click", generate);