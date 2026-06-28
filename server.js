import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const PORT = Number(process.env.PORT || 5177);
const PUBLIC_DIR = join(process.cwd(), "public");
const QWEN_API_KEY = process.env.DASHSCOPE_API_KEY || process.env.QWEN_API_KEY || "";
const QWEN_MODEL = process.env.QWEN_MODEL || "qwen-plus";
const QWEN_BASE_URL = getQwenBaseUrl();
const QWEN_PUBLIC_BASE_URL = "https://dashscope.aliyuncs.com/compatible-mode/v1";
const QWEN_TIMEOUT_MS = Number(process.env.QWEN_TIMEOUT_MS || 120000);

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "POST" && req.url === "/api/analyze") {
      const body = await readJson(req);
      const result = await analyzeScene(body);
      return sendJson(res, 200, result);
    }

    if (req.method === "POST" && req.url === "/api/ask") {
      const body = await readJson(req);
      const result = await answerQuestion(body);
      return sendJson(res, 200, result);
    }

    if (req.method === "GET" && req.url === "/api/status") {
      return sendJson(res, 200, {
        provider: "qwen",
        configured: Boolean(QWEN_API_KEY),
        model: QWEN_MODEL,
        baseUrl: QWEN_BASE_URL
      });
    }

    if (req.method !== "GET") {
      return sendJson(res, 405, { error: "Method not allowed" });
    }

    const urlPath = new URL(req.url || "/", `http://localhost:${PORT}`).pathname;
    const safePath = normalize(urlPath === "/" ? "/index.html" : urlPath).replace(/^(\.\.[/\\])+/, "");
    const filePath = join(PUBLIC_DIR, safePath);
    const content = await readFile(filePath);
    res.writeHead(200, { "Content-Type": mimeTypes[extname(filePath)] || "application/octet-stream" });
    res.end(content);
  } catch (error) {
    if (error.code === "ENOENT") {
      sendJson(res, 404, { error: "Not found" });
      return;
    }

    console.error(error);
    sendJson(res, 500, { error: error.message || "Internal server error" });
  }
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use. Try: PORT=${PORT + 1} npm start`);
    process.exit(1);
  }

  throw error;
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Actor Role Assistant running at http://localhost:${PORT}`);
  console.log(QWEN_API_KEY ? `Qwen enabled with model ${QWEN_MODEL}` : "Qwen disabled: set DASHSCOPE_API_KEY to enable model analysis");
  if (QWEN_API_KEY) console.log(`Qwen base URL: ${QWEN_BASE_URL}`);
});

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString("utf8");
  return text ? JSON.parse(text) : {};
}

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

async function analyzeScene(payload) {
  const { scriptTitle, scene, character, previousScenes = [], followingScenes = [] } = payload;
  if (!scene?.text || !character) {
    return { source: "error", error: "缺少场景或角色。" };
  }

  if (!QWEN_API_KEY) {
    return {
      source: "fallback",
      warning: "未设置 DASHSCOPE_API_KEY，当前使用本地启发式分析。设置环境变量后可启用通义千问。",
      analysis: buildFallbackAnalysis(scene, character, previousScenes, followingScenes)
    };
  }

  try {
    const prompt = buildAnalysisPrompt({ scriptTitle, scene, character, previousScenes, followingScenes });
    const aiText = await callQwen(prompt);
    return {
      source: "ai",
      analysis: parseJsonFromText(aiText, () => buildFallbackAnalysis(scene, character, previousScenes, followingScenes))
    };
  } catch (error) {
    console.error("Qwen analysis failed:", error.message);
    return {
      source: "fallback",
      warning: `AI 请求失败，已自动降级为本地分析：${formatApiError(error)}`,
      analysis: buildFallbackAnalysis(scene, character, previousScenes, followingScenes)
    };
  }
}

async function answerQuestion(payload) {
  const { question, scene, character, analysis } = payload;
  if (!question?.trim()) return { answer: "请先输入一个问题。" };

  if (!QWEN_API_KEY) {
    const objective = analysis?.stateCard?.objective || "先确认角色在本场戏里想得到什么";
    const emotion = analysis?.stateCard?.hiddenEmotion || "隐藏情绪需要结合前置事件判断";
    return {
      source: "fallback",
      answer: `基于当前本地分析：${character} 的核心目标是“${objective}”。如果你问的是情绪来源，优先从“${emotion}”入手；如果你问的是某句台词，建议看它是否在试探、攻击、防御或求助。启用 DASHSCOPE_API_KEY 后，我可以给出更细的场景化回答。`
    };
  }

  const prompt = `你是演员剧本分析助手。请用中文回答演员的问题，回答要短、可表演、具体，不要泛泛总结。

角色：${character}
问题：${question}

当前场景：
${scene?.text || ""}

已有分析 JSON：
${JSON.stringify(analysis || {}, null, 2)}

请直接回答，不要输出 Markdown 大标题。`;

  try {
    return { source: "ai", answer: await callQwen(prompt, false) };
  } catch (error) {
    console.error("Qwen question failed:", error.message);
    const objective = analysis?.stateCard?.objective || "先确认角色在本场戏里想得到什么";
    return {
      source: "fallback",
      answer: `AI 请求失败，先用本地分析回答：这个角色当前最重要的是“${objective}”。\n\n网络原因：${formatApiError(error)}`
    };
  }
}

async function callQwen(prompt, jsonMode = true) {
  try {
    return await requestQwen(QWEN_BASE_URL, prompt, jsonMode);
  } catch (error) {
    if (shouldRetryWithPublicQwenEndpoint(error) && QWEN_BASE_URL !== QWEN_PUBLIC_BASE_URL) {
      console.warn(`Qwen workspace endpoint failed: ${error.message}`);
      console.warn(`Retrying with public endpoint: ${QWEN_PUBLIC_BASE_URL}`);
      return requestQwen(QWEN_PUBLIC_BASE_URL, prompt, jsonMode);
    }

    throw error;
  }
}

async function requestQwen(baseUrl, prompt, jsonMode = true) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), QWEN_TIMEOUT_MS);

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    signal: controller.signal,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${QWEN_API_KEY}`
    },
    body: JSON.stringify({
      model: QWEN_MODEL,
      messages: [
        {
          role: "system",
          content: "你是专业的演员剧本分析助手，输出必须准确、具体、可表演。"
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.4,
      ...(jsonMode ? { response_format: { type: "json_object" } } : {})
    })
  }).finally(() => clearTimeout(timeout));

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error?.message || data.message || "Qwen API request failed");
  }

  return extractChatCompletionText(data);
}

function shouldRetryWithPublicQwenEndpoint(error) {
  return /workspace endpoint is invalid/i.test(error.message || "");
}

function formatApiError(error) {
  if (error.name === "AbortError") {
    return `请求超过 ${QWEN_TIMEOUT_MS / 1000} 秒后自动中止。剧本较长时请设置 QWEN_TIMEOUT_MS=180000 或减少单次分析文本。`;
  }

  if (/aborted/i.test(error.message || "")) {
    return `请求超过 ${QWEN_TIMEOUT_MS / 1000} 秒后自动中止。可以用 QWEN_TIMEOUT_MS=180000 npm start 延长等待时间。`;
  }

  if (error.cause?.code === "UND_ERR_CONNECT_TIMEOUT") {
    return "连接通义千问超时。请检查 QWEN_BASE_URL、WorkspaceId、地域和网络。";
  }

  if (error.message === "fetch failed") {
    return "网络请求失败。请检查网络、代理、DNS 或中转地址。";
  }

  return error.message || "未知错误";
}

function extractChatCompletionText(data) {
  return data.choices?.[0]?.message?.content?.trim() || "";
}

function getQwenBaseUrl() {
  if (process.env.QWEN_BASE_URL) return process.env.QWEN_BASE_URL.replace(/\/$/, "");
  if (process.env.DASHSCOPE_WORKSPACE_ID) {
    return `https://${process.env.DASHSCOPE_WORKSPACE_ID}.cn-beijing.maas.aliyuncs.com/compatible-mode/v1`;
  }
  return "https://dashscope.aliyuncs.com/compatible-mode/v1";
}

function parseJsonFromText(text, fallbackFactory) {
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        return fallbackFactory();
      }
    }
    return fallbackFactory();
  }
}

function buildAnalysisPrompt({ scriptTitle, scene, character, previousScenes, followingScenes }) {
  return `你是“面向演员的剧本情境理解与角色状态可视化辅助系统”的分析引擎。

任务：不要做普通剧情摘要。请帮助演员在短时间内建立可表演的角色状态。

请只输出严格 JSON，不要解释，不要 Markdown。JSON 结构必须如下：
{
  "stateCard": {
    "character": "",
    "sceneTitle": "",
    "whoAmI": "",
    "givenCircumstances": "",
    "beforeSceneState": "",
    "objective": "",
    "obstacles": [],
    "tactics": [],
    "hiddenEmotion": "",
    "cannotSay": "",
    "performanceFocus": ""
  },
  "preEvents": [],
  "relationships": [
    {
      "with": "",
      "surfaceRelation": "",
      "hiddenRelation": "",
      "tension": "",
      "powerBalance": "",
      "changeInScene": ""
    }
  ],
  "lineIntentions": [
    {
      "lineId": "",
      "speaker": "",
      "text": "",
      "surfaceMeaning": "",
      "realIntention": "",
      "subtext": "",
      "emotion": "",
      "tactic": "",
      "impactOnOther": "",
      "isTurningPoint": false
    }
  ],
  "emotionCurve": [
    {
      "position": "",
      "emotion": "",
      "intensity": 1,
      "reason": "",
      "trigger": ""
    }
  ],
  "sceneFunction": {
    "plotFunction": "",
    "relationshipChange": "",
    "revealedInformation": "",
    "foreshadowing": ""
  }
}

分析规则：
1. 只分析角色“${character}”在当前场景中的可表演状态。
2. lineIntentions 只标注该角色的关键台词，最多 8 条。
3. emotionCurve 给 4-6 个节点，intensity 为 1-10。
4. 要区分表面情绪与真实情绪。
5. 输出必须具体，像给演员的排练提示。

剧本标题：${scriptTitle || "未命名剧本"}
当前场景：${scene.title}

前置场景摘要：
${previousScenes.map((item) => `- ${item.title}\n${item.text.slice(0, 1200)}`).join("\n\n") || "无"}

当前场景全文：
${scene.text}

后续场景参考：
${followingScenes.map((item) => `- ${item.title}\n${item.text.slice(0, 800)}`).join("\n\n") || "无"}`;
}

function buildFallbackAnalysis(scene, character, previousScenes, followingScenes) {
  const characterLines = scene.lines.filter((line) => line.speaker === character);
  const otherSpeakers = [...new Set(scene.lines.map((line) => line.speaker).filter((speaker) => speaker && speaker !== character))];
  const lineIntentions = characterLines.slice(0, 8).map((line, index) => ({
    lineId: line.id,
    speaker: line.speaker,
    text: line.text,
    surfaceMeaning: "推进当前对话",
    realIntention: index === 0 ? "建立姿态，观察对方反应" : "争取信息、控制局面或保护自己",
    subtext: "这句话背后可能有未说出口的担心、试探或防御",
    emotion: inferEmotion(line.text, index),
    tactic: inferTactic(line.text, index),
    impactOnOther: "迫使对方回应，并暴露态度",
    isTurningPoint: index === Math.floor(Math.max(characterLines.length - 1, 0) / 2)
  }));

  return {
    stateCard: {
      character,
      sceneTitle: scene.title,
      whoAmI: `我是 ${character}，正在这场戏里处理一个尚未完全解决的关系或事件压力。`,
      givenCircumstances: `${scene.title}。本场出现人物：${scene.characters.join("、") || "未识别"}。`,
      beforeSceneState: previousScenes.length
        ? `我进入本场前刚经历/承接了：${previousScenes.at(-1).title}。情绪不是凭空出现，而是从前一场延续过来。`
        : "缺少前置场景信息，表演时需要先从本场第一句台词和动作判断入场状态。",
      objective: otherSpeakers.length ? `让 ${otherSpeakers[0]} 给出我需要的回应、信息或态度。` : "在本场中完成自己的行动目标，并改变局面。",
      obstacles: otherSpeakers.length
        ? [`${otherSpeakers[0]} 可能回避、隐瞒或抗拒`, "我不能把真实需求完全说出口", "关系压力限制了我的表达方式"]
        : ["缺少明确对手", "信息不足", "内心情绪和外部行动不一致"],
      tactics: ["试探", "施压", "转移", "防御", "逼近真相"],
      hiddenEmotion: "表面行动下面可能压着焦虑、委屈、愤怒或害怕失控",
      cannotSay: "我真正害怕、渴望或怀疑的东西不能直接说出口",
      performanceFocus: "不要只演台词字面意思；每句话都要带着目标去改变对方。"
    },
    preEvents: previousScenes.slice(-3).map((item) => `${item.title}：为本场提供前置压力。`),
    relationships: otherSpeakers.map((speaker) => ({
      with: speaker,
      surfaceRelation: "本场对话关系",
      hiddenRelation: "存在信息差、试探或未明说的情绪",
      tension: "角色之间的真实需求没有完全摊开",
      powerBalance: `${character} 试图通过台词夺回主动权`,
      changeInScene: "关系从普通交流逐渐进入更明确的张力"
    })),
    lineIntentions,
    emotionCurve: [
      { position: "开场", emotion: "观察/压抑", intensity: 3, reason: "角色先判断局面", trigger: "进入场景" },
      { position: "前段", emotion: "试探", intensity: 5, reason: "开始用台词推动对方反应", trigger: characterLines[0]?.text || "第一轮对话" },
      { position: "中段", emotion: "紧张", intensity: 6, reason: "目标受到阻碍", trigger: characterLines[1]?.text || "对方回应不充分" },
      { position: "高潮", emotion: "施压/爆发边缘", intensity: 8, reason: "角色需要改变局面", trigger: characterLines.at(-2)?.text || "冲突升级" },
      { position: "结尾", emotion: "收束/余波", intensity: 6, reason: "行动造成关系变化", trigger: characterLines.at(-1)?.text || "场景结束" }
    ],
    sceneFunction: {
      plotFunction: "推动当前冲突向前一步",
      relationshipChange: "让人物关系中的隐藏压力变得更明显",
      revealedInformation: "暴露角色真正想要或害怕的东西",
      foreshadowing: followingScenes.length ? `可能连接到后续：${followingScenes[0].title}` : "需要结合后续场景继续判断"
    }
  };
}

function inferEmotion(text, index) {
  if (/[？?]/.test(text)) return "试探/怀疑";
  if (/[！!]/.test(text)) return "激动/施压";
  if (text.length < 8) return "克制/保留";
  return index % 2 ? "防御/紧张" : "控制/观察";
}

function inferTactic(text, index) {
  if (/[？?]/.test(text)) return "追问";
  if (/[不没别]/.test(text)) return "拒绝或防御";
  if (index === 0) return "试探";
  return "施压";
}
