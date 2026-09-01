// ============================================
// ClassMate AI — Global Search Edge Function
// ============================================
// Searches across the student's entire learning library:
// - Courses
// - Lectures
// - Transcripts
// - AI Notes (lecture_analyses)
// - Personal Notes
// - Uploaded Materials
// - Flashcards
// - Study Questions
//
// Respects RLS by using the user's auth token for all queries.
//
// Invoke from client:
//   const { data, error } = await supabase.functions.invoke('global-search', {
//     body: { query: "Kirchhoff", limit: 20 }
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

    // Use user's auth — RLS applies automatically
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
    const { query = "", limit = 30 } = await req.json();

    if (!query || query.trim().length < 2) {
      return new Response(
        JSON.stringify({ results: [], total: 0 }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const q = query.trim();
    const perCategoryLimit = Math.min(Math.ceil(limit / 6), 10);
    const results: any[] = [];

    // ── 1. Search Courses ──
    try {
      const { data } = await supabase
        .from("courses")
        .select("id, name, code, description")
        .or(`name.ilike.%${q}%,code.ilike.%${q}%,description.ilike.%${q}%`)
        .limit(perCategoryLimit);

      if (data) {
        for (const c of data) {
          results.push({
            type: "course",
            id: c.id,
            title: c.code ? `${c.code} — ${c.name}` : c.name,
            snippet: c.description?.substring(0, 200) || null,
            route: `/courses/${c.id}`,
          });
        }
      }
    } catch (e) { console.error("Search courses error:", e); }

    // ── 2. Search Lectures ──
    try {
      const { data } = await supabase
        .from("lectures")
        .select("id, title, description, course_id, courses(name, code)")
        .or(`title.ilike.%${q}%,description.ilike.%${q}%`)
        .limit(perCategoryLimit);

      if (data) {
        for (const l of data) {
          const course = l.courses as any;
          results.push({
            type: "lecture",
            id: l.id,
            title: l.title,
            snippet: l.description?.substring(0, 200) || null,
            course: course ? (course.code ? `${course.code} → ${course.name}` : course.name) : null,
            route: `/lectures/${l.id}`,
          });
        }
      }
    } catch (e) { console.error("Search lectures error:", e); }

    // ── 3. Search Transcripts ──
    try {
      const { data } = await supabase
        .from("transcripts")
        .select("id, lecture_id, content, lectures(title, course_id, courses(name, code))")
        .ilike("content", `%${q}%`)
        .limit(perCategoryLimit);

      if (data) {
        for (const t of data) {
          const lecture = t.lectures as any;
          const course = lecture?.courses as any;
          // Extract snippet around the match
          const content = t.content || "";
          const idx = content.toLowerCase().indexOf(q.toLowerCase());
          let snippet = "";
          if (idx >= 0) {
            const start = Math.max(0, idx - 60);
            const end = Math.min(content.length, idx + q.length + 140);
            snippet = (start > 0 ? "..." : "") + content.substring(start, end) + (end < content.length ? "..." : "");
          } else {
            snippet = content.substring(0, 200);
          }

          results.push({
            type: "transcript",
            id: t.lecture_id,
            title: lecture?.title || "Lecture transcript",
            snippet,
            course: course ? (course.code ? `${course.code} → ${course.name}` : course.name) : null,
            route: `/lectures/${t.lecture_id}`,
          });
        }
      }
    } catch (e) { console.error("Search transcripts error:", e); }

    // ── 4. Search AI Notes (lecture_analyses) ──
    try {
      const { data } = await supabase
        .from("lecture_analyses")
        .select("id, lecture_id, overview, key_takeaways, definitions, concepts, lectures(title, course_id, courses(name, code))")
        .or(`overview.ilike.%${q}%,key_takeaways::text.ilike.%${q}%,definitions::text.ilike.%${q}%,concepts::text.ilike.%${q}%`)
        .limit(perCategoryLimit);

      if (data) {
        for (const a of data) {
          const lecture = a.lectures as any;
          const course = lecture?.courses as any;

          // Find which field matched
          let snippet = "";
          const overview = a.overview || "";
          if (overview.toLowerCase().includes(q.toLowerCase())) {
            const idx = overview.toLowerCase().indexOf(q.toLowerCase());
            const start = Math.max(0, idx - 60);
            const end = Math.min(overview.length, idx + q.length + 140);
            snippet = (start > 0 ? "..." : "") + overview.substring(start, end) + (end < overview.length ? "..." : "");
          } else {
            // Check takeaways
            const takeaways = (a.key_takeaways || []) as string[];
            for (const t of takeaways) {
              if (t.toLowerCase().includes(q.toLowerCase())) {
                snippet = t;
                break;
              }
            }
          }

          results.push({
            type: "ai-notes",
            id: a.lecture_id,
            title: `${lecture?.title || "Lecture"} — AI Notes`,
            snippet: snippet || overview.substring(0, 200),
            course: course ? (course.code ? `${course.code} → ${course.name}` : course.name) : null,
            route: `/lectures/${a.lecture_id}`,
          });
        }
      }
    } catch (e) { console.error("Search AI notes error:", e); }

    // ── 5. Search Personal Notes ──
    try {
      const { data } = await supabase
        .from("personal_notes")
        .select("id, lecture_id, content, lectures(title, course_id, courses(name, code))")
        .ilike("content", `%${q}%`)
        .limit(perCategoryLimit);

      if (data) {
        for (const n of data) {
          const lecture = n.lectures as any;
          const course = lecture?.courses as any;
          const content = n.content || "";
          const idx = content.toLowerCase().indexOf(q.toLowerCase());
          let snippet = "";
          if (idx >= 0) {
            const start = Math.max(0, idx - 60);
            const end = Math.min(content.length, idx + q.length + 140);
            snippet = (start > 0 ? "..." : "") + content.substring(start, end) + (end < content.length ? "..." : "");
          } else {
            snippet = content.substring(0, 200);
          }

          results.push({
            type: "personal-notes",
            id: n.lecture_id,
            title: `${lecture?.title || "Lecture"} — My Notes`,
            snippet,
            course: course ? (course.code ? `${course.code} → ${course.name}` : course.name) : null,
            route: `/lectures/${n.lecture_id}`,
          });
        }
      }
    } catch (e) { console.error("Search personal notes error:", e); }

    // ── 6. Search Materials ──
    try {
      const { data } = await supabase
        .from("learning_materials")
        .select("id, file_name, file_type, extracted_text, summary, course_id, courses(name, code)")
        .or(`file_name.ilike.%${q}%,extracted_text.ilike.%${q}%,summary.ilike.%${q}%`)
        .eq("status", "ready")
        .limit(perCategoryLimit);

      if (data) {
        for (const m of data) {
          const course = m.courses as any;
          let snippet = "";

          // Check summary first
          if (m.summary?.toLowerCase().includes(q.toLowerCase())) {
            const idx = m.summary.toLowerCase().indexOf(q.toLowerCase());
            const start = Math.max(0, idx - 60);
            const end = Math.min(m.summary.length, idx + q.length + 140);
            snippet = (start > 0 ? "..." : "") + m.summary.substring(start, end) + (end < m.summary.length ? "..." : "");
          } else if (m.extracted_text?.toLowerCase().includes(q.toLowerCase())) {
            const idx = m.extracted_text.toLowerCase().indexOf(q.toLowerCase());
            const start = Math.max(0, idx - 60);
            const end = Math.min(m.extracted_text.length, idx + q.length + 140);
            snippet = (start > 0 ? "..." : "") + m.extracted_text.substring(start, end) + (end < m.extracted_text.length ? "..." : "");
          } else {
            snippet = m.summary?.substring(0, 200) || m.extracted_text?.substring(0, 200) || "";
          }

          const typeIcon = m.file_type === "pdf" ? "📄" : m.file_type === "image" ? "🖼️" : "🎵";

          results.push({
            type: "material",
            id: m.id,
            title: `${typeIcon} ${m.file_name}`,
            snippet,
            course: course ? (course.code ? `${course.code} → ${course.name}` : course.name) : null,
            route: `/courses/${m.course_id}`,
          });
        }
      }
    } catch (e) { console.error("Search materials error:", e); }

    // ── 7. Search Flashcards ──
    try {
      const { data } = await supabase
        .from("flashcards")
        .select("id, front, back, lecture_id, lectures(title, course_id, courses(name, code))")
        .or(`front.ilike.%${q}%,back.ilike.%${q}%`)
        .limit(perCategoryLimit);

      if (data) {
        for (const f of data) {
          const lecture = f.lectures as any;
          const course = lecture?.courses as any;

          results.push({
            type: "flashcard",
            id: f.lecture_id,
            title: f.front,
            snippet: f.back?.substring(0, 200) || null,
            course: course ? (course.code ? `${course.code} → ${course.name}` : course.name) : null,
            route: `/lectures/${f.lecture_id}`,
          });
        }
      }
    } catch (e) { console.error("Search flashcards error:", e); }

    // ── 8. Search Study Questions ──
    try {
      const { data } = await supabase
        .from("study_questions")
        .select("id, question, correct_answer, explanation, lecture_names")
        .eq("user_id", user.id)
        .or(`question.ilike.%${q}%,correct_answer.ilike.%${q}%,explanation.ilike.%${q}%`)
        .limit(perCategoryLimit);

      if (data) {
        for (const sq of data) {
          const names = sq.lecture_names as string[];

          results.push({
            type: "practice",
            id: sq.id,
            title: sq.question,
            snippet: sq.correct_answer?.substring(0, 200) || sq.explanation?.substring(0, 200) || null,
            course: names?.length ? names.join(", ") : null,
            route: "/study/practice",
          });
        }
      }
    } catch (e) { console.error("Search study questions error:", e); }

    // ── Sort: exact title matches first, then by type priority ──
    const typePriority: Record<string, number> = {
      course: 0,
      lecture: 1,
      "ai-notes": 2,
      "personal-notes": 3,
      transcript: 4,
      material: 5,
      flashcard: 6,
      practice: 7,
    };

    results.sort((a, b) => {
      // Exact match in title
      const aExact = a.title.toLowerCase().includes(q.toLowerCase()) ? 0 : 1;
      const bExact = b.title.toLowerCase().includes(q.toLowerCase()) ? 0 : 1;
      if (aExact !== bExact) return aExact - bExact;

      // Type priority
      const aPriority = typePriority[a.type] ?? 99;
      const bPriority = typePriority[b.type] ?? 99;
      return aPriority - bPriority;
    });

    return new Response(
      JSON.stringify({
        results: results.slice(0, limit),
        total: results.length,
        query: q,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Function error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Search failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
