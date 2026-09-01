// ============================================
// ClassMate AI — Generate Exam Practice Questions Edge Function
// ============================================
// Server-side OpenAI API call. Generates exam-style practice questions
// from one or more lecture transcripts and analysis data.
//
// Supports: multiple choice, short answer, theory questions
//
// Invoke from client:
//   const { data, error } = await supabase.functions.invoke('generate-exam-practice', {
//     body: {
//       lecture_ids: ["uuid1", "uuid2"],
//       question_types: ["multiple_choice", "short_answer", "theory"],
//       difficulty: "medium",
//       question_count: 10
//     }
//   })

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

    // ── Parse request ──
    const {
      lecture_ids = [],
      question_types = ["multiple_choice", "short_answer", "theory"],
      difficulty = "medium",
      question_count = 10,
    } = await req.json();

    if (!lecture_ids || lecture_ids.length === 0) {
      return new Response(
        JSON.stringify({ error: "At least one lecture_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const adminClient = createClient(supabaseUrl, serviceKey);

    // ── Fetch transcripts + lecture info for all selected lectures ──
    const lectureIds = lecture_ids.slice(0, 10); // Cap at 10 lectures

    const { data: lectures } = await adminClient
      .from("lectures")
      .select("id, title, course_id, courses(name, code)")
      .in("id", lectureIds)
      .eq("user_id", user.id);

    if (!lectures || lectures.length === 0) {
      return new Response(
        JSON.stringify({ error: "No valid lectures found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: transcripts } = await adminClient
      .from("transcripts")
      .select("lecture_id, content, status")
      .in("lecture_id", lectureIds)
      .eq("user_id", user.id)
      .eq("status", "ready");

    if (!transcripts || transcripts.length === 0) {
      return new Response(
        JSON.stringify({ error: "No ready transcripts found for selected lectures" }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── Fetch analyses for extra context ──
    const { data: analyses } = await adminClient
      .from("lecture_analyses")
      .select("lecture_id, overview, main_topics, key_takeaways, definitions, concepts, formulas, processes, distinctions")
      .in("lecture_id", lectureIds)
      .eq("user_id", user.id);

    // ── Build combined context ──
    let combinedContext = "";
    const lectureNames: string[] = [];

    for (const transcript of transcripts) {
      const lecture = lectures.find((l) => l.id === transcript.lecture_id);
      const analysis = analyses?.find((a) => a.lecture_id === transcript.lecture_id);
      const name = lecture?.title || "Unknown Lecture";
      const courseCode = (lecture?.courses as any)?.code || "";
      lectureNames.push(courseCode ? `${courseCode}: ${name}` : name);

      combinedContext += `\n\n--- LECTURE: ${name} ---\n`;
      combinedContext += transcript.content.substring(0, 8000);

      if (analysis) {
        combinedContext += `\n\nTopics: ${JSON.stringify(analysis.main_topics || [])}`;
        combinedContext += `\nKey takeaways: ${JSON.stringify(analysis.key_takeaways || [])}`;
        if (analysis.definitions?.length) combinedContext += `\nDefinitions: ${JSON.stringify(analysis.definitions)}`;
        if (analysis.formulas?.length) combinedContext += `\nFormulas: ${JSON.stringify(analysis.formulas)}`;
        if (analysis.processes?.length) combinedContext += `\nProcesses: ${JSON.stringify(analysis.processes)}`;
      }
    }

    // Truncate to fit token limits
    const maxContext = 24000;
    if (combinedContext.length > maxContext) {
      combinedContext = combinedContext.substring(0, maxContext) + "\n\n[Context truncated for token limits]";
    }

    // ── Question type distribution ──
    const count = Math.min(Math.max(parseInt(question_count) || 10, 1), 30);
    const types = question_types.filter((t: string) =>
      ["multiple_choice", "short_answer", "theory"].includes(t)
    );
    if (types.length === 0) types.push("multiple_choice");

    const typeCount = Math.ceil(count / types.length);
    const typeDistribution = types.map((t: string) => ({
      type: t,
      count: t === types[types.length - 1]
        ? count - typeCount * (types.length - 1)
        : Math.min(typeCount, count),
    })).filter((d) => d.count > 0);

    // ── Difficulty instructions ──
    const difficultyInstructions: Record<string, string> = {
      easy: "Questions test basic recall and recognition. Straightforward definitions, factual recall, and simple conceptual understanding.",
      medium: "Questions test understanding and application. Mix recall with reasoning, connections between concepts, and practical application.",
      hard: "Questions test deep understanding, analysis, and synthesis. Scenario-based problems, comparisons requiring evaluation, and questions that span multiple concepts.",
      mixed: "Mix of easy, medium, and hard questions for comprehensive review.",
    };

    // ── OpenAI prompt ──
    const systemPrompt = `You are an AI exam practice question generator for university students. Your task is to create practice questions from lecture content.

CRITICAL RULES:
1. ONLY create questions based on content from the provided lecture transcripts.
2. Do NOT invent information not present in the lectures.
3. NEVER present these as actual, predicted, or leaked exam questions. They are AI-GENERATED PRACTICE questions only.
4. Questions should be high-quality and test meaningful understanding.
5. For multiple choice: 4 options, ONE correct answer, plausible distractors.
6. For short answer: a clear question with a concise model answer.
7. For theory: an essay-style question with a comprehensive model answer.
8. Include an explanation referencing lecture content.
9. Label each question's source lecture(s).

Return ONLY valid JSON with this exact structure:
{
  "questions": [
    {
      "question_type": "multiple_choice",
      "question": "What is the primary purpose of...",
      "options": ["A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"],
      "correct_answer": "A",
      "explanation": "Based on the lecture, ...",
      "category": "concept",
      "lecture_index": 0
    },
    {
      "question_type": "short_answer",
      "question": "Explain how...",
      "options": null,
      "correct_answer": "The primary purpose is...",
      "explanation": "The lecturer discussed this in the context of...",
      "category": "concept",
      "lecture_index": 0
    },
    {
      "question_type": "theory",
      "question": "Discuss the significance of...",
      "options": null,
      "correct_answer": "A comprehensive answer should include: 1)... 2)... 3)...",
      "explanation": "This topic was covered in detail during the lecture...",
      "category": "concept",
      "lecture_index": 0
    }
  ]
}

Question type distribution:
${typeDistribution.map((d: any) => `- ${d.type}: ${d.count} questions`).join('\n')}

Difficulty: ${difficultyInstructions[difficulty] || difficultyInstructions.medium}

Lectures covered: ${lectureNames.join(', ')}

IMPORTANT: These are AI-GENERATED PRACTICE QUESTIONS. Never imply these are real exam questions.`;

    const userPrompt = `Generate ${count} practice exam questions from these lectures.\n\n${combinedContext}`;

    // ── Call OpenAI ──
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

    if (!content) throw new Error("Empty response from OpenAI");

    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch {
      throw new Error("AI returned invalid JSON");
    }

    const questions = parsed.questions || [];
    if (questions.length === 0) throw new Error("AI generated no questions");

    // ── Persist questions ──
    const rows = questions.map((q: any) => {
      // Resolve lecture_id from lecture_index
      const li = Math.min(Math.max(parseInt(q.lecture_index) || 0, 0), lectures.length - 1);
      const resolvedLectureId = lectures[li]?.id || lectureIds[0];

      return {
        user_id: user.id,
        lecture_ids: JSON.stringify([resolvedLectureId]),
        lecture_names: JSON.stringify(lectureNames),
        question_type: q.question_type || "multiple_choice",
        question: q.question || "",
        options: q.options || null,
        correct_answer: q.correct_answer || "",
        explanation: q.explanation || "",
        category: q.category || "concept",
        difficulty,
        is_starred: false,
      };
    });

    const { data: saved, error: saveErr } = await adminClient
      .from("study_questions")
      .insert(rows)
      .select("*");

    if (saveErr) {
      console.error("Save questions error:", saveErr);
      throw new Error("Failed to save questions");
    }

    return new Response(
      JSON.stringify({
        questions: saved,
        count: saved.length,
        lecture_names: lectureNames,
        message: `Generated ${saved.length} practice questions`,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Function error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Failed to generate questions" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
