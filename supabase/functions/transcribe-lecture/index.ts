// ============================================
// ClassMate AI — Lecture Transcription Edge Function
// ============================================
// Downloads audio from Supabase Storage, sends to OpenAI Whisper,
// saves transcript to the transcripts table.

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

    // ── Validate OPENAI_API_KEY is set ──
    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openaiKey || openaiKey.length < 10) {
      console.error("OPENAI_API_KEY is missing or invalid");
      return new Response(
        JSON.stringify({ error: "OpenAI API key is not configured. Please set OPENAI_API_KEY in Supabase Edge Function secrets.", code: "MISSING_API_KEY" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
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
    const { lecture_id } = await req.json();

    if (!lecture_id) {
      return new Response(
        JSON.stringify({ error: "lecture_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── Service role client (bypasses RLS) ──
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const adminClient = createClient(supabaseUrl, serviceKey);

    // ── Idempotency: check for existing completed transcript ──
    const { data: existing } = await adminClient
      .from("transcripts")
      .select("id, status")
      .eq("lecture_id", lecture_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (existing?.status === "ready") {
      return new Response(
        JSON.stringify({ message: "Transcript already exists", transcript_id: existing.id }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── Fetch recording ──
    const { data: recording, error: recErr } = await adminClient
      .from("recordings")
      .select("id, storage_path")
      .eq("lecture_id", lecture_id)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (recErr || !recording) {
      return new Response(
        JSON.stringify({ error: "No recording found for this lecture" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── Create or update transcript row (status: processing) ──
    let transcriptId: string;

    if (existing?.id) {
      // Update existing transcript to processing
      const { error: updateErr } = await adminClient
        .from("transcripts")
        .update({ status: "processing", content: "", segments: "[]" })
        .eq("id", existing.id);
      if (updateErr) throw new Error(`Failed to update transcript: ${updateErr.message}`);
      transcriptId = existing.id;
    } else {
      // Insert new transcript
      const { data: newTranscript, error: insertErr } = await adminClient
        .from("transcripts")
        .insert({
          lecture_id,
          user_id: user.id,
          status: "processing",
        })
        .select("id")
        .single();
      if (insertErr || !newTranscript) throw new Error(`Failed to create transcript: ${insertErr?.message}`);
      transcriptId = newTranscript.id;
    }

    // ── Download audio from Supabase Storage ──
    const { data: fileData, error: downloadErr } = await adminClient.storage
      .from("recordings")
      .download(recording.storage_path);

    if (downloadErr || !fileData) {
      console.error("Download error:", downloadErr);
      throw new Error("Failed to download audio file");
    }

    // ── Prepare file for OpenAI Whisper ──
    // Determine file extension from storage path
    const ext = recording.storage_path.split(".").pop() || "webm";
    const mimeType = ext === "ogg" ? "audio/ogg" : ext === "mp4" ? "audio/mp4" : "audio/webm";
    const filename = `recording.${ext}`;

    // Convert Blob to FormData
    const formData = new FormData();
    formData.append("file", new Blob([fileData], { type: mimeType }), filename);
    formData.append("model", "whisper-1");
    formData.append("response_format", "verbose_json");
    formData.append("timestamp_granularities[]", "segment");

    // ── Call OpenAI Whisper API ──

    const whisperRes = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openaiKey}`,
      },
      body: formData,
    });

    if (!whisperRes.ok) {
      const errBody = await whisperRes.text();
      console.error("OpenAI Whisper error:", whisperRes.status, errBody);
      throw new Error(`Whisper API error: ${whisperRes.status}`);
    }

    const whisperData = await whisperRes.json();

    // ── Parse Whisper response ──
    // verbose_json returns: { text, segments: [{ start, end, text }], language, duration }
    const fullText = whisperData.text || "";
    const segments = (whisperData.segments || []).map((seg) => ({
      start: seg.start,
      end: seg.end,
      text: seg.text?.trim() || "",
    }));

    // ── Persist transcript ──
    const { error: saveErr } = await adminClient
      .from("transcripts")
      .update({
        content: fullText,
        segments: segments,
        status: "ready",
      })
      .eq("id", transcriptId);

    if (saveErr) {
      console.error("Save transcript error:", saveErr);
      throw new Error("Failed to save transcript");
    }

    // ── Update lecture status ──
    await adminClient
      .from("lectures")
      .update({ status: "ready" })
      .eq("id", lecture_id);

    return new Response(
      JSON.stringify({
        message: "Transcription complete",
        transcript_id: transcriptId,
        segment_count: segments.length,
        duration: whisperData.duration,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Function error:", err);

    // Try to update transcript status to failed
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL");
      const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
      const adminClient = createClient(supabaseUrl, serviceKey);

      // Try to parse the request body to get lecture_id
      let lectureId: string | null = null;
      try {
        const text = await req.text();
        const body = JSON.parse(text);
        lectureId = body?.lecture_id;
      } catch (_e) {
        // Body already consumed, try to extract from URL or ignore
      }

      if (lectureId) {
        // Try to find user_id from the auth header
        const authHeader = req.headers.get("Authorization");
        if (authHeader) {
          try {
            const userClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY"), {
              global: { headers: { Authorization: authHeader } },
            });
            const { data: { user } } = await userClient.auth.getUser();

            if (user) {
              await adminClient
                .from("transcripts")
                .update({ status: "failed" })
                .eq("lecture_id", lectureId)
                .eq("user_id", user.id);
            }
          } catch (_e) {
            // Best effort cleanup
          }
        }
      }
    } catch (cleanupErr) {
      console.error("Cleanup error:", cleanupErr);
    }

    return new Response(
      JSON.stringify({ error: err.message || "Transcription failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
