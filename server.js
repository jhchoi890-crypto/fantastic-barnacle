const express = require('express');
const path = require('path');
const cors = require('cors');
// Render는 Node.js 18 이상을 사용하므로 fetch가 내장되어 있습니다.

const app = express();
const PORT = process.env.PORT || 3000;

// 미들웨어 설정
app.use(cors());
app.use(express.json());

// 정적 파일 서빙 (React 빌드 결과물)
// React 빌드 파일이 'dist' 폴더에 있다고 가정합니다 (Vite 기본값)
app.use(express.static(path.join(__dirname, 'dist')));

// API 엔드포인트: 클라이언트 요청을 받아 Google Gemini API로 전달
app.post('/api/analyze', async (req, res) => {
  const { userAnswer, systemPrompt } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'Server configuration error: API Key missing' });
  }

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: userAnswer }]
        }],
        systemInstruction: {
          parts: [{ text: systemPrompt }]
        }
      })
    });

    const data = await response.json();

    if (data.error) {
      throw new Error(data.error.message);
    }

    const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    res.json({ result: resultText });

  } catch (error) {
    console.error('Gemini API Error:', error);
    res.status(500).json({ error: 'AI 분석 중 오류가 발생했습니다.' });
  }
});

// 그 외 모든 요청은 React 앱(index.html)으로 전달 (SPA 라우팅 지원)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});