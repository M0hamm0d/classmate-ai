// ============================================
// ClassMate AI — Lecture Analysis Edge Function
// ============================================
// Server-side OpenAI API call. The API key is stored in
// Supabase Edge Function secrets — never exposed to the client.
//
// Invoke from client:
//   const { data, error } = await supabase.functions.invoke('analyze-lecture', {
//     body: { lecture_id, summary_mode }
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

    // ── Supabase client (with user's auth) ──
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Verify user is authenticated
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
    const { lecture_id, summary_mode = "standard" } = await req.json();

    if (!lecture_id) {
      return new Response(
        JSON.stringify({ error: "lecture_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── Service role client (bypasses RLS for internal operations) ──
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const adminClient = createClient(supabaseUrl, serviceKey);

    // ── Idempotency: check for existing completed analysis ──
    const { data: existing } = await adminClient
      .from("lecture_analyses")
      .select("id")
      .eq("lecture_id", lecture_id)
      .eq("user_id", user.id)
      .eq("summary_mode", summary_mode)
      .maybeSingle();

    if (existing) {
      return new Response(
        JSON.stringify({ message: "Analysis already exists", analysis_id: existing.id }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── Fetch transcript ──
    const { data: transcript, error: tErr } = await adminClient
      .from("transcripts")
      .select("id, content, segments, status")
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

    // ── Create or update processing job ──
    const { data: job } = await adminClient
      .from("processing_jobs")
      .upsert(
        {
          lecture_id,
          user_id: user.id,
          status: "analyzing",
          summary_mode,
        },
        { onConflict: "lecture_id,summary_mode", ignoreDuplicates: false }
      )
      .select("id")
      .single();

    // Update lecture status
    await adminClient
      .from("lectures")
      .update({ status: "processing" })
      .eq("id", lecture_id);

    // ── Build OpenAI prompt ──
    const modeInstructions = {
      short:
        "Provide a brief, concise analysis. Keep each section short and focused on the most essential points.",
      standard:
        "Provide a thorough analysis covering all major topics, key points, and important details from the lecture.",
      detailed:
        "Provide a comprehensive, in-depth analysis. Include every significant topic, detailed explanations, all examples, all formulas, and thorough coverage of distinctions and lecturer emphasis.",
    };

    const transcriptText = transcript.content;

    const systemPrompt = `You are an AI lecture analysis assistant for university students. Your task is to analyze a lecture transcript and produce structured learning notes.

CRITICAL RULES:
1. The transcript is the PRIMARY SOURCE. Only include information that is supported by the transcript.
2. Do NOT present outside knowledge as something the lecturer taught. If you add explanatory context, clearly label it as "AI Explanation" with source: "ai".
3. Information directly from the transcript should be labeled with source: "lecture".
4. If the transcript does not contain enough information, acknowledge the limitation. Do not invent details, formulas, or examples.
5. Do NOT claim something is "exam-relevant" unless the lecturer explicitly said so.
6. Keep definitions, concepts, and explanations faithful to how the lecturer described them.
7. Be precise with formulas — only include formulas that were explicitly stated or shown.

Analyze the transcript and return ONLY valid JSON with this exact structure:
{
  "overview": "A concise 2-4 sentence overview of the lecture",
  "main_topics": ["Topic 1", "Topic 2"],
  "key_takeaways": ["Takeaway 1", "Takeaway 2"],
  "definitions": [
    { "term": "...", "definition": "...", "context": "..." }
  ],
  "concepts": [
    { "name": "...", "explanation": "...", "source": "lecture" | "ai" }
  ],
  "examples": [
    { "title": "...", "description": "...", "source": "lecture" | "ai" }
  ],
  "processes": [
    { "title": "...", "steps": ["Step 1", "Step 2"] }
  ],
  "formulas": [
    { "name": "...", "formula": "...", "context": "..." }
  ],
  "distinctions": [
    { "title": "...", "description": "..." }
  ],
  "lecturer_emphasis": [
    { "point": "...", "reason": "..." }
  ]
}

Mode: ${modeInstructions[summary_mode] || modeInstructions.standard}`;

    const userPrompt = `Analyze this lecture transcript and return the structured JSON analysis.\n\nTranscript:\n\n${transcriptText}`;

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
    let analysis;
    try {
      analysis = JSON.parse(content);
    } catch (parseErr) {
      console.error("Failed to parse OpenAI JSON:", parseErr, content);
      throw new Error("AI returned invalid JSON");
    }

    // ── Persist analysis (upsert for idempotency) ──
    const { data: saved, error: saveErr } = await adminClient
      .from("lecture_analyses")
      .upsert(
        {
          lecture_id,
          user_id: user.id,
          summary_mode,
          overview: analysis.overview || "",
          main_topics: analysis.main_topics || [],
          key_takeaways: analysis.key_takeaways || [],
          definitions: analysis.definitions || [],
          concepts: analysis.concepts || [],
          examples: analysis.examples || [],
          processes: analysis.processes || [],
          formulas: analysis.formulas || [],
          distinctions: analysis.distinctions || [],
          lecturer_emphasis: analysis.lecturer_emphasis || [],
        },
        { onConflict: "lecture_id,summary_mode" }
      )
      .select("id")
      .single();

    if (saveErr) {
      console.error("Save analysis error:", saveErr);
      throw new Error("Failed to save analysis");
    }

    // ── Update processing job ──
    await adminClient
      .from("processing_jobs")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
      })
      .eq("id", job?.id);

    // Update lecture status to ready
    await adminClient
      .from("lectures")
      .update({ status: "ready" })
      .eq("id", lecture_id);

    return new Response(
      JSON.stringify({ analysis_id: saved.id, message: "Analysis complete" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Function error:", err);

    // Try to update job status to failed
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL");
      const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
      const adminClient = createClient(supabaseUrl, serviceKey);

      const body = await req.clone().json().catch(() => ({}));

      if (body?.lecture_id) {
        // Find and update the processing job
        await adminClient
          .from("processing_jobs")
          .update({
            status: "failed",
            error_message: err.message?.substring(0, 500) || "Unknown error",
          })
          .eq("lecture_id", body.lecture_id)
          .eq("status", "analyzing");
      }
    } catch (cleanupErr) {
      console.error("Cleanup error:", cleanupErr);
    }

    return new Response(
      JSON.stringify({ error: err.message || "Analysis failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
