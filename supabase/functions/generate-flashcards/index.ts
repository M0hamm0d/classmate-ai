// ============================================
// ClassMate AI — Generate Flashcards Edge Function
// ============================================
// Server-side OpenAI API call. Generates flashcards from
// lecture transcript and analysis data.
//
// Invoke from client:
//   const { data, error } = await supabase.functions.invoke('generate-flashcards', {
//     body: { lecture_id }
//   })

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // ── Auth check ──
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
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

    // ── Parse request body ──
    const { lecture_id, material_ids = [] } = await req.json();

    if (!lecture_id && material_ids.length === 0) {
      return new Response(
        JSON.stringify({ error: "lecture_id or material_ids is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── Service role client ──
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const adminClient = createClient(supabaseUrl, serviceKey);

    // ── Fetch transcript ──
    const { data: transcript, error: tErr } = await adminClient
      .from("transcripts")
      .select("id, content, status")
      .eq("lecture_id", lecture_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (tErr || !transcript) {
      return new Response(
        JSON.stringify({ error: "No transcript found for this lecture" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (transcript.status !== "ready" || !transcript.content) {
      return new Response(
        JSON.stringify({ error: "Transcript is not ready yet" }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── Fetch materials for additional context ──
    let materialContext = "";
    if (material_ids.length > 0) {
      const { data: materials } = await adminClient
        .from("learning_materials")
        .select("id, file_name, file_type, extracted_text, summary")
        .in("id", material_ids)
        .eq("user_id", user.id)
        .eq("status", "ready");

      if (materials && materials.length > 0) {
        materialContext = materials
          .map((m) => `\n--- Material: ${m.file_name} (${m.file_type}) ---\n${(m.extracted_text || "").substring(0, 4000)}`)
          .join("\n");
      }
    }

    // ── Fetch existing analysis for extra context ──
    const { data: analysis } = await adminClient
      .from("lecture_analyses")
      .select("overview, main_topics, key_takeaways, definitions, concepts, formulas, processes")
      .eq("lecture_id", lecture_id)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    // ── Delete existing flashcards for this lecture (regenerate) ──
    await adminClient
      .from("flashcards")
      .delete()
      .eq("lecture_id", lecture_id)
      .eq("user_id", user.id);

    // ── Build context for OpenAI ──
    const transcriptText = transcript.content.substring(0, 12000);

    let analysisContext = "";
    if (analysis) {
      analysisContext = `
Analysis Overview: ${analysis.overview || ""}
Main Topics: ${JSON.stringify(analysis.main_topics || [])}
Key Takeaways: ${JSON.stringify(analysis.key_takeaways || [])}
Definitions: ${JSON.stringify(analysis.definitions || [])}
Concepts: ${JSON.stringify(analysis.concepts || [])}
Formulas: ${JSON.stringify(analysis.formulas || [])}
Processes: ${JSON.stringify(analysis.processes || [])}
`;
    }

    // ── OpenAI prompt ──
    const systemPrompt = `You are an AI flashcard generator for university students. Your task is to create effective study flashcards from lecture content.

CRITICAL RULES:
1. Only create flashcards based on content from the lecture transcript.
2. Do NOT invent information not present in the lecture.
3. Each flashcard must have a clear, concise front (question/prompt) and a complete back (answer).
4. Focus on the most important and testable material.
5. Mix different types of cards for varied practice.

Create flashcards in these categories:
- "definition": Key terms and their definitions
- "concept": Important concepts that need understanding
- "formula": Key formulas and equations (only if explicitly taught)
- "process": Step-by-step processes or procedures
- "fact": Important facts and figures
- "relationship": Connections between concepts

Return ONLY valid JSON with this exact structure:
{
  "flashcards": [
    {
      "front": "What is [concept/term]?",
      "back": "[Clear, complete answer]",
      "category": "concept"
    }
  ]
}

Create 10-20 flashcards. Prioritize quality over quantity.`;

    const userPrompt = `Create flashcards from this lecture content.\n\n${analysisContext ? `Analysis context:\n${analysisContext}\n\n` : ""}${materialContext ? `Materials context:\n${materialContext}\n\n` : ""}Transcript:\n${transcriptText}`;

    // ── Call OpenAI API ──
    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openaiKey) {
      throw new Error("OPENAI_API_KEY is not configured in Edge Function secrets");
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
        temperature: 0.3,
        max_tokens: 4096,
        response_format: { type: "json_object" },
      }),
    });

    if (!completionRes.ok) {
      const errBody = await completionRes.text();
      console.error("OpenAI API error:", completionRes.status, errBody);
      throw new Error(`OpenAI API error: ${completionRes.status}`);
    }

    const completionData = await completionRes.json();
    const content = completionData.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error("Empty response from OpenAI");
    }

    // ── Parse AI output ──
    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch (parseErr) {
      console.error("Failed to parse OpenAI JSON:", parseErr, content);
      throw new Error("AI returned invalid JSON");
    }

    const flashcards = parsed.flashcards || [];
    if (flashcards.length === 0) {
      throw new Error("AI generated no flashcards from this content");
    }

    // ── Persist flashcards ──
    const flashcardRows = flashcards.map((card) => ({
      lecture_id,
      user_id: user.id,
      front: card.front || "",
      back: card.back || "",
      category: card.category || "concept",
      difficulty: "new",
    }));

    const { data: saved, error: saveErr } = await adminClient
      .from("flashcards")
      .insert(flashcardRows)
      .select("id, front, back, category, difficulty");

    if (saveErr) {
      console.error("Save flashcards error:", saveErr);
      throw new Error("Failed to save flashcards");
    }

    return new Response(
      JSON.stringify({
        flashcards: saved,
        count: saved.length,
        message: `Generated ${saved.length} flashcards`,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Function error:", err);

    return new Response(
      JSON.stringify({ error: err.message || "Failed to generate flashcards" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
