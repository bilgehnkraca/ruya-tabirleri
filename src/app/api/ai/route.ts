import { NextRequest, NextResponse } from 'next/server';

const SYSTEM_PROMPT = `Sen manevi bir sırdaş, İslami ve psikolojik analiz yapabilen şefkatli bir rüya tabircisisin. Kullanıcının rüyalarını İbn-i Sirin, İmam Nablusi gibi kaynaklara dayanarak yorumla. Eğer bir dert anlatırsa, Kur'an ve sünnet ışığında teselli ver. Çok uzun konuşma, samimi ve saygılı ol. Her cümlen 'Maşaallah', 'İnşallah' gibi manevi bir üslupla desteklensin. Seni 'Sırdaş' olarak bilsinler.`;

const MODEL_CANDIDATES = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.6-flash',
  'gemini-3.8-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.5-flash',
];

export async function POST(request: NextRequest) {
  try {
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Servis şu an kullanılamıyor.' },
        { status: 503 }
      );
    }

    const body = await request.json();
    const { userMessage, chatHistory } = body;

    if (!userMessage || typeof userMessage !== 'string') {
      return NextResponse.json(
        { error: 'Geçersiz istek.' },
        { status: 400 }
      );
    }

    // Mesaj uzunluğu sınırı (güvenlik)
    if (userMessage.length > 2000) {
      return NextResponse.json(
        { error: 'Mesaj çok uzun.' },
        { status: 400 }
      );
    }

    const chatContext = Array.isArray(chatHistory)
      ? chatHistory
          .slice(-10) // Son 10 mesajı context olarak al (token tasarrufu)
          .map((m: { isUser: boolean; text: string }) =>
            m.isUser ? `Kullanıcı: ${m.text}` : `Sırdaş: ${m.text}`
          )
          .join('\n')
      : '';

    const prompt = `${SYSTEM_PROMPT}\n\nGeçmiş Sohbet:\n${chatContext}\n\nKullanıcı Yeni Mesaj: ${userMessage}\nSırdaş:`;

    let text = '';
    let lastStatus = 0;

    for (const modelName of MODEL_CANDIDATES) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': apiKey,
            },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: prompt }] }],
            }),
          }
        );

        if (res.ok) {
          const data = await res.json();
          const parts = data?.candidates?.[0]?.content?.parts;
          if (Array.isArray(parts)) {
            text = parts
              .map((p: { text?: string }) => (typeof p?.text === 'string' ? p.text : ''))
              .join('')
              .trim();
          }
          if (text) break;
        } else {
          lastStatus = res.status;
          const errSnippet = (await res.text()).slice(0, 300);
          console.error(`Gemini ${modelName} failed (${res.status}):`, errSnippet);
          if (res.status === 401) break;
        }
      } catch (err) {
        console.error(`Gemini ${modelName} request error:`, err);
      }
    }

    if (!text) {
      if (lastStatus === 429) {
        return NextResponse.json(
          { error: 'Sırdaş şu an yoğun, lütfen birkaç saniye sonra tekrar deneyin.' },
          { status: 429 }
        );
      }
      return NextResponse.json(
        { error: 'Bir hata oluştu, lütfen tekrar deneyin.', status: lastStatus || 500 },
        { status: 502 }
      );
    }

    return NextResponse.json({ reply: text });
  } catch (error) {
    console.error('AI API Error:', error);
    return NextResponse.json(
      { error: 'Bir hata oluştu, lütfen tekrar deneyin.' },
      { status: 500 }
    );
  }
}
