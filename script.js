const URL = "https://teachablemachine.withgoogle.com/models/DeR7vB6xA/";
let model, webcam, labelContainer, maxPredictions;
let latestPredictions = [];
let modelReady = false;
let playing = false;

const CHOICES = ["rock", "paper", "scissors"];
const EMOJI = { rock: "✊", paper: "✋", scissors: "✌️" };
const BEATS = { rock: "scissors", paper: "rock", scissors: "paper" };

const youScoreEl = document.getElementById("you-score");
const cpuScoreEl = document.getElementById("cpu-score");
const enableBtn = document.getElementById("enable-btn");
const playBtn = document.getElementById("play-btn");
const resetBtn = document.getElementById("reset-btn");
const statusEl = document.getElementById("status");
const statusBig = document.getElementById("status-big");
const statusSub = document.getElementById("status-sub");
const cpuFace = document.getElementById("cpu-face");
const cpuIcon = document.getElementById("cpu-icon");
const webcamContainer = document.getElementById("webcam-container");
const camPlaceholder = document.getElementById("cam-placeholder");
const historyEl = document.getElementById("history");

let youScore = 0, cpuScore = 0;

function normalizeLabel(raw){
  const l = raw.toLowerCase();
  if (l.includes("rock")) return "rock";
  if (l.includes("paper")) return "paper";
  if (l.includes("scis")) return "scissors";
  return l;
}

async function initModel(){
  statusBig.textContent = "Loading...";
  statusSub.textContent = "Fetching the model, one moment";
  const modelURL = URL + "model.json";
  const metadataURL = URL + "metadata.json";

  model = await tmImage.load(modelURL, metadataURL);
  maxPredictions = model.getTotalClasses();

  webcam = new tmImage.Webcam(320, 320, true);
  await webcam.setup();
  await webcam.play();

  camPlaceholder.remove();
  webcamContainer.appendChild(webcam.canvas);

  labelContainer = document.getElementById("label-container");
  labelContainer.innerHTML = "";
  for (let i = 0; i < maxPredictions; i++) {
    const row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML = `
      <div class="bar-name" data-name></div>
      <div class="bar-track"><div class="bar-fill" data-fill></div></div>
      <div class="bar-pct" data-pct>0%</div>
    `;
    labelContainer.appendChild(row);
  }

  modelReady = true;
  playBtn.disabled = false;
  statusBig.textContent = "Ready";
  statusSub.textContent = "Show your best rock, paper or scissors";
  window.requestAnimationFrame(loop);
}

async function loop(){
  if (webcam) webcam.update();
  await predict();
  window.requestAnimationFrame(loop);
}

async function predict(){
  if (!model || !webcam) return;
  const prediction = await model.predict(webcam.canvas);
  latestPredictions = prediction;

  const rows = labelContainer.querySelectorAll(".bar-row");
  prediction.forEach((p, i) => {
    const norm = normalizeLabel(p.className);
    const row = rows[i];
    if (!row) return;
    const nameEl = row.querySelector("[data-name]");
    const fillEl = row.querySelector("[data-fill]");
    const pctEl = row.querySelector("[data-pct]");
    nameEl.textContent = p.className;
    fillEl.className = "bar-fill " + norm;
    const pct = Math.round(p.probability * 100);
    fillEl.style.width = pct + "%";
    pctEl.textContent = pct + "%";
  });
}

function getTopChoice(){
  if (!latestPredictions.length) return null;
  let best = latestPredictions[0];
  for (const p of latestPredictions) if (p.probability > best.probability) best = p;
  return { choice: normalizeLabel(best.className), confidence: best.probability };
}

function pushHistory(result){
  const span = document.createElement("span");
  span.textContent = result === "win" ? "W" : result === "lose" ? "L" : "D";
  span.className = result === "win" ? "w" : result === "lose" ? "l" : "d";
  historyEl.appendChild(span);
  while (historyEl.children.length > 12) historyEl.removeChild(historyEl.firstChild);
}

function setStatus(mode, big, sub){
  statusEl.className = "status " + (mode || "");
  statusBig.textContent = big;
  statusSub.textContent = sub;
}

async function playRound(){
  if (!modelReady || playing) return;
  playing = true;
  playBtn.disabled = true;
  enableBtn.disabled = true;

  webcamContainer.classList.add("scanning");
  cpuFace.classList.add("shaking");
  const shakeFrames = ["✊","✋","✌️"];
  let shakeI = 0;
  const shakeTimer = setInterval(() => {
    cpuIcon.textContent = shakeFrames[shakeI % shakeFrames.length];
    shakeI++;
  }, 140);

  const counts = ["3","2","1","SHOOT!"];
  for (const c of counts){
    setStatus("", c, c === "SHOOT!" ? "Hold your pose!" : "Get your hand ready");
    await new Promise(r => setTimeout(r, 650));
  }

  // sample a few frames right at "shoot" moment, take the most frequent confident read
  const samples = {};
  for (let i = 0; i < 5; i++){
    const top = getTopChoice();
    if (top && top.confidence > 0.55){
      samples[top.choice] = (samples[top.choice] || 0) + 1;
    }
    await new Promise(r => setTimeout(r, 90));
  }

  clearInterval(shakeTimer);
  webcamContainer.classList.remove("scanning");
  cpuFace.classList.remove("shaking");

  let userChoice = null;
  let bestCount = 0;
  for (const [choice, count] of Object.entries(samples)){
    if (count > bestCount){ bestCount = count; userChoice = choice; }
  }

  if (!userChoice){
    setStatus("draw", "No throw detected", "Hold a clearer rock, paper or scissors and try again");
    cpuIcon.textContent = "?";
    playing = false;
    playBtn.disabled = false;
    enableBtn.disabled = false;
    return;
  }

  const cpuChoice = CHOICES[Math.floor(Math.random() * CHOICES.length)];
  cpuIcon.textContent = EMOJI[cpuChoice];

  let result;
  if (userChoice === cpuChoice) result = "draw";
  else if (BEATS[userChoice] === cpuChoice) result = "win";
  else result = "lose";

  if (result === "win"){ youScore++; youScoreEl.textContent = youScore; }
  if (result === "lose"){ cpuScore++; cpuScoreEl.textContent = cpuScore; }

  const label = { win: "You win!", lose: "Machine wins", draw: "Draw" }[result];
  const sub = `You threw ${userChoice} · Machine threw ${cpuChoice}`;
  setStatus(result, label, sub);
  pushHistory(result);

  playing = false;
  playBtn.disabled = false;
  enableBtn.disabled = false;
}

enableBtn.addEventListener("click", async () => {
  enableBtn.disabled = true;
  enableBtn.textContent = "Starting...";
  try {
    await initModel();
    enableBtn.textContent = "Camera On";
  } catch (err) {
    console.error(err);
    enableBtn.disabled = false;
    enableBtn.textContent = "Enable Camera";
    setStatus("lose", "Camera error", "Check camera permissions and try again");
  }
});

playBtn.addEventListener("click", playRound);

resetBtn.addEventListener("click", () => {
  youScore = 0; cpuScore = 0;
  youScoreEl.textContent = 0; cpuScoreEl.textContent = 0;
  historyEl.innerHTML = "";
  setStatus("", "Ready", "Show your best rock, paper or scissors");
});
