const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/myeongkyung-web\.vercel\.app$/i,
  /^https:\/\/myeongkyung-web-[a-z0-9-]+\.vercel\.app$/i,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i
];

function isAllowedRequest(req) {
  const origin = req.headers.origin || '';
  const referer = req.headers.referer || '';
  if (origin) {
    return ALLOWED_ORIGIN_PATTERNS.some((re) => re.test(origin));
  }
  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      return ALLOWED_ORIGIN_PATTERNS.some((re) => re.test(refOrigin));
    } catch {
      return false;
    }
  }
  return false;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  if (!isAllowedRequest(req)) {
    return res.status(403).json({ error: '허용되지 않은 출처의 요청입니다.' });
  }

  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const { systemPrompt, prompt } = body;

    if (typeof systemPrompt !== 'string' || typeof prompt !== 'string' || !systemPrompt.trim() || !prompt.trim()) {
      return res.status(400).json({ error: '유효한 요청 본문(systemPrompt, prompt)이 필요합니다.' });
    }

    if (systemPrompt.length > 15000 || prompt.length > 3000) {
      return res.status(413).json({ error: '입력 길이가 허용 한도를 초과했습니다.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({ error: 'Vercel에 GEMINI_API_KEY 환경 변수가 등록되지 않았습니다.' });
    }

    // 원래 사용하시던 3.5 Flash-lite 모델 적용
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;
    const payload = {
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.6, maxOutputTokens: 8000 }
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));

    if (response.ok && data.candidates && data.candidates[0]?.content?.parts?.[0]?.text) {
      return res.status(200).json({ text: data.candidates[0].content.parts[0].text });
    } else {
      return res.status(response.ok ? 500 : response.status).json({ error: data.error?.message || 'AI 응답 생성 실패' });
    }
  } catch (err) {
    return res.status(500).json({ error: err.toString() });
  }
};
