const Anthropic = require('@anthropic-ai/sdk');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// ── CLIENTES ──
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const AI_PROVIDER = process.env.AI_PROVIDER || 'gemini'; // 'claude' | 'gemini'

/**
 * Genera una respuesta de IA para el bot
 * @param {string} systemPrompt - Instrucciones del bot
 * @param {Array}  history      - Historial de mensajes [{role, content}]
 * @param {string} userMessage  - Mensaje actual del usuario
 * @returns {string} Respuesta del bot
 */
async function generateResponse(systemPrompt, history, userMessage) {
  if (AI_PROVIDER === 'claude') {
    return generateClaude(systemPrompt, history, userMessage);
  }
  return generateGemini(systemPrompt, history, userMessage);
}

// ── CLAUDE ──
async function generateClaude(systemPrompt, history, userMessage) {
  const messages = [
    ...history.map(m => ({ role: m.role, content: m.content })),
    { role: 'user', content: userMessage }
  ];

  const response = await anthropic.messages.create({
    model: 'claude-haiku-3-20240307', // Más barato para bots
    max_tokens: 500,
    system: systemPrompt,
    messages
  });

  return response.content[0].text;
}

// ── GEMINI (GRATIS) ──
async function generateGemini(systemPrompt, history, userMessage) {
  const model = genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    systemInstruction: systemPrompt
  });

  // Construir historial en formato Gemini
  const geminiHistory = history.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }]
  }));

  const chat = model.startChat({ history: geminiHistory });
  const result = await chat.sendMessage(userMessage);
  return result.response.text();
}

/**
 * Detecta si el mensaje coincide con alguna FAQ
 * Matching simple por palabras clave
 */
function matchFAQ(message, faqs) {
  const msgLower = message.toLowerCase();
  for (const faq of faqs) {
    const keywords = faq.question.toLowerCase().split(/[\s,?¿!¡]+/).filter(w => w.length > 3);
    const matches = keywords.filter(kw => msgLower.includes(kw));
    if (matches.length >= Math.ceil(keywords.length * 0.5)) {
      return faq;
    }
  }
  return null;
}

module.exports = { generateResponse, matchFAQ };
