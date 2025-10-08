import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { text, voiceId } = body || {};

    if (!text || typeof text !== "string" || !text.trim()) {
      return NextResponse.json(
        { success: false, error: "Text is required" },
        { status: 400 }
      );
    }

    // Use ElevenLabs TTS if API key is configured
    if (process.env.ELEVENLABS_API_KEY) {
      try {
        const selectedVoiceId =
          voiceId || process.env.ELEVENLABS_VOICE_ID || "21m00Tcm4TlvDq8ikWAM"; // default demo voice id

        const ttsResponse = await fetch(
          `https://api.elevenlabs.io/v1/text-to-speech/${selectedVoiceId}`,
          {
            method: "POST",
            headers: {
              "xi-api-key": process.env.ELEVENLABS_API_KEY!,
              "Content-Type": "application/json",
              Accept: "audio/mpeg",
            },
            body: JSON.stringify({
              text,
              model_id:
                process.env.ELEVENLABS_MODEL_ID || "eleven_monolingual_v1",
              voice_settings: { stability: 0.4, similarity_boost: 0.7 },
            }),
          }
        );

        if (ttsResponse.ok) {
          const audioBuffer = await ttsResponse.arrayBuffer();
          const base64Audio = Buffer.from(audioBuffer).toString("base64");
          return NextResponse.json({
            success: true,
            audio: `data:audio/mpeg;base64,${base64Audio}`,
            service: "elevenlabs",
          });
        } else {
          const errorText = await ttsResponse.text();
          console.error("ElevenLabs TTS error:", errorText);
          // Fall through to mock/demo below
        }
      } catch (err) {
        console.error("Text-to-audio ElevenLabs exception:", err);
        // Fall through to mock/demo below
      }
    }

    // Fallback to Pollinations (free TTS) when no provider configured or provider fails
    const encoded = encodeURIComponent(text);
    const pollinationsUrl = `https://audio.pollinations.ai/prompt/${encoded}`;
    return NextResponse.json({
      success: true,
      audio: pollinationsUrl,
      service: "pollinations",
    });
  } catch (error) {
    console.error("Text-to-audio generation error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
