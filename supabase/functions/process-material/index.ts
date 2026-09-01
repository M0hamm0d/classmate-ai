// ============================================
// ClassMate AI — Process Material Edge Function
// ============================================
// Processes uploaded learning materials:
// - PDF: extracts text via OpenAI Vision (page screenshots)
// - Image: OCR via OpenAI Vision
// - Audio: transcription via OpenAI Whisper
//
// After extraction, generates a summary using GPT-4o.
//
// Invoke from client:
//   const { data, error } = await supabase.functions.invoke('process-material', {
//     body: { material_id }
//   })

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// File type → processing pipeline
const FILE_PROCESSORS: Record<string, string> = {
  pdf: "vision",
  image: "vision",
  audio: "whisper",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // ── Auth ──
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
    const { material_id } = await req.json();

    if (!material_id) {
      return new Response(
        JSON.stringify({ error: "material_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── Service role client ──
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const adminClient = createClient(supabaseUrl, serviceKey);

    // ── Fetch material ──
    const { data: material, error: mErr } = await adminClient
      .from("learning_materials")
      .select("*")
      .eq("id", material_id)
      .eq("user_id", user.id)
      .single();

    if (mErr || !material) {
      return new Response(
        JSON.stringify({ error: "Material not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Mark as processing
    await adminClient
      .from("learning_materials")
      .update({ status: "processing" })
      .eq("id", material_id);

    // ── Get signed URL for the file ──
    const { data: signedUrl, error: urlErr } = await adminClient.storage
      .from("materials")
      .createSignedUrl(material.storage_path, 3600);

    if (urlErr || !signedUrl) {
      throw new Error("Failed to get file URL");
    }

    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openaiKey) {
      throw new Error("OPENAI_API_KEY is not configured");
    }

    let extractedText = "";
    const metadata: Record<string, any> = {};

    // ── Process based on file type ──
    const pipeline = FILE_PROCESSORS[material.file_type];

    if (pipeline === "whisper") {
      // ── Audio transcription ──
      const fileRes = await fetch(signedUrl.signedUrl);
      if (!fileRes.ok) throw new Error("Failed to download audio file");

      const formData = new FormData();
      const blob = await fileRes.blob();
      formData.append("file", blob, material.file_name);
      formData.append("model", "whisper-1");
      formData.append("response_format", "verbose_json");

      const whisperRes = await fetch("https://api.openai.com/v1/audio/transcriptions", {
        method: "POST",
        headers: { Authorization: `Bearer ${openaiKey}` },
        body: formData,
      });

      if (!whisperRes.ok) {
        const errBody = await whisperRes.text();
        console.error("Whisper error:", whisperRes.status, errBody);
        throw new Error(`Transcription failed: ${whisperRes.status}`);
      }

      const whisperData = await whisperRes.json();
      extractedText = whisperData.text || "";
      metadata.duration = whisperData.duration || 0;
      metadata.language = whisperData.language || "unknown";

    } else if (pipeline === "vision") {
      // ── PDF or Image: use GPT-4o Vision ──
      // For PDFs, we send as a data URL. For images, same approach.
      const fileRes = await fetch(signedUrl.signedUrl);
      if (!fileRes.ok) throw new Error("Failed to download file");

      const arrayBuffer = await fileRes.arrayBuffer();
      const base64 = btoa(
        new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), "")
      );

      const dataUrl = `data:${material.mime_type};base64,${base64}`;

      const visionPrompt = material.file_type === "pdf"
        ? "Extract ALL text content from this PDF document. Preserve the structure: headings, paragraphs, lists, tables. Return the complete text content. If there are multiple pages, extract content from all pages."
        : "Extract ALL text content visible in this image. Include any text, labels, equations, diagrams descriptions. Return the complete text content.";

      const visionRes = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o",
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: visionPrompt },
                {
                  type: "image_url",
                  image_url: {
                    url: dataUrl,
                    detail: "high",
                  },
                },
              ],
            },
          ],
          max_tokens: 4096,
          temperature: 0.1,
        }),
      });

      if (!visionRes.ok) {
        const errBody = await visionRes.text();
        console.error("Vision error:", visionRes.status, errBody);
        throw new Error(`Text extraction failed: ${visionRes.status}`);
      }

      const visionData = await visionRes.json();
      extractedText = visionData.choices?.[0]?.message?.content || "";

      if (material.file_type === "pdf") {
        // Try to estimate page count from the extracted text
        const pageMatches = extractedText.match(/---\s*Page\s*\d+/gi);
        metadata.estimated_pages = pageMatches ? pageMatches.length : null;
      }

      if (material.file_type === "image") {
        metadata.dimensions = "extracted via vision";
      }
    }

    if (!extractedText.trim()) {
      throw new Error("No text could be extracted from this file");
    }

    // ── Generate summary ──
    let summary = "";
    try {
      const summaryRes = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o",
          messages: [
            {
              role: "system",
              content: "You are a study assistant. Create a concise summary of the provided material. Focus on key concepts, main points, and important details. Keep it to 2-4 paragraphs.",
            },
            {
              role: "user",
              content: `Summarize this learning material:\n\n${extractedText.substring(0, 12000)}`,
            },
          ],
          max_tokens: 1024,
          temperature: 0.3,
        }),
      });

      if (summaryRes.ok) {
        const summaryData = await summaryRes.json();
        summary = summaryData.choices?.[0]?.message?.content || "";
      }
    } catch (summaryErr) {
      console.error("Summary generation failed (non-fatal):", summaryErr);
      // Summary is optional — don't fail the whole process
    }

    // ── Save results ──
    const { error: saveErr } = await adminClient
      .from("learning_materials")
      .update({
        status: "ready",
        extracted_text: extractedText,
        summary: summary || null,
        metadata,
        error_message: null,
      })
      .eq("id", material_id);

    if (saveErr) {
      console.error("Save error:", saveErr);
      throw new Error("Failed to save processed material");
    }

    return new Response(
      JSON.stringify({
        material_id,
        status: "ready",
        text_length: extractedText.length,
        has_summary: !!summary,
        message: "Material processed successfully",
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Function error:", err);

    // Try to update status to failed
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL");
      const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
      const adminClient = createClient(supabaseUrl, serviceKey);
      const body = await req.clone().json().catch(() => ({}));

      if (body?.material_id) {
        await adminClient
          .from("learning_materials")
          .update({
            status: "failed",
            error_message: err.message?.substring(0, 500) || "Processing failed",
          })
          .eq("id", body.material_id);
      }
    } catch (cleanupErr) {
      console.error("Cleanup error:", cleanupErr);
    }

    return new Response(
      JSON.stringify({ error: err.message || "Failed to process material" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
