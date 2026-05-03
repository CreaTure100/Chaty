import express from 'express';
import cors from 'cors';

const app = express();
const PORT = 3005;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Proxy endpoint for OpenAI Chat Completions
app.post('/api/chat', async (req, res) => {
  const { messages, apiKey } = req.body;

  if (!apiKey) {
    return res.status(400).json({ error: 'API key is required' });
  }

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'Messages array is required' });
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages,
        temperature: 0.8,
        max_tokens: 1024,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return res.status(response.status).json({
        error: errorData.error?.message || `OpenAI API error: ${response.status}`,
      });
    }

    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: 'Failed to connect to OpenAI API' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Chaty proxy server running on http://localhost:${PORT}`);
});
