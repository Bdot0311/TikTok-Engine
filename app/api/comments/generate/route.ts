import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { CommentStyle, GeneratedComment } from "@/lib/types";
import { generateId } from "@/lib/utils";

const client = new Anthropic();

const STYLE_DESCRIPTIONS: Record<CommentStyle, string> = {
  question: "Ask a genuinely curious question about something in the video that opens conversation and drives replies. Make it feel like you're a viewer who wants to know more.",
  value_add: "Share a useful insight, tip, or piece of information that adds genuine value to what the video discusses. Sound knowledgeable and helpful.",
  curiosity_hook: "Write a comment that creates intrigue or mystery — hint at something interesting without fully revealing it, making others want to find out more.",
  soft_cta: "Subtly guide interest toward a related product or solution WITHOUT naming it directly. Plant the seed of curiosity. Sound like a satisfied customer sharing experience, not a marketer.",
};

interface GenerateRequest {
  videoTopic: string;
  audience: string;
  affiliateAngle: string;
  niche: string;
  styles: CommentStyle[];
  count?: number;
}

export async function POST(req: NextRequest) {
  try {
    const body: GenerateRequest = await req.json();
    const { videoTopic, audience, affiliateAngle, niche, styles, count = 1 } = body;

    if (!videoTopic || !audience) {
      return NextResponse.json({ error: "videoTopic and audience are required" }, { status: 400 });
    }

    const activeStyles = styles.length > 0 ? styles : (["question", "value_add", "curiosity_hook", "soft_cta"] as CommentStyle[]);

    const styleInstructions = activeStyles
      .map((s, i) => `${i + 1}. **${s}**: ${STYLE_DESCRIPTIONS[s]}`)
      .join("\n");

    const prompt = `You are an expert TikTok engagement strategist for affiliate marketing. Generate authentic, human-like comments for a TikTok video.

**Video Topic:** ${videoTopic}
**Target Audience:** ${audience}
**Niche:** ${niche}
**Affiliate Angle:** ${affiliateAngle || "General interest"}

Generate exactly ${activeStyles.length * count} unique comments — ${count} for each of these styles:

${styleInstructions}

**Critical Rules:**
- Sound 100% human and organic — avoid any robotic or template-like language
- Be specific to the video topic, not generic
- Never use phrases like "great video", "love this content", "amazing creator"
- Keep each comment 1–3 sentences
- Use natural TikTok language and tone (casual, direct, genuine)
- For soft_cta: NEVER name the product directly — create curiosity through experience
- Each comment must be distinct in structure and wording
- No emojis unless absolutely natural to the tone

Return a valid JSON array with exactly ${activeStyles.length * count} objects. Each object must have:
- "text": the comment text
- "style": one of ${JSON.stringify(activeStyles)}
- "reasoning": 1 sentence explaining why this comment works

JSON only. No markdown, no explanation outside the JSON.`;

    let comments: GeneratedComment[] = [];

    if (!process.env.ANTHROPIC_API_KEY) {
      comments = generateFallbackComments(activeStyles, videoTopic, count);
    } else {
      const message = await client.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 1024,
        messages: [{ role: "user", content: prompt }],
      });

      const text = message.content[0].type === "text" ? message.content[0].text : "";
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (!jsonMatch) throw new Error("No JSON array found in response");

      const parsed = JSON.parse(jsonMatch[0]) as Array<{
        text: string;
        style: CommentStyle;
        reasoning: string;
      }>;

      comments = parsed.map((c) => ({
        id: generateId(),
        text: c.text,
        style: c.style,
        reasoning: c.reasoning,
        similarityScore: 0,
        isFlagged: false,
      }));
    }

    return NextResponse.json({ comments });
  } catch (err) {
    console.error("Comment generation error:", err);
    return NextResponse.json(
      { error: "Failed to generate comments. Check API key and try again." },
      { status: 500 }
    );
  }
}

function generateFallbackComments(
  styles: CommentStyle[],
  topic: string,
  count: number
): GeneratedComment[] {
  const fallbacks: Record<CommentStyle, string[]> = {
    question: [
      `How long did it take you to actually see results with this? Asking for real.`,
      `Wait — has anyone tried this on ${topic}? Genuinely curious if it transfers.`,
      `Is this something you have to do every day or does it compound over time?`,
    ],
    value_add: [
      `The part most people miss about ${topic} is consistency in the first 30 days. After that it's almost automatic.`,
      `I've been researching this for months — the approach here actually aligns with what the experts recommend.`,
      `What makes this work is the compounding effect. Most people quit right before it clicks.`,
    ],
    curiosity_hook: [
      `There's a version of this that works 3x faster and almost nobody talks about it…`,
      `I started with exactly this and ended up down a rabbit hole I never expected. Worth it though.`,
      `The results people aren't sharing publicly are way more interesting than what's in the comments.`,
    ],
    soft_cta: [
      `I switched my whole routine after I found something that actually addressed the root cause. Game changer for real.`,
      `Been at this for 6 months and wish someone had pointed me to the right resource earlier. Would've saved so much time.`,
      `The thing that finally worked for me was finding something specifically designed for this — not a general solution.`,
    ],
  };

  const comments: GeneratedComment[] = [];
  for (const style of styles) {
    for (let i = 0; i < count; i++) {
      const pool = fallbacks[style];
      comments.push({
        id: generateId(),
        text: pool[i % pool.length],
        style,
        reasoning: `Fallback comment for ${style} style (no API key configured)`,
        similarityScore: 0,
        isFlagged: false,
      });
    }
  }
  return comments;
}
