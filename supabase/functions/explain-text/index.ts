// ============================================
// ClassMate AI — Explain This Edge Function
// ============================================
// Provides contextual explanations for selected text
// using lecture transcript and notes as context.

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { lecture_id, selected_text, explanation_mode } = await req.json();

    if (!lecture_id || !selected_text?.trim()) {
      return new Response(
        JSON.stringify({ error: "lecture_id and selected_text are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const adminClient = createClient(supabaseUrl, serviceKey);

    // Fetch lecture context
    const [transcriptRes, analysisRes, lectureRes] = await Promise.all([
      adminClient
        .from("transcripts")
        .select("content")
        .eq("lecture_id", lecture_id)
        .eq("user_id", user.id)
        .eq("status", "ready")
        .maybeSingle(),
      adminClient
        .from("lecture_analyses")
        .select("overview, main_topics, key_takeaways, definitions, concepts")
        .eq("lecture_id", lecture_id)
        .eq("user_id", user.id)
        .eq("summary_mode", "standard")
        .maybeSingle(),
      adminClient
        .from("lectures")
        .select("title")
        .eq("id", lecture_id)
        .eq("user_id", user.id)
        .single(),
    ]);

    const contextParts: string[] = [];

    if (lectureRes.data) {
      contextParts.push(`LECTURE: ${lectureRes.data.title}`);
    }

    if (transcriptRes.data?.content) {
      const maxLen = 10000;
      const content = transcriptRes.data.content;
      contextParts.push(
        `TRANSCRIPT:\n${content.length > maxLen ? content.substring(0, maxLen) + "\n[truncated]" : content}`
      );
    }

    if (analysisRes.data) {
      const notes: string[] = [];
      if (analysisRes.data.overview) notes.push(`Overview: ${analysisRes.data.overview}`);
      if (analysisRes.data.key_takeaways?.length) {
        const t = Array.isArray(analysisRes.data.key_takeaways) ? analysisRes.data.key_takeaways : [];
        notes.push(`Key Takeaways:\n${t.map((x) => `- ${x}`).join("\n")}`);
      }
      if (analysisRes.data.definitions?.length) {
        const d = Array.isArray(analysisRes.data.definitions) ? analysisRes.data.definitions : [];
        notes.push(`Definitions:\n${d.map((x) => `- ${x.term}: ${x.definition}`).join("\n")}`);
      }
      if (notes.length) contextParts.push(`AI NOTES:\n${notes.join("\n\n")}`);
    }

    if (contextParts.length === 0) {
      return new Response(
        JSON.stringify({ error: "No transcript available for this lecture" }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const modeInstructions: Record<string, string> = {
      simple:
        "Explain this in simple, everyday language. Avoid jargon. Make it accessible to a beginner.",
      stepByStep:
        "Break down the explanation into clear, numbered steps. Be methodical and thorough.",
      example:
        "Provide a concrete, relatable example to illustrate this concept. Make it practical and memorable.",
      detailed:
        "Provide a comprehensive, in-depth explanation. Cover the concept thoroughly with nuance and depth.",
    };

    const systemPrompt = `You are a helpful AI learning assistant. A student has selected a piece of content from their lecture and wants it explained.

CRITICAL RULES:
1. Explain the SELECTED TEXT using the lecture context provided below.
2. Clearly distinguish:
   - What the lecture covers about this topic ("Based on your lecture...")
   - Additional explanation you provide ("To help clarify further...")
3. Keep the explanation focused on exactly what was selected.
4. Be concise but thorough — don't over-explain simple concepts.
5. Use markdown formatting for clarity.
6. If the selected text isn't covered in the lecture, say so and provide general explanation.

EXPLANATION MODE: ${modeInstructions[explanation_mode] || modeInstructions.simple}

LECTURE CONTEXT:
${contextParts.join("\n\n---\n\n")}`;

    const userPrompt = `Explain the following selected text from the lecture:\n\n"${selected_text}";

    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openaiKey) {
      throw new Error("OPENAI_API_KEY is not configured");
    }

    const completionRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.4,
        max_tokens: 1024,
      }),
    });

    if (!completionRes.ok) {
      const errBody = await completionRes.text();
      console.error("OpenAI API error:", completionRes.status, errBody);
      throw new Error(`OpenAI API error: ${completionRes.status}`);
    }

    const completionData = await completionRes.json();
    const reply = completionData.choices?.[0]?.message?.content;

    if (!reply) {
      throw new Error("Empty response from AI");
    }

    return new Response(
      JSON.stringify({ reply }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Function error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Explanation failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
