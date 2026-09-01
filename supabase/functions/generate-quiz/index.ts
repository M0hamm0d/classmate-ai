// ============================================
// ClassMate AI — Generate Quiz Edge Function
// ============================================
// Server-side OpenAI API call. Generates practice quiz questions
// from lecture transcript and analysis data.
//
// Invoke from client:
//   const { data, error } = await supabase.functions.invoke('generate-quiz', {
//     body: { lecture_id, difficulty, question_count }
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
    const {
      lecture_id,
      material_ids = [],
      difficulty = "medium",
      question_count = 10,
    } = await req.json();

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

    // ── Fetch existing analysis for context ──
    const { data: analysis } = await adminClient
      .from("lecture_analyses")
      .select("overview, main_topics, key_takeaways, definitions, concepts, formulas, processes, distinctions")
      .eq("lecture_id", lecture_id)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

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
Distinctions: ${JSON.stringify(analysis.distinctions || [])}
`;
    }

    // ── OpenAI prompt ──
    const difficultyInstructions = {
      easy: "Create questions that test basic recall and understanding. Use straightforward language. Focus on key definitions, simple concepts, and factual information from the lecture.",
      medium: "Create questions that test understanding and application. Mix recall with reasoning. Include questions about relationships between concepts and how ideas connect.",
      hard: "Create questions that test deep understanding and analysis. Include scenario-based questions, comparisons, and questions requiring synthesis of multiple concepts from the lecture.",
      mixed: "Create a mix of difficulty levels: some easy recall questions, some medium application questions, and some harder analytical questions.",
    };

    const systemPrompt = `You are an AI quiz generator for university students. Your task is to create practice multiple-choice questions from lecture content.

CRITICAL RULES:
1. ONLY create questions based on content from the lecture transcript.
2. Do NOT invent information not present in the lecture.
3. Do NOT present these as actual exam questions — they are practice questions.
4. Each question must have exactly 4 options with ONE correct answer.
5. The correct answer must be unambiguously correct based on the lecture.
6. Distractors (wrong answers) should be plausible but clearly incorrect.
7. Include an explanation that references the lecture content.
8. Questions should vary in style: factual recall, conceptual understanding, application.

For each question, categorize it as one of: definition, concept, formula, process, fact, relationship.

Return ONLY valid JSON with this exact structure:
{
  "questions": [
    {
      "question": "What is the primary purpose of...",
      "options": [
        "Correct answer",
        "Plausible wrong answer 1",
        "Plausible wrong answer 2",
        "Plausible wrong answer 3"
      ],
      "correct_index": 0,
      "explanation": "According to the lecture, the correct answer is... This is important because...",
      "category": "concept"
    }
  ]
}

IMPORTANT: correct_index must be 0-based and match the position of the correct answer in the options array.

Difficulty: ${difficultyInstructions[difficulty] || difficultyInstructions.medium}

Label all questions clearly as PRACTICE QUESTIONS — never imply these are exam questions.`;

    const count = Math.min(Math.max(parseInt(question_count) || 10, 1), 30);
    const userPrompt = `Generate ${count} practice multiple-choice questions from this lecture content.\n\n${analysisContext ? `Analysis context:\n${analysisContext}\n\n` : ""}${materialContext ? `Materials context:\n${materialContext}\n\n` : ""}Transcript:\n${transcriptText}`;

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
        temperature: 0.4,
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

    const questions = parsed.questions || [];
    if (questions.length === 0) {
      throw new Error("AI generated no questions from this content");
    }

    // ── Create quiz record ──
    const { data: quiz, error: quizErr } = await adminClient
      .from("quizzes")
      .insert({
        lecture_id,
        user_id: user.id,
        difficulty,
        question_count: questions.length,
        question_type: "multiple_choice",
        total_questions: questions.length,
        status: "in_progress",
        started_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (quizErr) {
      console.error("Create quiz error:", quizErr);
      throw new Error("Failed to create quiz");
    }

    // ── Insert questions ──
    const questionRows = questions.map((q, i) => ({
      quiz_id: quiz.id,
      user_id: user.id,
      question: q.question || "",
      options: q.options || [],
      correct_index: q.correct_index ?? 0,
      explanation: q.explanation || "",
      category: q.category || "concept",
      sort_order: i,
    }));

    const { data: savedQuestions, error: qInsertErr } = await adminClient
      .from("quiz_questions")
      .insert(questionRows)
      .select("id, question, options, correct_index, explanation, category, sort_order");

    if (qInsertErr) {
      console.error("Insert questions error:", qInsertErr);
      // Clean up quiz record
      await adminClient.from("quizzes").delete().eq("id", quiz.id);
      throw new Error("Failed to save questions");
    }

    return new Response(
      JSON.stringify({
        quiz_id: quiz.id,
        questions: savedQuestions,
        count: savedQuestions.length,
        message: `Generated ${savedQuestions.length} practice questions`,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Function error:", err);

    return new Response(
      JSON.stringify({ error: err.message || "Failed to generate quiz" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
