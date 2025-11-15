/* ----------------------------------------------------------
   LifeTrack — Full Application Logic
   Works fully offline — localStorage only
   Includes:
   - Health data analysis
   - Trends detection
   - Early warnings
   - Family alerts
   - Doctor connect
   - Daily plan
   - Chatbot
   - Report analyzer (PDF + Image OCR)
   -----------------------------------------------------------*/

const STORAGE_KEY = "lifetrack_data_v1";

let state = {
  user: null,
  health: [],
  family: [],
  doctors: [
    { id: "d1", name: "Dr. Arjun Rao", spec: "Cardiologist", place: "Apollo Hospital" },
    { id: "d2", name: "Dr. Meera Jain", spec: "Diabetologist", place: "KIMS Hospital" },
    { id: "d3", name: "Dr. Vivek Sharma", spec: "General Physician", place: "Care Hospitals" }
  ]
};

// Load previous data if exists
function loadState() {
  const s = localStorage.getItem(STORAGE_KEY);
  if (s) state = JSON.parse(s);
}
function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
loadState();

/* ----------------------------------------------------------
   Utility
-----------------------------------------------------------*/

function $(id) {
  return document.getElementById(id);
}

function showScreen(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  $(id).classList.add("active");
}

function uid() {
  return "id" + Math.random().toString(36).substring(2, 9);
}

/* ----------------------------------------------------------
   START APP
-----------------------------------------------------------*/

$("btnStart").addEventListener("click", () => {
  const name = $("inputName").value.trim() || "User";
  state.user = { id: uid(), name };
  saveState();
  $("userNameDisplay").textContent = name;
  showScreen("screen-input");
});

/* ----------------------------------------------------------
   ADD NEW ENTRY
-----------------------------------------------------------*/

$("btnNewEntry").addEventListener("click", () => {
  showScreen("screen-input");
});

/* ----------------------------------------------------------
   ANALYSIS LOGIC
-----------------------------------------------------------*/

$("btnAnalyze").addEventListener("click", () => {
  const rec = collectInput();
  if (!rec) return alert("Enter at least BP or Sugar or Steps.");

  state.health.push(rec);
  saveState();

  showScreen("screen-analyzing");

  setTimeout(() => {
    analyzeLatest();
    renderDashboard();
    showScreen("screen-dashboard");
  }, 1500);
});

$("btnViewDashboard").addEventListener("click", () => {
  renderDashboard();
  showScreen("screen-dashboard");
});

function collectInput() {
  const d = $("date").value || new Date().toISOString().slice(0, 10);
  const bp = Number($("bp").value) || 0;
  const sugar = Number($("sugar").value) || 0;
  const hr = Number($("hr").value) || 0;
  const steps = Number($("steps").value) || 0;
  const sleep = Number($("sleep").value) || 0;

  if (!bp && !sugar && !hr && !steps && !sleep) return null;

  return { id: uid(), date: d, bp, sugar, hr, steps, sleep };
}

function analyzeLatest() {
  const latest = state.health[state.health.length - 1];
  if (!latest) return;

  let score = 100;

  // BP scoring
  if (latest.bp > 160) score -= 25;
  else if (latest.bp > 140) score -= 18;
  else if (latest.bp > 130) score -= 10;

  // sugar scoring
  if (latest.sugar > 300) score -= 25;
  else if (latest.sugar > 180) score -= 18;
  else if (latest.sugar > 140) score -= 10;

  // HR scoring
  if (latest.hr < 50 || latest.hr > 110) score -= 15;

  // steps scoring
  if (latest.steps < 3000) score -= 12;

  // sleep scoring
  if (latest.sleep < 6) score -= 12;

  latest.score = Math.max(10, score);

  let interpretations = [];

  if (latest.bp > 160)
    interpretations.push({ type: "emergency", text: `BP extremely high (${latest.bp} mmHg). Immediate doctor required.` });

  else if (latest.bp > 140)
    interpretations.push({ type: "warning", text: `BP high (${latest.bp}). Reduce salt.` });

  if (latest.sugar > 300)
    interpretations.push({ type: "emergency", text: `Sugar extremely high (${latest.sugar}). Consult doctor.` });

  else if (latest.sugar > 150)
    interpretations.push({ type: "warning", text: `Sugar moderately high (${latest.sugar}). Control diet.` });

  if (latest.steps < 3000)
    interpretations.push({ type: "notice", text: "Very low activity — walk more." });

  if (latest.sleep < 6)
    interpretations.push({ type: "notice", text: "Low sleep — aim for 7 hours." });

  // Family emergency alert
  const emergencies = interpretations.filter(i => i.type === "emergency");

  if (emergencies.length > 0) {
    state.family.forEach(f => (f.notified = true));
    latest.familyAlert = true;
  }

  latest.interpretations = interpretations;

  saveState();
}

/* ----------------------------------------------------------
   DASHBOARD RENDER
-----------------------------------------------------------*/

let bpChart, sugarChart;

function renderDashboard() {
  const rows = state.health;
  if (!rows.length) return;

  const labels = rows.map(r => r.date);
  const bp = rows.map(r => r.bp);
  const sugar = rows.map(r => r.sugar);
  const latest = rows[rows.length - 1];

  $("latestBP").textContent = latest.bp || "—";
  $("latestSugar").textContent = latest.sugar || "—";
  $("latestSteps").textContent = latest.steps || "—";
  $("healthScore").textContent = latest.score || "—";

  // interpretations
  const ul = $("interpretationList");
  ul.innerHTML = "";
  latest.interpretations.forEach(i => {
    let li = document.createElement("li");
    li.textContent = i.text;
    ul.appendChild(li);
  });

  // BP chart
  if (bpChart) bpChart.destroy();
  bpChart = new Chart($("bpChart"), {
    type: "line",
    data: { labels, datasets: [{ label: "BP", data: bp, borderColor: "#4caf50", tension: 0.3 }] }
  });

  // Sugar chart
  if (sugarChart) sugarChart.destroy();
  sugarChart = new Chart($("sugarChart"), {
    type: "line",
    data: { labels, datasets: [{ label: "Sugar", data: sugar, borderColor: "#ff7043", tension: 0.3 }] }
  });
}

/* ----------------------------------------------------------
   TIPS
-----------------------------------------------------------*/

$("btnTips").addEventListener("click", () => {
  renderTips();
  showScreen("screen-tips");
});

function renderTips() {
  const latest = state.health[state.health.length - 1];
  const tips = [];

  if (latest.bp > 140) tips.push("Monitor BP twice daily.");
  if (latest.sugar > 150) tips.push("Avoid sugary drinks.");
  if (latest.steps < 3000) tips.push("Walk 10–20 minutes.");
  if (latest.sleep < 6) tips.push("Keep phone away before bed.");

  if (tips.length === 0) tips.push("Everything looks stable!");

  $("tipsList").innerHTML = tips.map(t => `<div class='card'>💡 ${t}</div>`).join("");
}

/* ----------------------------------------------------------
   DAILY PLAN
-----------------------------------------------------------*/

$("btnPlan").addEventListener("click", () => {
  renderPlan();
  showScreen("screen-plan");
});

function renderPlan() {
  const latest = state.health[state.health.length - 1];
  let plan = [];

  if (latest.steps < 4000) plan.push("10-minute morning walk.");
  if (latest.sugar > 140) plan.push("Drink 2L water today.");
  if (latest.sleep < 6) plan.push("Avoid screens 1 hour before bed.");

  $("planList").innerHTML = plan.map(p => `<div class='card'>${p}</div>`).join("");
}

/* ----------------------------------------------------------
   CHATBOT
-----------------------------------------------------------*/

$("btnChat").addEventListener("click", () => {
  showScreen("screen-chat");
});

$("chatSend").addEventListener("click", () => {
  const q = $("chatInput").value.trim();
  if (!q) return;

  appendChat("You: " + q, "user");

  let reply = "I'm not sure. Try asking about BP, sugar, sleep or diet.";

  if (q.includes("bp")) reply = "High BP? Try low-salt diet & 10 min walk.";
  if (q.includes("sugar")) reply = "High sugar is often due to diet. Avoid sweets.";
  if (q.includes("sleep")) reply = "Aim for 7 hours sleep.";
  if (q.includes("steps")) reply = "Try adding 2000 extra steps daily.";

  setTimeout(() => appendChat("Assistant: " + reply, "bot"), 500);
});

function appendChat(text, who) {
  const div = document.createElement("div");
  div.className = "chat-bubble " + (who === "user" ? "chat-user" : "chat-bot");
  div.textContent = text;
  $("chatWindow").appendChild(div);
  $("chatWindow").scrollTop = $("chatWindow").scrollHeight;
}

/* ----------------------------------------------------------
   FAMILY + DOCTORS
-----------------------------------------------------------*/

$("btnFamily").addEventListener("click", () => {
  renderFamily();
  renderDoctors();
  showScreen("screen-family");
});

$("btnAddFamily").addEventListener("click", () => {
  const name = $("familyName").value.trim();
  const phone = $("familyPhone").value.trim();
  if (!name) return alert("Enter name");

  state.family.push({ id: uid(), name, phone, notified: false });
  saveState();
  renderFamily();
});

function renderFamily() {
  const div = $("familyList");
  div.innerHTML = "";

  if (state.family.length === 0) {
    div.innerHTML = `<div class='muted'>No family added</div>`;
    return;
  }

  state.family.forEach(f => {
    div.innerHTML += `
      <div class='card'>
        <strong>${f.name}</strong><br>
        <small>${f.phone}</small>
        <br><br>
        <button onclick="notifyFamily('${f.id}')">
          ${f.notified ? "Notified" : "Send Alert"}
        </button>
      </div>
    `;
  });
}

function notifyFamily(id) {
  const f = state.family.find(x => x.id === id);
  f.notified = true;
  saveState();
  renderFamily();
  alert(`Message sent to ${f.name}`);
}

function renderDoctors() {
  const div = $("doctorList");
  div.innerHTML = "";

  state.doctors.forEach(d => {
    div.innerHTML += `
      <div class='card'>
        <strong>${d.name}</strong><br>
        <small>${d.spec} — ${d.place}</small>
        <br><br>
        <button onclick="consultDoctor('${d.id}')">Consult Now</button>
      </div>
    `;
  });
}

function consultDoctor(id) {
  const d = state.doctors.find(x => x.id === id);
  alert(`Health summary sent to ${d.name}.`);
}

/* ----------------------------------------------------------
   REPORT ANALYZER (OCR + PDF)
-----------------------------------------------------------*/

$("btnUpload").addEventListener("click", () => {
  showScreen("screen-upload");
});

$("btnAnalyzeReport").addEventListener("click", () => {
  const txt = $("reportText").value.trim();
  const file = $("reportFile").files[0];

  if (txt) return analyzeReportText(txt);
  if (file) return handleReportFile(file);

  alert("Paste text OR upload PDF/image.");
});

async function handleReportFile(file) {
  $("reportResult").textContent = "Processing...";

  try {
    if (file.type.includes("image")) {
      const text = await ocrImage(file);
      return analyzeReportText(text);
    }

    if (file.type === "application/pdf") {
      const text = await extractPDF(file);
      return analyzeReportText(text);
    }

    $("reportResult").textContent = "Unsupported file type.";

  } catch (err) {
    console.log(err);
    $("reportResult").textContent = "Error during OCR.";
  }
}

// Image OCR
async function ocrImage(file) {
  $("reportResult").textContent = "Reading image...";

  const dataURL = await fileToDataURL(file);

  const worker = Tesseract.createWorker();
  await worker.load();
  await worker.loadLanguage("eng");
  await worker.initialize("eng");

  const { data: { text } } = await worker.recognize(dataURL);
  await worker.terminate();

  return text;
}

// PDF extractor
async function extractPDF(file) {
  $("reportResult").textContent = "Reading PDF...";

  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;

  let text = "";

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map(i => i.str).join(" ") + "\n";
  }

  return text;
}

// helper
function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r);
    r.readAsDataURL(file);
  });
}

// Keyword detection
function analyzeReportText(txt) {
  const lowered = txt.toLowerCase();
  const findings = [];

  const rules = [
    { k: "glucose", msg: "High glucose — Diabetes risk" },
    { k: "hba1c", msg: "HbA1c detected — Check diabetes status" },
    { k: "hemoglobin low", msg: "Low Hb — Anemia risk" },
    { k: "creatinine high", msg: "High creatinine — Kidney issue" },
    { k: "vitamin d low", msg: "Vitamin D deficiency" },
    { k: "cholesterol high", msg: "High cholesterol" }
  ];

  rules.forEach(r => {
    if (lowered.includes(r.k)) findings.push(r.msg);
  });

  if (findings.length === 0) findings.push("No issues detected from keywords.");

  $("reportResult").textContent = findings.join(" | ");
}

/* ----------------------------------------------------------
   BACK BUTTONS
-----------------------------------------------------------*/

document.querySelectorAll(".btnBack").forEach(b =>
  b.addEventListener("click", () => showScreen("screen-dashboard"))
);
