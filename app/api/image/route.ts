import { NextRequest, NextResponse } from "next/server";

// Simple proxy to a keyless image endpoint (Pollinations)
// Usage: GET /api/image?prompt=...&width=1024&height=1024&seed=123&model=flux
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const prompt = searchParams.get("prompt");
    if (!prompt || prompt.trim().length === 0) {
      return new NextResponse("Missing prompt", { status: 400 });
    }

    const width = searchParams.get("width") || undefined;
    const height = searchParams.get("height") || undefined;
    const seed = searchParams.get("seed") || undefined;
    const model = searchParams.get("model") || undefined; // e.g., flux, sdxl

    const url = new URL("https://image.pollinations.ai/prompt/" + encodeURIComponent(prompt));
    if (width) url.searchParams.set("width", width);
    if (height) url.searchParams.set("height", height);
    if (seed) url.searchParams.set("seed", seed);
    if (model) url.searchParams.set("model", model);

    const imgResp = await fetch(url.toString(), { cache: "no-store" });
    if (!imgResp.ok) {
      const text = await imgResp.text();
      return NextResponse.json({ ok: false, detail: text }, { status: imgResp.status });
    }

    const arrayBuffer = await imgResp.arrayBuffer();
    return new NextResponse(Buffer.from(arrayBuffer), {
      status: 200,
      headers: {
        "Content-Type": imgResp.headers.get("content-type") || "image/png",
        "Cache-Control": "no-store",
      },
    });
  } catch (e: any) {
    return NextResponse.json({ ok: false, message: e?.message || "Unknown error" }, { status: 500 });
  }
}


