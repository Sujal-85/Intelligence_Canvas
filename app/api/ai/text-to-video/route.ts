import { NextRequest, NextResponse } from "next/server";

// Free text-to-video services
const VIDEO_SERVICES = {
  "stability": {
    url: "https://api.stability.ai/v1/generation/stable-video-diffusion/text-to-video",
    requiresKey: true
  },
  "runway": {
    url: "https://api.runwayml.com/v1/inference",
    requiresKey: true
  },
  "huggingface": {
    url: "https://api-inference.huggingface.co/models/cerspense/zeroscope_v2_XL",
    requiresKey: true
  }
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { 
      prompt, 
      service = "stability",
      duration = 4,
      fps = 8,
      width = 1024,
      height = 576,
      motion = 0.5,
      seed,
      negativePrompt = ""
    } = body;

    if (!prompt) {
      return NextResponse.json({ 
        success: false, 
        error: "Prompt is required" 
      }, { status: 400 });
    }

    // For now, we'll use a mock response since most video generation services require API keys
    // In production, you would integrate with actual services
    const baseUrl = req.nextUrl.origin;

    // Provider: Stability (SVD) does not support direct text-to-video; compose via Text->Image then Image->Video (img2vid)
    if (service === "stability" && process.env.STABILITY_API_KEY) {
      try {
        // 1) Generate a guiding image from the prompt (use our local text-to-image route; Pollinations by default)
        const imageRes = await fetch(`${baseUrl}/api/ai/text-to-image`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt, service: "pollinations", width, height })
        });
        const imageJson = await imageRes.json();
        if (!imageRes.ok || !imageJson?.success || !imageJson.image) {
          throw new Error("text_to_image_failed");
        }

        // 2) Convert image to video using Stability img2vid via our local route
        const videoRes = await fetch(`${baseUrl}/api/ai/image-to-video`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: imageJson.image,
            service: "stability",
            fps,
            motion,
            seed,
            // duration currently simulated in our img2vid route; included for completeness
            duration
          })
        });
        const videoJson = await videoRes.json();
        if (!videoRes.ok || !videoJson?.success || !videoJson.video) {
          throw new Error("img2vid_failed");
        }

        return NextResponse.json({
          success: true,
          video: videoJson.video,
          service: "stability",
          prompt,
          duration,
          fps,
          width,
          height
        });
      } catch (error) {
        console.error("Stability text→video via img2vid failed:", error);
        // Fall through to other providers / mock
      }
    }

    // Provider: Hugging Face zeroscope_v2_XL (requires HUGGINGFACE_API_KEY)
    if (service === "huggingface" && process.env.HUGGINGFACE_API_KEY) {
      try {
        const hfResponse = await fetch(VIDEO_SERVICES.huggingface.url, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${process.env.HUGGINGFACE_API_KEY}`,
            "Content-Type": "application/json",
            "Accept": "*/*"
          },
          body: JSON.stringify({ inputs: prompt })
        });

        if (!hfResponse.ok) {
          const errText = await hfResponse.text();
          console.error("Hugging Face video API error:", errText);
          throw new Error(`provider_error_${hfResponse.status}`);
        }

        const contentType = hfResponse.headers.get("Content-Type") || "";
        let videoBase64: string | null = null;

        if (contentType.includes("application/json")) {
          // Model might still be loading or returned an error payload
          const j = await hfResponse.json();
          if (j?.error) throw new Error(j.error);
        } else {
          const buffer = await hfResponse.arrayBuffer();
          videoBase64 = Buffer.from(buffer).toString("base64");
        }

        if (!videoBase64) {
          throw new Error("No video generated");
        }

        return NextResponse.json({
          success: true,
          video: `data:video/mp4;base64,${videoBase64}`,
          service: "huggingface",
          duration,
          fps,
          width,
          height
        });
      } catch (error) {
        console.error("Hugging Face text-to-video error:", error);
        // Fall through to mock
      }
    }

    // Mock/demo fallback response
    const demoUrl = "https://samplelib.com/lib/preview/mp4/sample-5s.mp4";
    const mockVideoData = {
      success: true,
      video: demoUrl,
      service: "mock",
      prompt,
      duration,
      fps,
      width,
      height,
      message: `Video generation simulation complete for: "${prompt}". Returning demo video URL.`,
      estimatedTime: Math.ceil(duration * 3),
      status: "completed",
      preview: {
        frames: Math.floor(duration * fps),
        resolution: `${width}x${height}`,
        format: "MP4"
      }
    };

    return NextResponse.json(mockVideoData);

  } catch (error) {
    console.error("Text-to-video generation error:", error);
    return NextResponse.json({ 
      success: false, 
      error: "Internal server error" 
    }, { status: 500 });
  }
}

