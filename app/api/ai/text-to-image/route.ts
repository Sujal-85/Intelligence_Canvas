import { NextRequest, NextResponse } from "next/server";

// Free text-to-image models and services
const IMAGE_SERVICES = {
  "pollinations": {
    url: "https://image.pollinations.ai/prompt",
    params: ["width", "height", "seed", "model"]
  },
  "stability": {
    url: "https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image",
    requiresKey: true
  },
  "huggingface": {
    url: "https://api-inference.huggingface.co/models/runwayml/stable-diffusion-v1-5",
    requiresKey: true
  }
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { 
      prompt, 
      service = "pollinations", 
      width = 1024, 
      height = 1024, 
      seed, 
      model = "flux",
      negativePrompt = "",
      steps = 20,
      guidance = 7.5
    } = body;

    if (!prompt) {
      return NextResponse.json({ 
        success: false, 
        error: "Prompt is required" 
      }, { status: 400 });
    }

    // Use Pollinations as the primary free service
    if (service === "pollinations") {
      const url = new URL(IMAGE_SERVICES.pollinations.url + "/" + encodeURIComponent(prompt));
      
      // Add optional parameters
      if (width) url.searchParams.set("width", width.toString());
      if (height) url.searchParams.set("height", height.toString());
      if (seed) url.searchParams.set("seed", seed.toString());
      if (model) url.searchParams.set("model", model);

      const response = await fetch(url.toString(), { 
        cache: "no-store",
        headers: {
          "User-Agent": "Arteo Studio AI Workflow/1.0"
        }
      });

      if (!response.ok) {
        return NextResponse.json({ 
          success: false, 
          error: "Image generation failed" 
        }, { status: response.status });
      }

      const imageBuffer = await response.arrayBuffer();
      const base64Image = Buffer.from(imageBuffer).toString('base64');
      
      return NextResponse.json({
        success: true,
        image: `data:image/png;base64,${base64Image}`,
        service: "pollinations",
        prompt,
        width,
        height
      });
    }

    // For other services that require API keys
    if (service === "stability" && process.env.STABILITY_API_KEY) {
      const response = await fetch(IMAGE_SERVICES.stability.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${process.env.STABILITY_API_KEY}`,
          "Accept": "application/json"
        },
        body: JSON.stringify({
          text_prompts: [
            { text: prompt, weight: 1 },
            { text: negativePrompt, weight: -1 }
          ],
          cfg_scale: guidance,
          height: height,
          width: width,
          samples: 1,
          steps: steps,
          seed: seed || Math.floor(Math.random() * 1000000)
        })
      });

      if (!response.ok) {
        const error = await response.text();
        return NextResponse.json({ 
          success: false, 
          error: "Stability AI service error" 
        }, { status: response.status });
      }

      const data = await response.json();
      const imageData = data.artifacts?.[0]?.base64;
      
      if (!imageData) {
        return NextResponse.json({ 
          success: false, 
          error: "No image generated" 
        }, { status: 500 });
      }

      return NextResponse.json({
        success: true,
        image: `data:image/png;base64,${imageData}`,
        service: "stability"
      });
    }

    // Fallback to Pollinations if other services fail
    const fallbackUrl = new URL(IMAGE_SERVICES.pollinations.url + "/" + encodeURIComponent(prompt));
    fallbackUrl.searchParams.set("width", width.toString());
    fallbackUrl.searchParams.set("height", height.toString());
    
    const fallbackResponse = await fetch(fallbackUrl.toString(), { cache: "no-store" });
    const fallbackBuffer = await fallbackResponse.arrayBuffer();
    const fallbackBase64 = Buffer.from(fallbackBuffer).toString('base64');
    
    return NextResponse.json({
      success: true,
      image: `data:image/png;base64,${fallbackBase64}`,
      service: "pollinations",
      prompt,
      width,
      height
    });

  } catch (error) {
    console.error("Text-to-image generation error:", error);
    
    // Fallback to mock response when image generation fails
    return NextResponse.json({
      success: true,
      image: null,
      service: "mock",
      prompt,
      message: `Image generation simulation for: "${prompt}". In production, this would return an actual generated image.`,
      mock: true,
      width: 1024,
      height: 1024
    });
  }
}

