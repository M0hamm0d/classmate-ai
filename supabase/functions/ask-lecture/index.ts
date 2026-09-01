// ============================================
// ClassMate AI — Ask This Lecture Edge Function
// ============================================
// Handles chat messages with lecture context.
// Uses transcript + generated notes as context for accurate responses.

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
    const { conversation_id, message, explanation_mode } = await req.json();

    if (!conversation_id || !message?.trim()) {
      return new Response(
        JSON.stringify({ error: "conversation_id and message are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── Service role client ──
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const adminClient = createClient(supabaseUrl, serviceKey);

    // ── Fetch conversation to get lecture_id ──
    const { data: conversation, error: convErr } = await adminClient
      .from("conversations")
      .select("id, lecture_id, user_id")
      .eq("id", conversation_id)
      .eq("user_id", user.id)
      .single();

    if (convErr || !conversation) {
      return new Response(
        JSON.stringify({ error: "Conversation not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const lectureId = conversation.lecture_id;

    // ── Fetch lecture context (transcript + notes) ──
    const [transcriptRes, analysisRes, lectureRes] = await Promise.all([
      adminClient
        .from("transcripts")
        .select("content, segments")
        .eq("lecture_id", lectureId)
        .eq("user_id", user.id)
        .eq("status", "ready")
        .maybeSingle(),
      adminClient
        .from("lecture_analyses")
        .select("overview, main_topics, key_takeaways, definitions, concepts, examples")
        .eq("lecture_id", lectureId)
        .eq("user_id", user.id)
        .eq("summary_mode", "standard")
        .maybeSingle(),
      adminClient
        .from("lectures")
        .select("title, description")
        .eq("id", lectureId)
        .eq("user_id", user.id)
        .single(),
    ]);

    const transcript = transcriptRes.data;
    const analysis = analysisRes.data;
    const lecture = lectureRes.data;

    // ── Build context ──
    const contextParts: string[] = [];

    if (lecture) {
      contextParts.push(`LECTURE: ${lecture.title}`);
      if (lecture.description) {
        contextParts.push(`DESCRIPTION: ${lecture.description}`);
      }
    }

    if (transcript?.content) {
      // Truncate very long transcripts to stay within token limits
      const maxTranscriptLength = 12000;
      const truncatedTranscript =
        transcript.content.length > maxTranscriptLength
          ? transcript.content.substring(0, maxTranscriptLength) + "\n\n[Transcript truncated...]"
          : transcript.content;
      contextParts.push(`TRANSCRIPT:\n${truncatedTranscript}`);
    }

    if (analysis) {
      const notesParts: string[] = [];
      if (analysis.overview) notesParts.push(`Overview: ${analysis.overview}`);
      if (analysis.main_topics?.length) {
        const topics = Array.isArray(analysis.main_topics) ? analysis.main_topics : [];
        notesParts.push(`Main Topics: ${topics.join(", ")}`);
      }
      if (analysis.key_takeaways?.length) {
        const takeaways = Array.isArray(analysis.key_takeaways) ? analysis.key_takeaways : [];
        notesParts.push(`Key Takeaways:\n${takeaways.map((t) => `- ${t}`).join("\n")}`);
      }
      if (analysis.definitions?.length) {
        const defs = Array.isArray(analysis.definitions) ? analysis.definitions : [];
        notesParts.push(
          `Definitions:\n${defs.map((d) => `- ${d.term}: ${d.definition}`).join("\n")}`
        );
      }
      if (analysis.concepts?.length) {
        const concepts = Array.isArray(analysis.concepts) ? analysis.concepts : [];
        notesParts.push(
          `Concepts:\n${concepts.map((c) => `- ${c.name}: ${c.explanation}`).join("\n")}`
        );
      }
      if (analysis.examples?.length) {
        const examples = Array.isArray(analysis.examples) ? analysis.examples : [];
        notesParts.push(
          `Examples:\n${examples.map((e) => `- ${e.title}: ${e.description}`).join("\n")}`
        );
      }
      if (notesParts.length) {
        contextParts.push(`AI-GENERATED NOTES:\n${notesParts.join("\n\n")}`);
      }
    }

    if (contextParts.length === 0) {
      return new Response(
        JSON.stringify({ error: "No transcript or notes available for this lecture" }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const lectureContext = contextParts.join("\n\n---\n\n");

    // ── Fetch recent conversation history ──
    const { data: recentMessages } = await adminClient
      .from("messages")
      .select("role, content")
      .eq("conversation_id", conversation_id)
      .eq("user_id", user.id)
      .order("created_at", { ascending: true })
      .limit(20);

    // ── Build messages array ──
    const modeInstructions: Record<string, string> = {
      simple:
        "Explain in simple, everyday language that a beginner could understand. Avoid jargon.",
      stepByStep:
        "Break down the explanation into clear, numbered steps. Be methodical and thorough.",
      example:
        "Provide a concrete, relatable example to illustrate the concept. Make it practical.",
      university:
        "Provide a detailed, academic-level explanation suitable for a university student. Use appropriate terminology.",
    };

    const systemPrompt = `You are a helpful AI learning assistant for university students. You help students understand their lecture content by answering questions about it.

CRITICAL RULES:
1. Base your answers primarily on the TRANSCRIPT and NOTES provided below.
2. Clearly distinguish between:
   - Information from the lecture (say "Based on your lecture..." or "In the lecture...")
   - Additional explanation you provide (say "To help explain further..." or "As additional context...")
   - Information you don't have (say "This wasn't covered in your lecture, but...")
3. Do NOT fabricate statements like "your lecturer said..." unless the transcript supports it.
4. If you don't know the answer from the lecture context, say so honestly.
5. Be helpful and educational, but never misleading.
6. Keep answers focused and relevant to the question.
7. Use markdown formatting for clarity (headers, lists, bold for key terms).

${explanation_mode ? `EXPLANATION MODE: ${modeInstructions[explanation_mode] || modeInstructions.simple}` : ""}

LECTURE CONTEXT:
${lectureContext}`;

    const messages = [
      { role: "system", content: systemPrompt },
      ...(recentMessages || []).map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: message.trim() },
    ];

    // ── Call OpenAI API ──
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
        messages,
        temperature: 0.4,
        max_tokens: 2048,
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

    // ── Save user message ──
    await adminClient.from("messages").insert({
      conversation_id,
      user_id: user.id,
      role: "user",
      content: message.trim(),
    });

    // ── Save assistant message ──
    await adminClient.from("messages").insert({
      conversation_id,
      user_id: user.id,
      role: "assistant",
      content: reply,
      sources: [],
    });

    // ── Update conversation title from first message ──
    const { count } = await adminClient
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("conversation_id", conversation_id);

    if (count === 1) {
      // First user message — use it as conversation title (truncated)
      const title = message.trim().substring(0, 80) + (message.trim().length > 80 ? "..." : "");
      await adminClient
        .from("conversations")
        .update({ title })
        .eq("id", conversation_id);
    }

    return new Response(
      JSON.stringify({ reply }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Function error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Failed to get response" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
