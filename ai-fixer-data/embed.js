// embed.js
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);

async function embedText(text) {
  const embeddingModel = genAI.getGenerativeModel({ model: 'embedding-001' });

  const result = await embeddingModel.embedContent({
    content: text,
    taskType: 'RETRIEVAL_DOCUMENT',
    title: 'seo-optimization'
  });

  return result.embedding.values;
}

module.exports = { embedText };
