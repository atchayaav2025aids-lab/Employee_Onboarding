const env = require('../config/env');
const HandbookChunk = require('../models/HandbookChunk');

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

function chunkText(text, chunkSize = 600, overlap = 80) {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const chunks = [];
  let start = 0;
  while (start < cleaned.length) {
    const end = Math.min(start + chunkSize, cleaned.length);
    chunks.push(cleaned.slice(start, end).trim());
    if (end === cleaned.length) break;
    start = Math.max(0, end - overlap);
  }
  return chunks;
}

// Lightweight deterministic local embedding (32-dim) used as fallback when GEMINI_API_KEY is absent
function localEmbedding(text) {
  const dim = 32;
  const vec = new Array(dim).fill(0);
  const tokens = text.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(Boolean);
  for (const tok of tokens) {
    let hash = 0;
    for (let i = 0; i < tok.length; i++) {
      hash = (hash * 31 + tok.charCodeAt(i)) >>> 0;
    }
    vec[hash % dim] += 1;
  }
  const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0)) || 1;
  return vec.map((v) => v / norm);
}

async function embedText(text) {
  if (!env.geminiApiKey) {
    return localEmbedding(text);
  }
  try {
    const response = await fetch(
      `${GEMINI_BASE_URL}/models/text-embedding-004:embedContent?key=${env.geminiApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'models/text-embedding-004',
          content: { parts: [{ text }] },
        }),
      }
    );
    if (!response.ok) {
      return localEmbedding(text);
    }
    const data = await response.json();
    return data?.embedding?.values || localEmbedding(text);
  } catch (_) {
    return localEmbedding(text);
  }
}

async function generateGeminiText(prompt) {
  if (!env.geminiApiKey) {
    return null;
  }
  try {
    const response = await fetch(
      `${GEMINI_BASE_URL}/models/gemini-2.5-flash:generateContent?key=${env.geminiApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3 },
        }),
      }
    );
    if (!response.ok) return null;
    const data = await response.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
  } catch (_) {
    return null;
  }
}

function cosineSimilarity(vecA = [], vecB = []) {
  if (!vecA.length || !vecB.length || vecA.length !== vecB.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  return dot / ((Math.sqrt(normA) * Math.sqrt(normB)) || 1);
}

function keywordOverlapScore(query, content) {
  const qWords = new Set(
    query.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter((w) => w.length > 2)
  );
  if (!qWords.size) return 0;
  const cLower = content.toLowerCase();
  let matches = 0;
  for (const w of qWords) {
    if (cLower.includes(w)) matches++;
  }
  return matches / qWords.size;
}

async function ingestHandbook({ title, department = 'All', text, uploadedBy }) {
  const chunks = chunkText(text);
  if (!chunks.length) {
    throw new Error('Handbook text is empty');
  }

  // Remove previous chunks for the same sourceTitle so re-uploads stay clean
  await HandbookChunk.deleteMany({ sourceTitle: title });

  const docs = [];
  for (let i = 0; i < chunks.length; i++) {
    const embedding = await embedText(chunks[i]);
    docs.push({
      sourceTitle: title,
      department,
      chunkIndex: i,
      content: chunks[i],
      embedding,
      uploadedBy,
    });
  }

  const saved = await HandbookChunk.insertMany(docs);
  return {
    sourceTitle: title,
    department,
    chunksCreated: saved.length,
  };
}

async function retrieveRelevantChunks(question, topK = 3) {
  const allChunks = await HandbookChunk.find().lean();
  if (!allChunks.length) return [];

  const queryVec = await embedText(question);
  const scored = allChunks.map((chunk) => {
    const sim = cosineSimilarity(queryVec, chunk.embedding);
    const kw = keywordOverlapScore(question, chunk.content);
    const score = sim > 0 ? sim * 0.7 + kw * 0.3 : kw;
    return { ...chunk, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}

async function askHandbookAssistant(question) {
  const topChunks = await retrieveRelevantChunks(question, 3);
  if (!topChunks.length) {
    return {
      answer:
        'No company handbook documents have been uploaded yet. Please ask HR to upload a handbook first.',
      sources: [],
    };
  }

  const contextBlock = topChunks
    .map(
      (c, idx) =>
        `[Source ${idx + 1}: ${c.sourceTitle} | Chunk #${c.chunkIndex + 1}]\n${c.content}`
    )
    .join('\n\n');

  const prompt = `You are an Employee Onboarding Assistant. Answer the employee's question using ONLY the provided company handbook excerpts.
If the excerpts do not contain enough information, say so clearly and do not fabricate policies.
Include clear references to the source handbook title and chunk number.

Handbook Excerpts:
${contextBlock}

Question: ${question}`;

  const geminiReply = await generateGeminiText(prompt);
  const fallbackReply = `Based on the company handbook (${topChunks[0].sourceTitle}, Section/Chunk #${
    topChunks[0].chunkIndex + 1
  }): ${topChunks[0].content}`;

  return {
    answer: geminiReply || fallbackReply,
    sources: topChunks.map((c) => ({
      sourceTitle: c.sourceTitle,
      department: c.department,
      chunkIndex: c.chunkIndex + 1,
      excerpt: c.content.slice(0, 180) + (c.content.length > 180 ? '...' : ''),
    })),
  };
}

async function generateHandbookQuiz(sourceTitle, numQuestions = 4) {
  const query = sourceTitle
    ? HandbookChunk.find({ sourceTitle }).sort({ chunkIndex: 1 }).limit(6).lean()
    : HandbookChunk.find().sort({ chunkIndex: 1 }).limit(6).lean();

  const chunks = await query;
  if (!chunks.length) {
    throw new Error('No handbook content found to generate a quiz');
  }

  const context = chunks
    .map((c) => `[${c.sourceTitle} - Chunk #${c.chunkIndex + 1}]: ${c.content}`)
    .join('\n\n');

  const prompt = `Create ${numQuestions} multiple-choice onboarding quiz questions from the handbook text below.
Return ONLY valid JSON array with objects matching this shape:
[
  {
    "question": "...",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": "Option A",
    "sourceCitation": "${chunks[0].sourceTitle} (Chunk #1)"
  }
]

Handbook Text:
${context}`;

  const rawAi = await generateGeminiText(prompt);
  if (rawAi) {
    try {
      const jsonMatch = rawAi.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.slice(0, numQuestions);
        }
      }
    } catch (_) {}
  }

  // Deterministic fallback quiz from chunks
  return chunks.slice(0, numQuestions).map((chunk, idx) => {
    const snippet = chunk.content.split('.').map((s) => s.trim()).find((s) => s.length > 20) || chunk.content.slice(0, 90);
    return {
      question: `According to ${chunk.sourceTitle} (Chunk #${chunk.chunkIndex + 1}), which statement is accurate?`,
      options: [
        snippet,
        'Employees are exempt from all company security and leave policies.',
        'Onboarding tasks never have deadlines.',
        'Company handbooks apply only after 5 years of service.',
      ],
      correctAnswer: snippet,
      sourceCitation: `${chunk.sourceTitle} (Chunk #${chunk.chunkIndex + 1})`,
    };
  });
}

async function recommendLearningResources({ department = 'General', jobRole = 'Associate', skills = [] }) {
  const prompt = `Suggest 4 practical onboarding learning resources for a new hire with:
- Department: ${department}
- Job Role: ${jobRole}
- Skills: ${skills.join(', ') || 'General'}

Return ONLY valid JSON array of objects:
[
  {
    "title": "...",
    "platform": "...",
    "duration": "...",
    "reason": "..."
  }
]`;

  const rawAi = await generateGeminiText(prompt);
  if (rawAi) {
    try {
      const jsonMatch = rawAi.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (_) {}
  }

  const deptLower = `${department} ${jobRole}`.toLowerCase();
  if (deptLower.includes('engineer') || deptLower.includes('dev') || deptLower.includes('tech')) {
    return [
      {
        title: 'Modern Git Workflows & Pull Request Best Practices',
        platform: 'GitHub Docs',
        duration: '45 mins',
        reason: `Essential for ${jobRole} collaboration and code reviews in ${department}.`,
      },
      {
        title: 'OWASP Top 10 & Secure Coding Fundamentals',
        platform: 'OWASP / Web Security Guide',
        duration: '1.5 hours',
        reason: 'Builds security awareness before touching production or staging services.',
      },
      {
        title: 'REST API Design & Automated Testing with Jest',
        platform: 'MDN & Jest Guides',
        duration: '1 hour',
        reason: `Aligned with ${department} service development and quality checks.`,
      },
    ];
  }

  return [
    {
      title: 'Workplace Communication & Cross-Functional Collaboration',
      platform: 'Internal Onboarding Track',
      duration: '40 mins',
      reason: `Helps ${jobRole} ramp up smoothly across ${department}.`,
    },
    {
      title: 'Data Privacy, Confidentiality & Ethics at Work',
      platform: 'Company Compliance Module',
      duration: '30 mins',
      reason: 'Covers core organizational compliance expectations for all new hires.',
    },
  ];
}

module.exports = {
  chunkText,
  embedText,
  ingestHandbook,
  retrieveRelevantChunks,
  askHandbookAssistant,
  generateHandbookQuiz,
  recommendLearningResources,
};
