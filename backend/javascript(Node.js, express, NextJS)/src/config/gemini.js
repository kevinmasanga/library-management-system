
const { GoogleGenAI } = require('@google/genai');
const environment = require('./environment');

if (!environment.gemini.apiKey) {
  throw new Error('GEMINI_API_KEY is missing from environment variables');
}

const gemini = new GoogleGenAI({
  apiKey: environment.gemini.apiKey,
});

module.exports = gemini;
