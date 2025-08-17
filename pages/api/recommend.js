// pages/api/recommend.js
import fs from "fs";
import path from "path";

async function callGemini(systemPrompt, userPrompt) {
  const GEMINI_KEY = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-1.5-flash";

  if (!GEMINI_KEY) {
    throw new Error("GEMINI_API_KEY missing from environment variables");
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_KEY}`;

  const body = {
    contents: [
      {
        parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }]
      }
    ],
    generation_config: {
      temperature: 0.0
    }
  };

  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  const status = resp.status;
  const data = await resp.json().catch(() => null);

  if (!resp.ok) {
    throw new Error(`Gemini API error (status ${status}): ${JSON.stringify(data)}`);
  }

  const candidateText =
    data?.candidates?.[0]?.content?.parts?.[0]?.text ??
    data?.candidates?.[0]?.content?.parts?.map(p => p.text).join(" ") ??
    null;

  if (!candidateText) {
    throw new Error("Gemini returned no candidate text: " + JSON.stringify(data));
  }

  return candidateText;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Only POST allowed" });
  }

  const { jobDescription } = req.body || {};
  if (!jobDescription || jobDescription.trim().length < 10) {
    return res.status(400).json({ error: "Please provide a jobDescription (>=10 chars)" });
  }

  const qPath = path.join(process.cwd(), "data", "questions.json");
  const qRaw = fs.readFileSync(qPath, "utf8");
  const questionBank = JSON.parse(qRaw);

  const systemPrompt = `You are a helpful assistant that extracts main required skills/keywords from a job description for software engineering roles. Output ONLY a JSON object with the key "skills" whose value is an array of skill strings (like ["React","Node.js","SQL"]). No extra commentary.`;
  const userPrompt = `Job description:\n\n${jobDescription}\n\nReturn the top skills as JSON. Example: {"skills":["React","Node.js","SQL"]}`;

  try {
    const modelText = await callGemini(systemPrompt, userPrompt);

    let skills = [];
    try {
      const parsed = JSON.parse(modelText);
      if (Array.isArray(parsed.skills)) {
        skills = parsed.skills.map(s => String(s).trim()).filter(Boolean);
      }
    } catch (e) {
      const fallback = modelText
        .replace(/[\r\n]+/g, " ")
        .split(/[:,\[\]\{\}]/)
        .join(",")
        .split(",")
        .map(s => s.trim())
        .filter(Boolean);
      skills = fallback.slice(0, 8);
    }

    const suggestions = [];
    const bankKeys = Object.keys(questionBank);

    for (const skill of skills) {
      const lc = skill.toLowerCase();
      let matched = bankKeys.find(k => k.toLowerCase() === lc);
      if (!matched) matched = bankKeys.find(k => lc.includes(k.toLowerCase()) || k.toLowerCase().includes(lc));
      if (matched) {
        suggestions.push({ skill: matched, questions: questionBank[matched] });
      } else {
        suggestions.push({ skill, questions: [] });
      }
    }

    if (suggestions.length === 0) {
      const jdLower = jobDescription.toLowerCase();
      for (const key of bankKeys) {
        if (jdLower.includes(key.toLowerCase())) {
          suggestions.push({ skill: key, questions: questionBank[key] });
        }
      }
    }

    return res.status(200).json({
      skills,
      suggestions,
      model_preview: modelText.slice(0, 400)
    });
  } catch (err) {
    console.error("[recommend] error:", err);
    return res.status(500).json({ error: String(err.message || err) });
  }
}
