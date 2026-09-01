// ============================================
// ClassMate AI — Generate Study Plan Edge Function
// ============================================
// Server-side OpenAI API call. Generates a personalized study plan
// for an upcoming exam based on the student's learning materials,
// quiz performance, flashcard status, and available study time.
//
// Invoke from client:
//   const { data, error } = await supabase.functions.invoke('generate-study-plan', {
//     body: {
//       exam_name: "Final Exam",
//       exam_date: "2026-09-15",
//       course_ids: ["uuid1", "uuid2"],
//       daily_hours: 2.0,
//       study_days: ["monday", "tuesday", "wednesday", "thursday", "friday"],
//       preferred_time: "morning"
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
      exam_name,
      exam_date,
      course_ids = [],
      daily_hours = 2.0,
      study_days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
      preferred_time = "any",
    } = await req.json();

    if (!exam_name || !exam_date) {
      return new Response(
        JSON.stringify({ error: "exam_name and exam_date are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!course_ids || course_ids.length === 0) {
      return new Response(
        JSON.stringify({ error: "At least one course_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const adminClient = createClient(supabaseUrl, serviceKey);

    // ── Calculate days until exam ──
    const examDate = new Date(exam_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const daysUntilExam = Math.max(1, Math.ceil((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
    const studyDayCount = study_days.length;
    const totalStudyHours = daysUntilExam * (daily_hours * studyDayCount / 7);

    // ── Fetch courses ──
    const courseIds = course_ids.slice(0, 10);
    const { data: courses } = await adminClient
      .from("courses")
      .select("id, name, code")
      .in("id", courseIds)
      .eq("user_id", user.id);

    if (!courses || courses.length === 0) {
      return new Response(
        JSON.stringify({ error: "No valid courses found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const courseNames = courses.map((c: any) => c.code ? `${c.code}: ${c.name}` : c.name);

    // ── Fetch lectures for these courses ──
    const { data: lectures } = await adminClient
      .from("lectures")
      .select("id, title, status, course_id, duration_seconds, courses(name, code)")
      .in("course_id", courseIds)
      .eq("user_id", user.id)
      .eq("status", "ready");

    // ── Fetch transcripts for context ──
    const lectureIds = (lectures || []).map((l: any) => l.id);
    let transcriptSummary = "";

    if (lectureIds.length > 0) {
      const { data: transcripts } = await adminClient
        .from("transcripts")
        .select("lecture_id, content, status")
        .in("lecture_id", lectureIds)
        .eq("user_id", user.id)
        .eq("status", "ready");

      // Build a condensed summary of each lecture's content
      for (const t of transcripts || []) {
        const lecture = lectures?.find((l: any) => l.id === t.lecture_id);
        const name = lecture?.title || "Unknown";
        const course = lecture?.courses as any;
        const courseLabel = course?.code ? `${course.code}: ${course.name}` : course?.name || "";
        // Take first 500 chars of each transcript for overview
        transcriptSummary += `\n- ${courseLabel} — ${name}: ${t.content.substring(0, 500)}...`;
      }
    }

    // ── Fetch quiz performance ──
    const { data: quizData } = await adminClient
      .from("quizzes")
      .select("id, lecture_id, score, total_questions, difficulty, status")
      .in("course_id", courseIds)
      .eq("user_id", user.id)
      .eq("status", "completed");

    let quizSummary = "";
    if (quizData && quizData.length > 0) {
      const totalScore = quizData.reduce((sum: number, q: any) => sum + (q.score || 0), 0);
      const totalQ = quizData.reduce((sum: number, q: any) => sum + (q.total_questions || 0), 0);
      const avgPct = totalQ > 0 ? Math.round((totalScore / totalQ) * 100) : 0;
      quizSummary = `\nOverall quiz performance: ${avgPct}% average across ${quizData.length} quizzes (${totalQ} total questions)`;
    }

    // ── Fetch flashcard difficulty distribution ──
    const { data: flashcards } = await adminClient
      .from("flashcards")
      .select("id, difficulty, category, lecture_id")
      .in("lecture_id", lectureIds)
      .eq("user_id", user.id);

    let flashcardSummary = "";
    if (flashcards && flashcards.length > 0) {
      const easy = flashcards.filter((f: any) => f.difficulty === "easy").length;
      const hard = flashcards.filter((f: any) => f.difficulty === "hard").length;
      const newCards = flashcards.filter((f: any) => f.difficulty === "new").length;
      flashcardSummary = `\nFlashcards: ${flashcards.length} total (${easy} easy, ${hard} hard, ${newCards} unstudied)`;
    }

    // ── Fetch weak categories from quiz questions ──
    const { data: quizQuestions } = await adminClient
      .from("quiz_questions")
      .select("category, is_correct")
      .eq("user_id", user.id);

    let weakAreas = "";
    if (quizQuestions && quizQuestions.length > 0) {
      const catStats: Record<string, { correct: number; total: number }> = {};
      for (const q of quizQuestions) {
        if (!catStats[q.category]) catStats[q.category] = { correct: 0, total: 0 };
        catStats[q.category].total++;
        if (q.is_correct) catStats[q.category].correct++;
      }

      const weakCats = Object.entries(catStats)
        .filter(([_, s]) => s.total >= 2 && (s.correct / s.total) < 0.7)
        .map(([cat, s]) => `${cat} (${s.correct}/${s.total} correct, ${Math.round((s.correct / s.total) * 100)}%)`)
        .slice(0, 5);

      if (weakCats.length > 0) {
        weakAreas = `\nTopics needing review: ${weakCats.join(", ")}`;
      }
    }

    // ── Build context for AI ──
    const context = `
EXAM: ${exam_name}
DATE: ${exam_date} (${daysUntilExam} days from now)
COURSES: ${courseNames.join(", ")}
TOTAL AVAILABLE TIME: ~${Math.round(totalStudyHours)} hours over ${daysUntilExam} days
DAILY STUDY HOURS: ${daily_hours}
STUDY DAYS: ${study_days.join(", ")}
PREFERRED TIME: ${preferred_time}

LECTURES (${lectures?.length || 0} total):${transcriptSummary || "\n  No lectures available"}
${quizSummary}
${flashcardSummary}
${weakAreas}
    `.trim();

    // ── OpenAI prompt ──
    const systemPrompt = `You are an AI study planning assistant for university students. Create a personalized study plan for an upcoming exam.

CRITICAL RULES:
1. Create a plan based on the student's ACTUAL learning data (lectures, quizzes, flashcards).
2. Prioritize topics where the student is weakest (low quiz scores, hard flashcards).
3. Distribute study sessions across the available days realistically.
4. Include variety: review, flashcards, practice questions, note-taking, breaks.
5. Never schedule more than ${daily_hours} hours of study per day.
6. Include breaks between study sessions (at least 10 min per hour).
7. Front-load harder topics when the student has more energy.
8. Label this clearly as an AI-generated recommendation.
9. Be realistic — don't create an impossible schedule.
10. Consider the student's available days: ${study_days.join(", ")}.

Return ONLY valid JSON with this exact structure:
{
  "plan_items": [
    {
      "scheduled_date": "YYYY-MM-DD",
      "start_time": "HH:MM",
      "duration_minutes": 60,
      "title": "Review Neural Networks — Flashcards",
      "description": "Review flashcards for neural network concepts. Focus on hard cards.",
      "topic": "Neural Networks",
      "category": "flashcards",
      "priority": "high",
      "lecture_names": ["Lecture 5: Neural Networks"],
      "course_name": "CS 4820: Machine Learning"
    }
  ],
  "ai_notes": "This plan prioritizes your weakest areas first. Start each day with the hardest topic when you're freshest. The last 2 days are for light review and practice tests.",
  "strategy_summary": "Focus on weak areas → Build confidence → Final review"
}

Category types: review, flashcards, practice, notes, new_material, break
Priority: high, normal, low
Start time examples: "09:00", "14:00", "19:00"

IMPORTANT: Generate a realistic plan that the student can actually follow. This is an AI-RECOMMENDED study plan, not a guaranteed exam preparation.`;

    const userPrompt = `Create a study plan for: ${exam_name} on ${exam_date}.

${context}

Generate a detailed day-by-day study plan with specific time slots.`;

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
        temperature: 0.5,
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

    const planItems = parsed.plan_items || [];
    if (planItems.length === 0) throw new Error("AI generated no plan items");

    // ── Persist the plan ──
    const { data: plan, error: planErr } = await adminClient
      .from("study_plans")
      .insert({
        user_id: user.id,
        exam_name,
        exam_date,
        course_ids: JSON.stringify(course_ids),
        course_names: JSON.stringify(courseNames),
        daily_hours,
        study_days: JSON.stringify(study_days),
        preferred_time,
        ai_notes: parsed.ai_notes || "",
        status: "draft",
        is_generated: true,
      })
      .select("id")
      .single();

    if (planErr) {
      console.error("Save plan error:", planErr);
      throw new Error("Failed to save study plan");
    }

    // ── Persist plan items ──
    const itemRows = planItems.map((item: any) => {
      // Resolve course_id from course_name
      const matchedCourse = courses?.find((c: any) => {
        const fullName = c.code ? `${c.code}: ${c.name}` : c.name;
        return item.course_name && fullName.toLowerCase().includes(item.course_name.toLowerCase().split(":").pop()?.trim().toLowerCase() || "");
      });

      return {
        plan_id: plan.id,
        user_id: user.id,
        scheduled_date: item.scheduled_date,
        start_time: item.start_time || null,
        duration_minutes: item.duration_minutes || 60,
        title: item.title || "Study session",
        description: item.description || "",
        topic: item.topic || "",
        category: item.category || "review",
        course_id: matchedCourse?.id || null,
        lecture_ids: JSON.stringify([]),
        lecture_names: JSON.stringify(item.lecture_names || []),
        priority: item.priority || "normal",
        is_ai_generated: true,
      };
    });

    const { error: itemsErr } = await adminClient
      .from("study_plan_items")
      .insert(itemRows);

    if (itemsErr) {
      console.error("Save plan items error:", itemsErr);
      // Plan was created but items failed — still return the plan
    }

    return new Response(
      JSON.stringify({
        plan_id: plan.id,
        plan_items: planItems,
        ai_notes: parsed.ai_notes || "",
        strategy_summary: parsed.strategy_summary || "",
        message: `Study plan created with ${planItems.length} sessions`,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Function error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Failed to generate study plan" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
