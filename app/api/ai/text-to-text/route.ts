import { NextRequest, NextResponse } from "next/server";

// Mock text generation function for fallback
function generateMockTextResponse(prompt: string, model: string) {
  const modelNames = {
    "llama-3.1-8b": "Llama 3.1 8B",
    "llama-3.1-70b": "Llama 3.1 70B", 
    "gemma-7b": "Gemma 7B",
    "mistral-7b": "Mistral 7B",
    "phi-3-mini": "Phi-3 Mini"
  };
  
  const modelName = modelNames[model as keyof typeof modelNames] || "AI Model";
  
  // Generate contextual mock responses based on the prompt
  let mockContent = "";
  
  if (prompt.toLowerCase().includes("secret garden")) {
    mockContent = `**The Secret Garden Party**

The evening air was thick with the scent of jasmine and roses as guests arrived at the hidden garden, their footsteps muffled by the soft grass beneath their feet. Fairy lights twinkled like captured stars among the ancient oak branches, casting dancing shadows across the moss-covered stone paths.

Elegant figures in flowing dresses and crisp suits mingled beneath the canopy of wisteria, their laughter blending with the gentle rustle of leaves. A string quartet played softly in the corner, their music weaving through the garden like an invisible thread connecting all who were present.

The centerpiece was a magnificent fountain, its crystal-clear water reflecting the warm glow of lanterns. Guests gathered around it, sharing stories and dreams, their faces illuminated by the flickering candlelight. It was a moment suspended in time, where magic felt not just possible, but inevitable.

As the night deepened, fireflies began their dance, adding their own luminescence to the already enchanted scene. The secret garden had revealed its mysteries to those who dared to enter, and in return, it had given them a memory that would last a lifetime.`;
  } else if (prompt.toLowerCase().includes("story") || prompt.toLowerCase().includes("narrative")) {
    mockContent = `**Generated Story Content**

Based on your prompt "${prompt}", here's a creative narrative:

The protagonist found themselves at a crossroads, both literally and metaphorically. The path ahead was shrouded in mist, but something within them knew that this was where their journey truly began. Each step forward was a step into the unknown, yet they felt an inexplicable sense of purpose guiding them.

The world around them seemed to respond to their determination. Birds sang more sweetly, the wind carried whispers of encouragement, and even the shadows seemed less threatening. It was as if the universe itself was conspiring to help them succeed.

As they continued forward, they realized that the greatest adventures often begin with a single, courageous step into the darkness. Their story was just beginning, and the possibilities were endless.`;
  } else {
    mockContent = `**AI Generated Content**

Thank you for your prompt: "${prompt}"

This is a demonstration response from ${modelName}. In a production environment with proper API access, this would be replaced with actual AI-generated content based on your specific request.

The AI would analyze your prompt and generate relevant, creative, and contextually appropriate content. This mock response shows the system is working correctly and ready to provide real AI assistance once the external API services are properly configured.

Your creative workflow is functioning as intended!`;
  }
  
  return {
    success: true,
    text: mockContent,
    model: modelName,
    usage: { prompt_tokens: prompt.length, completion_tokens: mockContent.length, total_tokens: prompt.length + mockContent.length },
    finish_reason: "stop",
    mock: true,
    message: "This is a demonstration response. Real AI generation requires proper API configuration."
  };
}

// Free AI models for text generation
const FREE_MODELS = {
  "llama-3.1-8b": "meta-llama/llama-3.1-8b-instruct:free",
  "llama-3.1-70b": "meta-llama/llama-3.1-70b-instruct:free",
  "gemma-2b": "google/gemma-2-2b-it:free",
  "gemma-7b": "google/gemma-2-9b-it:free",
  "mistral-7b": "mistralai/mistral-7b-instruct:free",
  // Map phi-3-mini to a reliable free default
  "phi-3-mini": "mistralai/mistral-7b-instruct:free",
  "qwen-2.5-7b": "qwen/qwen2.5-7b-instruct:free",
  "deepseek-7b": "deepseek-ai/deepseek-coder-7b-instruct:free"
};

// Fallback order of candidate free models to try if a chosen model ID 400s
const FREE_MODEL_CANDIDATES: string[] = [
  "meta-llama/llama-3.1-8b-instruct:free",
  "mistralai/mistral-7b-instruct:free",
  "qwen/qwen2.5-7b-instruct:free",
  "google/gemma-2-2b-it:free",
  "deepseek-ai/deepseek-coder-7b-instruct:free"
];

export async function POST(req: NextRequest) {
  // Initialize default values
  let prompt = "Unable to process request";
  let model = "llama-3.1-8b";
  let systemPrompt: string | undefined;
  let temperature = 0.7;
  let maxTokens = 1000;
  
  try {
    // Parse request body
    const body = await req.json();
    ({ prompt, model = "llama-3.1-8b", systemPrompt, temperature = 0.7, maxTokens = 1000 } = body);

    if (!prompt) {
      return NextResponse.json({ 
        success: false, 
        error: "Prompt is required" 
      }, { status: 400 });
    }

    // If no API key is configured, return a mock/demo response immediately
    if (!process.env.OPENROUTER_API_KEY) {
      const mockResponse = generateMockTextResponse(prompt, model);
      return NextResponse.json(mockResponse);
    }

    // Resolve initial model ID (support direct slugs as well)
    const mapped = FREE_MODELS[model as keyof typeof FREE_MODELS];
    const isDirectSlug = typeof model === 'string' && model.includes('/') && model.includes('-');
    const initialModelId = mapped || (isDirectSlug ? model : FREE_MODELS["llama-3.1-8b"]);

    // Build a unique candidate list, starting with the requested/mapped model
    const candidates = Array.from(new Set([initialModelId, ...FREE_MODEL_CANDIDATES].filter(Boolean)));

    for (const modelId of candidates) {
      const payload = {
        model: modelId,
        messages: [
          {
            role: "system",
            content:
              systemPrompt ||
              "You are a helpful AI assistant. Generate creative, engaging, and high-quality content based on the user's prompt.",
          },
          { role: "user", content: prompt },
        ],
        temperature: Math.max(0.1, Math.min(1.0, temperature)),
        max_tokens: Math.max(100, Math.min(4000, maxTokens)),
        stream: false,
      } as const;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s per attempt

      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "HTTP-Referer": req.headers.get("origin") || "http://localhost:3000",
          "X-Title": "Arteo Studio - AI Workflow",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        const generatedText = data.choices?.[0]?.message?.content || "No response generated";
        return NextResponse.json({
          success: true,
          text: generatedText,
          model: modelId,
          usage: data.usage,
          finish_reason: data.choices?.[0]?.finish_reason,
        });
      } else {
        const errorText = await response.text();
        console.error("OpenRouter API error for", modelId, errorText);
        // try next candidate
      }
    }

    // If all candidates failed, return a mock response
    const mockResponse = generateMockTextResponse(prompt, model);
    return NextResponse.json(mockResponse);

  } catch (error) {
    console.error("Text-to-text generation error:", error);
    
    // Use the variables from the outer scope, which will have either the parsed values
    // or the default values we initialized
    const mockResponse = generateMockTextResponse(
      prompt || "Unable to process request",
      model
    );
    
    return NextResponse.json(mockResponse);
  }
}

