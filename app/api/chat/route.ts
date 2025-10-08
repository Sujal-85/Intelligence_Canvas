import { NextRequest, NextResponse } from "next/server";

// IMPORTANT: For production, store this only in env vars
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || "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";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const userMessages = Array.isArray(body?.messages) ? body.messages : [];

    const systemPrompt =
      body?.system ||
      "You are Lookover Assistant. Be warm, clear, and helpful. Keep replies concise unless asked for depth."

    const payload = {
      model: body?.model || "meta-llama/Meta-Llama-3.1-8B-Instruct:free",
      messages: [
        { role: "system", content: systemPrompt },
        ...userMessages,
      ],
      temperature: typeof body?.temperature === "number" ? body.temperature : 0.7,
    };

    const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENROUTER_API_KEY}`,
        "HTTP-Referer": req.headers.get("origin") || "http://localhost:3000",
        "X-Title": "Lookover Studio",
      },
      body: JSON.stringify(payload),
    });

    const text = await resp.text();
    let data: any = null;
    try { data = JSON.parse(text); } catch { /* leave as null */ }
    if (!resp.ok) {
      const friendly =
        "I’m having trouble reaching the AI service right now. Please try again in a moment.";
      return NextResponse.json({ ok: false, message: friendly, detail: text });
    }

    const content = data?.choices?.[0]?.message?.content || "Sorry, I couldn’t find a response.";
    return NextResponse.json({ ok: true, message: content });
  } catch (e: any) {
    const friendly = "Something went wrong processing your request. Please try again.";
    return NextResponse.json({ ok: false, message: friendly, detail: e?.message || "Unknown error" });
  }
}


