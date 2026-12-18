import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const GEMINI_MODEL = 'gemini-4-hydrogen';

const AI_REQUEST_OPTIONS = {
  timeout_ms: 25000,
  retries: { strategy: 'none' as const },
};

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim().replace(/^["']|["']$/g, '');
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function handleGeminiError(err: unknown, res: express.Response) {
  console.error('Gemini API Error:', err);
  const message = err instanceof Error ? err.message : 'Unknown AI service error';
  if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
    return res.status(403).json({
      error: 'Gemini API authentication failed. Please check your GEMINI_API_KEY in Settings > Secrets.',
    });
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429') || message.includes('Rate limit')) {
    return res.status(429).json({
      error: 'Gemini API rate limit or daily Free Tier quota reached. Please wait briefly or check your billing quota in Google AI Studio.',
    });
  }
  if (message.includes('TimeoutError') || message.includes('timed out')) {
    return res.status(504).json({
      error: 'The AI service took too long to respond. Please click Retry.',
    });
  }
  if (message.includes('not configured')) {
    return res.status(500).json({
      error: 'GEMINI_API_KEY is missing in server configuration. Add it in Settings > Secrets.',
    });
  }
  return res.status(502).json({
    error: `AI service error: ${message}`,
  });
}

function safeJsonParse<T>(raw: string | undefined, fallbackMsg: string): T {
  if (!raw) {
    throw new Error(fallbackMsg);
  }
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'learnfly-api' });
});

// 1. Dynamically generate progressive 8-question assessment for any topic
app.post('/api/ai/assessment', async (req, res) => {
  try {
    const topic = String(req.body?.topic || '').trim();
    const category = String(req.body?.category || 'General').trim();
    const previousLevel = req.body?.previousLevel ? String(req.body.previousLevel) : null;

    if (!topic || topic.length > 120) {
      return res.status(400).json({ error: 'Please provide a valid learning topic (1-120 characters).' });
    }

    const ai = getGeminiClient();

    const prompt = [
      `Generate a diagnostic skill assessment with exactly 8 multiple-choice questions for the topic: "${topic}" (category: "${category}").`,
      previousLevel
        ? `The learner previously scored at the "${previousLevel}" level and is retaking to measure growth. Create fresh, non-repetitive questions.`
        : 'Create original diagnostic questions tailored specifically to this topic.',
      'Distribution:',
      '- Questions 1 to 3: difficulty "Beginner" (fundamental terminology and core purpose).',
      '- Questions 4 to 6: difficulty "Intermediate" (practical application, debugging, tradeoffs).',
      '- Questions 7 to 8: difficulty "Advanced" (architecture, internals, optimization, edge cases).',
      'Requirements:',
      '- Order questions strictly from Beginner -> Intermediate -> Advanced.',
      '- Each question must have exactly 4 plausible, distinct answer options (do NOT include "I don\'t know" in the options array; the UI adds it separately).',
      '- Include a concise subtopic label (2-4 words) for gap analysis.',
      '- Include a 1-2 sentence explanation for the correct answer.',
    ].join('\n');

    const interaction = await ai.interactions.create(
      {
        model: GEMINI_MODEL,
        input: prompt,
        system_instruction:
          'You are an expert curriculum architect designing diagnostic skill assessments. Be accurate, clear, and strictly match the requested JSON schema.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    difficulty: { type: 'string', enum: ['Beginner', 'Intermediate', 'Advanced'] },
                    subtopic: { type: 'string' },
                    question: { type: 'string' },
                    options: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                    correctIndex: { type: 'integer' },
                    explanation: { type: 'string' },
                  },
                  required: ['id', 'difficulty', 'subtopic', 'question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['questions'],
          },
        },
      },
      AI_REQUEST_OPTIONS
    );

    const parsed = safeJsonParse<{ questions: Array<Record<string, unknown>> }>(
      interaction.output_text,
      'Empty response from AI while generating assessment.'
    );

    const questions = (parsed.questions || []).slice(0, 10).map((q, idx) => ({
      id: String(q.id || `q_${idx + 1}`),
      difficulty:
        q.difficulty === 'Beginner' || q.difficulty === 'Intermediate' || q.difficulty === 'Advanced'
          ? q.difficulty
          : idx < 3
          ? 'Beginner'
          : idx < 6
          ? 'Intermediate'
          : 'Advanced',
      subtopic: String(q.subtopic || topic).slice(0, 60),
      question: String(q.question || ''),
      options: Array.isArray(q.options) ? q.options.slice(0, 4).map(String) : [],
      correctIndex: typeof q.correctIndex === 'number' ? Math.max(0, Math.min(3, q.correctIndex)) : 0,
      explanation: String(q.explanation || ''),
    }));

    if (questions.length === 0) {
      throw new Error('Assessment generation returned no questions.');
    }

    res.json({ questions });
  } catch (err) {
    handleGeminiError(err, res);
  }
});

// 2. Evaluate assessment performance, detect skill level, gaps, and generate personalized roadmap + in-app guides
app.post('/api/ai/evaluate', async (req, res) => {
  try {
    const topic = String(req.body?.topic || '').trim();
    const category = String(req.body?.category || 'General').trim();
    const learningPreference = String(req.body?.learningPreference || 'balanced');
    const questions = Array.isArray(req.body?.questions) ? req.body.questions : [];
    const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];

    if (!topic || questions.length === 0 || answers.length === 0) {
      return res.status(400).json({ error: 'Missing topic, questions, or answers for evaluation.' });
    }

    const weightByDifficulty: Record<string, number> = {
      Beginner: 1,
      Intermediate: 2,
      Advanced: 3,
    };

    let rawCorrect = 0;
    let earnedWeight = 0;
    let totalWeight = 0;
    let beginnerCorrect = 0;
    let beginnerTotal = 0;
    let intermediateCorrect = 0;
    let intermediateTotal = 0;
    let advancedCorrect = 0;
    let advancedTotal = 0;

    const breakdownLines: string[] = [];

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const a = answers[i];
      const diff = String(q.difficulty || 'Beginner');
      const w = weightByDifficulty[diff] || 1;
      totalWeight += w;

      const selectedIndex = typeof a?.selectedIndex === 'number' ? a.selectedIndex : -1;
      const isCorrect = selectedIndex === q.correctIndex;
      const isDontKnow = selectedIndex === -1;

      if (diff === 'Beginner') {
        beginnerTotal++;
        if (isCorrect) beginnerCorrect++;
      } else if (diff === 'Intermediate') {
        intermediateTotal++;
        if (isCorrect) intermediateCorrect++;
      } else {
        advancedTotal++;
        if (isCorrect) advancedCorrect++;
      }

      if (isCorrect) {
        rawCorrect++;
        earnedWeight += w;
      }

      breakdownLines.push(
        `Q${i + 1} [${diff} | ${q.subtopic}]: ${isDontKnow ? 'Answered "I don\'t know"' : isCorrect ? 'Correct' : 'Incorrect'}`
      );
    }

    const scorePercent = Math.round((rawCorrect / questions.length) * 100);
    const weightedScore = totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : scorePercent;

    // Difficulty-calibrated baseline rule so fundamentals matter:
    let calibratedLevel: 'Beginner' | 'Intermediate' | 'Advanced' = 'Beginner';
    const beginnerRatio = beginnerTotal > 0 ? beginnerCorrect / beginnerTotal : 1;
    const intermediateRatio = intermediateTotal > 0 ? intermediateCorrect / intermediateTotal : 0;
    const advancedRatio = advancedTotal > 0 ? advancedCorrect / advancedTotal : 0;

    if (beginnerRatio < 0.65 || weightedScore < 42) {
      calibratedLevel = 'Beginner';
    } else if (weightedScore >= 75 && intermediateRatio >= 0.65 && advancedRatio >= 0.5) {
      calibratedLevel = 'Advanced';
    } else {
      calibratedLevel = 'Intermediate';
    }

    const ai = getGeminiClient();
    const prompt = [
      `Analyze this diagnostic assessment for topic "${topic}" (category: "${category}", learner preference: "${learningPreference}").`,
      `Performance summary:`,
      `- Raw accuracy: ${rawCorrect}/${questions.length} (${scorePercent}%)`,
      `- Difficulty-weighted score: ${weightedScore}%`,
      `- Beginner accuracy: ${beginnerCorrect}/${beginnerTotal}`,
      `- Intermediate accuracy: ${intermediateCorrect}/${intermediateTotal}`,
      `- Advanced accuracy: ${advancedCorrect}/${advancedTotal}`,
      `- Calibrated level baseline: ${calibratedLevel}`,
      '',
      'Question-by-question results:',
      breakdownLines.join('\n'),
      '',
      'Instructions:',
      '1. Confirm skillLevel ("Beginner", "Intermediate", or "Advanced") accounting for BOTH difficulty and fundamentals.',
      '2. Write a clear 2-sentence diagnostic summary explaining what they know and where to focus.',
      '3. Identify 2-4 specific strongAreas and 2-4 specific weakAreas (knowledge gaps) based on the subtopics.',
      '4. Provide a concrete recommendedStart milestone.',
      '5. Design a 6-step personalized roadmapModules array strictly calibrated to the detected skillLevel:',
      '   - Beginner: start with foundations, syntax/mental models, guided basics. NEVER include advanced architecture or esoteric topics.',
      '   - Intermediate: skip intro basics; focus on practical patterns, debugging, core workflows, and mid-level projects.',
      '   - Advanced: skip fundamentals; focus on system internals, optimization, architecture tradeoffs, and real-world engineering.',
      '6. Design 3 interactive aiTailoredResources (in-app Practice Exercises and Mini Projects) specifically targeting their weakAreas and matching their skillLevel.',
    ].join('\n');

    const interaction = await ai.interactions.create(
      {
        model: GEMINI_MODEL,
        input: prompt,
        system_instruction:
          'You are a senior personalized learning architect. Never overwhelm Beginners with Advanced material, and never bore Advanced learners with Beginner basics. Return valid JSON matching the schema.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              skillLevel: { type: 'string', enum: ['Beginner', 'Intermediate', 'Advanced'] },
              summary: { type: 'string' },
              recommendedStart: { type: 'string' },
              strongAreas: { type: 'array', items: { type: 'string' } },
              weakAreas: { type: 'array', items: { type: 'string' } },
              roadmapModules: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    stepNumber: { type: 'integer' },
                    title: { type: 'string' },
                    description: { type: 'string' },
                    level: { type: 'string', enum: ['Beginner', 'Intermediate', 'Advanced'] },
                    estimatedMinutes: { type: 'integer' },
                    objectives: { type: 'array', items: { type: 'string' } },
                    keyConcepts: { type: 'array', items: { type: 'string' } },
                    practiceTask: { type: 'string' },
                  },
                  required: [
                    'id',
                    'stepNumber',
                    'title',
                    'description',
                    'level',
                    'estimatedMinutes',
                    'objectives',
                    'keyConcepts',
                    'practiceTask',
                  ],
                },
              },
              aiTailoredResources: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    title: { type: 'string' },
                    description: { type: 'string' },
                    skillLevel: { type: 'string', enum: ['Beginner', 'Intermediate', 'Advanced'] },
                    estimatedMinutes: { type: 'integer' },
                    contentType: {
                      type: 'string',
                      enum: ['Practice Exercise', 'Mini Project'],
                    },
                    objectives: { type: 'array', items: { type: 'string' } },
                    interactivePrompt: { type: 'string' },
                  },
                  required: [
                    'id',
                    'title',
                    'description',
                    'skillLevel',
                    'estimatedMinutes',
                    'contentType',
                    'objectives',
                    'interactivePrompt',
                  ],
                },
              },
            },
            required: [
              'skillLevel',
              'summary',
              'recommendedStart',
              'strongAreas',
              'weakAreas',
              'roadmapModules',
              'aiTailoredResources',
            ],
          },
        },
      },
      AI_REQUEST_OPTIONS
    );

    const parsed = safeJsonParse<{
      skillLevel: 'Beginner' | 'Intermediate' | 'Advanced';
      summary: string;
      recommendedStart: string;
      strongAreas: string[];
      weakAreas: string[];
      roadmapModules: Array<Record<string, unknown>>;
      aiTailoredResources: Array<Record<string, unknown>>;
    }>(interaction.output_text, 'Empty evaluation response from AI.');

    const finalLevel =
      parsed.skillLevel === 'Beginner' || parsed.skillLevel === 'Intermediate' || parsed.skillLevel === 'Advanced'
        ? parsed.skillLevel
        : calibratedLevel;

    const roadmapModules = (parsed.roadmapModules || []).slice(0, 8).map((m, idx) => ({
      id: String(m.id || `mod_${idx + 1}`),
      stepNumber: typeof m.stepNumber === 'number' ? m.stepNumber : idx + 1,
      title: String(m.title || `Module ${idx + 1}`).slice(0, 100),
      description: String(m.description || '').slice(0, 400),
      level: finalLevel,
      estimatedMinutes: typeof m.estimatedMinutes === 'number' ? Math.max(10, Math.min(180, m.estimatedMinutes)) : 30,
      completed: false,
      objectives: Array.isArray(m.objectives) ? m.objectives.slice(0, 4).map(String) : [],
      keyConcepts: Array.isArray(m.keyConcepts) ? m.keyConcepts.slice(0, 5).map(String) : [],
      practiceTask: String(m.practiceTask || '').slice(0, 300),
    }));

    const aiTailoredResources = (parsed.aiTailoredResources || []).slice(0, 4).map((r, idx) => ({
      id: `ai_res_${Date.now()}_${idx + 1}`,
      title: String(r.title || `Targeted Practice ${idx + 1}`).slice(0, 120),
      description: String(r.description || '').slice(0, 300),
      skillLevel: finalLevel,
      estimatedMinutes: typeof r.estimatedMinutes === 'number' ? Math.max(10, Math.min(120, r.estimatedMinutes)) : 25,
      contentType: r.contentType === 'Mini Project' ? 'Mini Project' : 'Practice Exercise',
      objectives: Array.isArray(r.objectives) ? r.objectives.slice(0, 3).map(String) : [],
      url: '#ai-practice',
      sourceName: 'LearnFly Interactive Studio',
      origin: 'ai-tailored' as const,
      interactivePrompt: String(r.interactivePrompt || '').slice(0, 400),
    }));

    res.json({
      skillLevel: finalLevel,
      scorePercent,
      weightedScore,
      correctCount: rawCorrect,
      totalQuestions: questions.length,
      summary: String(parsed.summary || '').slice(0, 1200),
      recommendedStart: String(parsed.recommendedStart || '').slice(0, 350),
      strongAreas: (parsed.strongAreas || []).slice(0, 6).map(String),
      weakAreas: (parsed.weakAreas || []).slice(0, 6).map(String),
      roadmapModules,
      aiTailoredResources,
    });
  } catch (err) {
    handleGeminiError(err, res);
  }
});

// 3. AI-Powered Learning Assistant (level-adaptive explanations, Socratic hints, practice questions)
app.post('/api/ai/assistant', async (req, res) => {
  try {
    const topic = String(req.body?.topic || '').trim();
    const skillLevel = String(req.body?.skillLevel || 'Beginner');
    const weakAreas = Array.isArray(req.body?.weakAreas) ? req.body.weakAreas.map(String) : [];
    const strongAreas = Array.isArray(req.body?.strongAreas) ? req.body.strongAreas.map(String) : [];
    const mode = String(req.body?.mode || 'explain');
    const message = String(req.body?.message || '').trim();
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];

    if (!topic || !message) {
      return res.status(400).json({ error: 'Topic and message are required.' });
    }

    const levelGuidance =
      skillLevel === 'Beginner'
        ? 'The learner is a BEGINNER. Use plain everyday language, concrete real-world analogies, short step-by-step examples, and avoid overwhelming jargon.'
        : skillLevel === 'Intermediate'
        ? 'The learner is INTERMEDIATE. Focus on practical implementation patterns, common pitfalls, trade-offs, and hands-on problem solving.'
        : 'The learner is ADVANCED. Provide deep technical rigor, internals, performance trade-offs, edge cases, and architectural reasoning.';

    const modeGuidance: Record<string, string> = {
      explain: 'Explain the requested concept clearly at the learner’s exact level with a practical example.',
      practice:
        'Generate 1 focused practice question or mini challenge tailored to their weak areas. Do NOT reveal the solution yet—invite them to try and offer a hint if requested.',
      hint: 'Give a helpful Socratic hint or guiding question instead of revealing the direct final answer.',
      'next-step': 'Recommend the single highest-leverage next topic or exercise based on their skill level and knowledge gaps.',
      'gap-check': 'Diagnose potential misunderstandings in the learner’s reasoning and address the underlying knowledge gap gently.',
    };

    const systemInstruction = [
      `You are LearnFly's personalized AI Learning Mentor for the topic "${topic}".`,
      levelGuidance,
      `Learner's strong areas: ${strongAreas.length ? strongAreas.join(', ') : 'Developing baseline'}.`,
      `Learner's knowledge gaps: ${weakAreas.length ? weakAreas.join(', ') : 'General exploration'}.`,
      `Current mode: ${modeGuidance[mode] || modeGuidance.explain}`,
      'Formatting: Keep responses structured, concise, scannable with short paragraphs or numbered steps. Never invent fake external URLs.',
    ].join('\n');

    const transcript = history
      .map((m: { role?: string; content?: string }) =>
        `${m.role === 'assistant' ? 'Mentor' : 'Learner'}: ${String(m.content || '').slice(0, 1000)}`
      )
      .join('\n\n');

    const fullPrompt = transcript
      ? `Conversation so far:\n${transcript}\n\nLearner: ${message}`
      : message;

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create(
      {
        model: GEMINI_MODEL,
        input: fullPrompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
      },
      AI_REQUEST_OPTIONS
    );

    res.json({
      reply: interaction.output_text || 'I could not generate a response. Please try phrasing your question again.',
    });
  } catch (err) {
    handleGeminiError(err, res);
  }
});

// 4. Interactive Practice Drill Generator for a specific roadmap module or resource
app.post('/api/ai/practice', async (req, res) => {
  try {
    const topic = String(req.body?.topic || '').trim();
    const moduleTitle = String(req.body?.moduleTitle || '').trim();
    const skillLevel = String(req.body?.skillLevel || 'Beginner');

    if (!topic || !moduleTitle) {
      return res.status(400).json({ error: 'Topic and moduleTitle are required.' });
    }

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create(
      {
        model: GEMINI_MODEL,
        input: `Create 3 targeted practice drill questions for the "${topic}" module "${moduleTitle}" calibrated strictly for a ${skillLevel} learner. Each question must include 4 options, correctIndex (0-3), a Socratic hint (without giving away the answer), and a short explanation.`,
        system_instruction:
          'You are a precision tutor creating short active-recall practice drills. Keep questions practical and matched to the specified skill level.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    question: { type: 'string' },
                    options: { type: 'array', items: { type: 'string' } },
                    correctIndex: { type: 'integer' },
                    hint: { type: 'string' },
                    explanation: { type: 'string' },
                  },
                  required: ['id', 'question', 'options', 'correctIndex', 'hint', 'explanation'],
                },
              },
            },
            required: ['questions'],
          },
        },
      },
      AI_REQUEST_OPTIONS
    );

    const parsed = safeJsonParse<{ questions: Array<Record<string, unknown>> }>(
      interaction.output_text,
      'Empty response from AI while creating practice drill.'
    );

    const questions = (parsed.questions || []).slice(0, 5).map((q, idx) => ({
      id: String(q.id || `drill_${idx + 1}`),
      question: String(q.question || ''),
      options: Array.isArray(q.options) ? q.options.slice(0, 4).map(String) : [],
      correctIndex: typeof q.correctIndex === 'number' ? Math.max(0, Math.min(3, q.correctIndex)) : 0,
      hint: String(q.hint || ''),
      explanation: String(q.explanation || ''),
    }));

    res.json({ questions });
  } catch (err) {
    handleGeminiError(err, res);
  }
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`LearnFly server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
