const state = {
  title: "未命名剧本",
  scenes: [],
  selectedSceneIndex: 0,
  selectedCharacter: "",
  analysis: null
};

const els = {
  aiStatus: document.querySelector("#aiStatus"),
  scriptFile: document.querySelector("#scriptFile"),
  scriptText: document.querySelector("#scriptText"),
  parseBtn: document.querySelector("#parseBtn"),
  sampleBtn: document.querySelector("#sampleBtn"),
  sceneSelect: document.querySelector("#sceneSelect"),
  characterSelect: document.querySelector("#characterSelect"),
  analyzeBtn: document.querySelector("#analyzeBtn"),
  sceneMeta: document.querySelector("#sceneMeta"),
  sceneText: document.querySelector("#sceneText"),
  stateCard: document.querySelector("#stateCard"),
  lineIntentions: document.querySelector("#lineIntentions"),
  emotionCanvas: document.querySelector("#emotionCanvas"),
  emotionLegend: document.querySelector("#emotionLegend"),
  questionInput: document.querySelector("#questionInput"),
  askBtn: document.querySelector("#askBtn"),
  answerBox: document.querySelector("#answerBox")
};

const sampleScript = `《夜归》

第一场 客厅 夜
【林夏一个人坐在沙发上，桌上放着两杯已经凉掉的茶。手机屏幕亮了又灭。】
林夏：你回来得挺早啊。
周远：路上没什么车。
林夏：我还以为你会更晚一点。
周远：临时取消了。
林夏：谁取消了？
周远：客户。你怎么了？
林夏：没怎么。我只是觉得你今天说话特别省。
周远：我累了。
林夏：你每次不想解释的时候，都会说自己累了。
周远：林夏，别这样。
林夏：我哪样？我只是问你去了哪里。

第二场 卧室 深夜
【周远站在门口，林夏背对着他整理衣柜。】
周远：你翻我外套了？
林夏：我只是找钥匙。
周远：你不信我。
林夏：是你先让我不知道该信什么。
周远：有些事我现在不能说。
林夏：那你就继续别说。`;

boot();

function boot() {
  els.aiStatus.textContent = "AI 状态：服务端自动判断";
  refreshModelStatus();
  els.sampleBtn.addEventListener("click", () => {
    els.scriptText.value = sampleScript;
    parseCurrentScript();
  });
  els.parseBtn.addEventListener("click", parseCurrentScript);
  els.scriptFile.addEventListener("change", readSelectedFile);
  els.sceneSelect.addEventListener("change", () => {
    state.selectedSceneIndex = Number(els.sceneSelect.value);
    refreshCharacters();
    renderScene();
  });
  els.characterSelect.addEventListener("change", () => {
    state.selectedCharacter = els.characterSelect.value;
  });
  els.analyzeBtn.addEventListener("click", analyzeSelected);
  els.askBtn.addEventListener("click", askQuestion);
  document.querySelectorAll("[data-question]").forEach((button) => {
    button.addEventListener("click", () => {
      els.questionInput.value = button.dataset.question;
      askQuestion();
    });
  });

  els.scriptText.value = sampleScript;
  parseCurrentScript();
}

async function refreshModelStatus() {
  try {
    const response = await fetch("/api/status");
    const status = await response.json();
    if (status.configured) {
      els.aiStatus.textContent = `AI 状态：通义千问已配置（${status.model}）`;
    } else {
      els.aiStatus.textContent = "AI 状态：未配置，使用本地启发式分析";
    }
  } catch {
    els.aiStatus.textContent = "AI 状态：无法读取服务端配置";
  }
}

async function readSelectedFile() {
  const file = els.scriptFile.files?.[0];
  if (!file) return;
  state.title = file.name.replace(/\.[^.]+$/, "");
  els.scriptText.value = await file.text();
  parseCurrentScript();
}

function parseCurrentScript() {
  const text = els.scriptText.value.trim();
  if (!text) {
    alert("请先上传或粘贴剧本。");
    return;
  }

  state.scenes = parseScript(text);
  state.selectedSceneIndex = 0;
  state.analysis = null;
  refreshSceneOptions();
  refreshCharacters();
  renderScene();
  clearAnalysis();
}

function parseScript(text) {
  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = normalized.split("\n");
  const sceneHeaderPattern = /^(第?[一二三四五六七八九十百千万\d]+[场幕集段节]|scene\s+\d+|s\d+)[\s:：、.-]*(.*)$/i;
  const scenes = [];
  let current = null;
  let preface = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const header = line.match(sceneHeaderPattern);
    if (header) {
      if (current) scenes.push(finalizeScene(current));
      current = {
        title: line,
        rawLines: [],
        lines: [],
        characters: new Set()
      };
      continue;
    }

    if (!current) {
      preface.push(line);
      current = {
        title: "第一场",
        rawLines: [],
        lines: [],
        characters: new Set()
      };
    }

    current.rawLines.push(line);
  }

  if (current) scenes.push(finalizeScene(current));
  if (preface.length && scenes[0]) {
    scenes[0].preface = preface.join("\n");
  }

  return scenes.length ? scenes : [finalizeScene({ title: "第一场", rawLines: [text], lines: [], characters: new Set() })];
}

function finalizeScene(scene) {
  const dialoguePattern = /^([^：:（(【\[][\u4e00-\u9fa5A-Za-z0-9_·\s]{0,16})[：:]\s*(.+)$/;
  const parsedLines = [];

  scene.rawLines.forEach((rawLine, index) => {
    const match = rawLine.match(dialoguePattern);
    if (match) {
      const speaker = match[1].trim();
      const text = match[2].trim();
      scene.characters.add(speaker);
      parsedLines.push({
        id: `${slug(scene.title)}_L${index + 1}`,
        type: "dialogue",
        speaker,
        text,
        raw: rawLine
      });
    } else {
      parsedLines.push({
        id: `${slug(scene.title)}_A${index + 1}`,
        type: "action",
        speaker: "",
        text: rawLine,
        raw: rawLine
      });
    }
  });

  return {
    title: scene.title,
    text: scene.rawLines.join("\n"),
    lines: parsedLines,
    characters: [...scene.characters]
  };
}

function slug(text) {
  return text.replace(/[^\u4e00-\u9fa5A-Za-z0-9]+/g, "_").slice(0, 28) || "scene";
}

function refreshSceneOptions() {
  els.sceneSelect.innerHTML = state.scenes
    .map((scene, index) => `<option value="${index}">${escapeHtml(scene.title)}</option>`)
    .join("");
}

function refreshCharacters() {
  const scene = getSelectedScene();
  const characters = scene?.characters || [];
  els.characterSelect.innerHTML = characters.length
    ? characters.map((character) => `<option value="${escapeHtml(character)}">${escapeHtml(character)}</option>`).join("")
    : `<option value="">未识别角色</option>`;
  state.selectedCharacter = characters[0] || "";
}

function renderScene() {
  const scene = getSelectedScene();
  if (!scene) return;

  els.sceneMeta.textContent = `${scene.title} · ${scene.characters.length} 个角色 · ${scene.lines.filter((line) => line.type === "dialogue").length} 句台词`;
  els.sceneText.innerHTML = scene.lines
    .map((line) => {
      if (line.type === "dialogue") {
        return `<div class="line"><div class="speaker">${escapeHtml(line.speaker)}</div><div>${escapeHtml(line.text)}</div></div>`;
      }
      return `<div class="line stage"><div>动作/说明</div><div>${escapeHtml(line.text)}</div></div>`;
    })
    .join("");
}

async function analyzeSelected() {
  const scene = getSelectedScene();
  const character = els.characterSelect.value;
  if (!scene || !character) {
    alert("请先选择包含角色台词的场景。");
    return;
  }

  setBusy(true, "分析中…这只小剧本脑正在拆潜台词");
  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scriptTitle: state.title,
        scene,
        character,
        previousScenes: state.scenes.slice(Math.max(0, state.selectedSceneIndex - 3), state.selectedSceneIndex),
        followingScenes: state.scenes.slice(state.selectedSceneIndex + 1, state.selectedSceneIndex + 3)
      })
    });
    const data = await response.json();
    if (!response.ok || data.error) throw new Error(data.error || "分析失败");
    state.analysis = data.analysis;
    els.aiStatus.textContent = data.source === "ai" ? "AI 状态：通义千问分析成功" : "AI 状态：本地启发式分析";
    if (data.warning) {
      els.answerBox.classList.remove("empty");
      els.answerBox.textContent = data.warning;
    }
    renderAnalysis(state.analysis);
  } catch (error) {
    alert(error.message);
  } finally {
    setBusy(false);
  }
}

async function askQuestion() {
  const question = els.questionInput.value.trim();
  const scene = getSelectedScene();
  const character = els.characterSelect.value;
  if (!question) return;
  if (!scene || !character) {
    alert("请先选择场景和角色。");
    return;
  }

  els.answerBox.textContent = "思考中…";
  els.answerBox.classList.remove("empty");
  try {
    const response = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, scene, character, analysis: state.analysis })
    });
    const data = await response.json();
    if (!response.ok || data.error) throw new Error(data.error || "提问失败");
    els.answerBox.textContent = data.answer;
  } catch (error) {
    els.answerBox.textContent = error.message;
  }
}

function renderAnalysis(analysis) {
  renderStateCard(analysis.stateCard || {});
  renderLineIntentions(analysis.lineIntentions || []);
  drawEmotionCurve(analysis.emotionCurve || []);
}

function renderStateCard(card) {
  const rows = [
    ["我是谁", card.whoAmI],
    ["规定情境", card.givenCircumstances],
    ["入场前状态", card.beforeSceneState],
    ["本场目标", card.objective],
    ["隐藏情绪", card.hiddenEmotion],
    ["不能说出口", card.cannotSay],
    ["表演重点", card.performanceFocus]
  ];

  els.stateCard.classList.remove("empty");
  els.stateCard.innerHTML = `
    <div class="card-grid">
      ${rows.map(([label, value]) => `<div class="card-item"><strong>${label}</strong>${escapeHtml(value || "待判断")}</div>`).join("")}
      <div class="card-item"><strong>阻碍</strong><div class="tag-list">${toTags(card.obstacles)}</div></div>
      <div class="card-item"><strong>策略</strong><div class="tag-list">${toTags(card.tactics)}</div></div>
    </div>
  `;
}

function renderLineIntentions(items) {
  if (!items.length) {
    els.lineIntentions.textContent = "没有识别到该角色的关键台词。";
    return;
  }

  els.lineIntentions.classList.remove("empty");
  els.lineIntentions.innerHTML = items
    .map((item) => `
      <article class="intention">
        <blockquote>“${escapeHtml(item.text || "")}”</blockquote>
        <dl>
          <dt>表层</dt><dd>${escapeHtml(item.surfaceMeaning || "")}</dd>
          <dt>意图</dt><dd>${escapeHtml(item.realIntention || "")}</dd>
          <dt>潜台词</dt><dd>${escapeHtml(item.subtext || "")}</dd>
          <dt>情绪</dt><dd>${escapeHtml(item.emotion || "")}</dd>
          <dt>策略</dt><dd>${escapeHtml(item.tactic || "")}</dd>
          <dt>影响</dt><dd>${escapeHtml(item.impactOnOther || "")}</dd>
        </dl>
      </article>
    `)
    .join("");
}

function drawEmotionCurve(points) {
  const canvas = els.emotionCanvas;
  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#111118";
  ctx.fillRect(0, 0, width, height);

  if (!points.length) {
    els.emotionLegend.textContent = "等待情绪曲线。";
    return;
  }

  const pad = 46;
  const max = 10;
  ctx.strokeStyle = "#34323b";
  ctx.lineWidth = 1;
  ctx.font = "14px sans-serif";
  ctx.fillStyle = "#b8afa6";

  for (let i = 0; i <= max; i += 2) {
    const y = height - pad - (i / max) * (height - pad * 2);
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(width - pad, y);
    ctx.stroke();
    ctx.fillText(String(i), 14, y + 4);
  }

  const coords = points.map((point, index) => {
    const x = pad + (index / Math.max(points.length - 1, 1)) * (width - pad * 2);
    const y = height - pad - (Number(point.intensity || 1) / max) * (height - pad * 2);
    return { x, y, point };
  });

  const gradient = ctx.createLinearGradient(pad, 0, width - pad, 0);
  gradient.addColorStop(0, "#8be9fd");
  gradient.addColorStop(1, "#ffb86b");
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 4;
  ctx.beginPath();
  coords.forEach((coord, index) => {
    if (index === 0) ctx.moveTo(coord.x, coord.y);
    else ctx.lineTo(coord.x, coord.y);
  });
  ctx.stroke();

  coords.forEach(({ x, y, point }) => {
    ctx.fillStyle = "#ffb86b";
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f6efe7";
    ctx.fillText(point.emotion || "", x - 28, y - 14);
  });

  els.emotionLegend.innerHTML = points
    .map((point) => `<div><strong>${escapeHtml(point.position || "")}</strong>：${escapeHtml(point.emotion || "")}（${escapeHtml(String(point.intensity || ""))}/10）— ${escapeHtml(point.reason || "")}</div>`)
    .join("");
}

function clearAnalysis() {
  state.analysis = null;
  els.stateCard.className = "empty";
  els.stateCard.textContent = "等待生成分析。";
  els.lineIntentions.className = "line-list empty";
  els.lineIntentions.textContent = "等待生成分析。";
  els.answerBox.className = "answer empty";
  els.answerBox.textContent = "等待提问。";
  drawEmotionCurve([]);
}

function getSelectedScene() {
  return state.scenes[state.selectedSceneIndex];
}

function setBusy(isBusy, label = "") {
  els.analyzeBtn.disabled = isBusy;
  els.parseBtn.disabled = isBusy;
  els.askBtn.disabled = isBusy;
  if (label) els.aiStatus.textContent = label;
}

function toTags(items = []) {
  return items.length ? items.map((item) => `<span class="tag">${escapeHtml(item)}</span>`).join("") : `<span class="tag">待判断</span>`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
