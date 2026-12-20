const express = require('express');
const OpenAI = require('openai');
const path = require('path');

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/translate', async (req, res) => {
  const { text, previousLanguage } = req.body || {};
  if (!text || typeof text !== 'string') return res.status(400).json({ error: 'Text is required.' });
  if (!process.env.OPENAI_API_KEY) return res.status(500).json({ error: 'Server API key is not configured.' });

  try {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: `You are a faithful live interpreter. Detect the source language. If source is Japanese, translate to the language identified in previousLanguage. If source is not Japanese, translate naturally and faithfully into Japanese, and set detectedLanguage to the source language. If source is Japanese and previousLanguage is absent or Japanese, use English as target. Do not add commentary, omit nothing, and preserve meaning. Return JSON only: {"detectedLanguage":"English language name","detectedLanguageCode":"BCP-47 code","translation":"translated text","targetLanguage":"language name","targetLanguageCode":"BCP-47 code"}. For non-Japanese input target Japanese (ja-JP). For Japanese input target previousLanguage if supplied. ` },
        { role: 'user', content: JSON.stringify({ text, previousLanguage: previousLanguage || null }) }
      ]
    });
    const parsed = JSON.parse(response.choices[0].message.content);
    res.json(parsed);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Translation failed. Please try again.' });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Chapi Interpreter running on port ${port}`));
