// ============================================
// ClassMate AI — Send Reminder Email Edge Function
// ============================================
// Sends email notifications for study reminders.
// Uses Resend API for email delivery.
//
// Invoke from client:
//   const { data, error } = await supabase.functions.invoke('send-reminder-email', {
//     body: {
//       reminder_id: "uuid",
//       title: "Review: Neural Networks",
//       description: "You have 5 flashcards marked as hard",
//       action_route: "/lectures/uuid"
//     }
//   })
//
// Requires RESEND_API_KEY secret set in Supabase Edge Functions.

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
    const { reminder_id, title, description, action_route } = await req.json();

    if (!title) {
      return new Response(
        JSON.stringify({ error: "title is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── Check if user has email notifications enabled ──
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const adminClient = createClient(supabaseUrl, serviceKey);

    const { data: prefs } = await adminClient
      .from("reminder_preferences")
      .select("email_notifications, quiet_hours_start, quiet_hours_end")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!prefs?.email_notifications) {
      return new Response(
        JSON.stringify({ message: "Email notifications disabled by user" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── Check quiet hours ──
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const currentMinutes = hours * 60 + minutes;

    if (prefs.quiet_hours_start && prefs.quiet_hours_end) {
      const [startH, startM] = prefs.quiet_hours_start.split(":").map(Number);
      const [endH, endM] = prefs.quiet_hours_end.split(":").map(Number);
      const startMinutes = startH * 60 + startM;
      const endMinutes = endH * 60 + endM;

      let inQuietHours = false;
      if (startMinutes > endMinutes) {
        inQuietHours = currentMinutes >= startMinutes || currentMinutes < endMinutes;
      } else {
        inQuietHours = currentMinutes >= startMinutes && currentMinutes < endMinutes;
      }

      if (inQuietHours) {
        return new Response(
          JSON.stringify({ message: "Skipped: quiet hours" }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // ── Check if reminder email was already sent (idempotency) ──
    if (reminder_id) {
      const { data: existing } = await adminClient
        .from("study_reminders")
        .select("id")
        .eq("id", reminder_id)
        .eq("is_dismissed", true)
        .maybeSingle();

      // If already dismissed, don't send email
      if (existing) {
        return new Response(
          JSON.stringify({ message: "Reminder already dismissed" }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // ── Send email via Resend ──
    const resendKey = Deno.env.get("RESEND_API_KEY");
    if (!resendKey) {
      console.warn("RESEND_API_KEY not configured — skipping email");
      return new Response(
        JSON.stringify({ message: "Email service not configured" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const baseUrl = Deno.env.get("SITE_URL") || "http://localhost:5173";
    const actionUrl = action_route ? `${baseUrl}${action_route}` : baseUrl;

    const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8fafc; margin: 0; padding: 40px 20px; }
    .container { max-width: 480px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    .header { background: #2563eb; padding: 24px 32px; }
    .header h1 { color: white; font-size: 20px; margin: 0; font-weight: 600; }
    .header p { color: rgba(255,255,255,0.8); font-size: 13px; margin: 4px 0 0; }
    .body { padding: 32px; }
    .title { font-size: 18px; font-weight: 600; color: #0f172a; margin: 0 0 8px; }
    .desc { font-size: 14px; color: #475569; line-height: 1.5; margin: 0 0 24px; }
    .cta { display: inline-block; background: #2563eb; color: white; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-size: 14px; font-weight: 500; }
    .footer { padding: 16px 32px; background: #f8fafc; border-top: 1px solid #e2e8f0; }
    .footer p { font-size: 12px; color: #94a3b8; margin: 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>ClassMate</h1>
      <p>Study Reminder</p>
    </div>
    <div class="body">
      <h2 class="title">${title}</h2>
      <p class="desc">${description}</p>
      <a href="${actionUrl}" class="cta">Open ClassMate →</a>
    </div>
    <div class="footer">
      <p>You're receiving this because you enabled email reminders in ClassMate. <a href="${baseUrl}/profile" style="color: #2563eb;">Manage preferences</a></p>
    </div>
  </div>
</body>
</html>`;

    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${resendKey}`,
      },
      body: JSON.stringify({
        from: "ClassMate <reminders@classmate.app>",
        to: [user.email],
        subject: `📚 ${title}`,
        html: emailHtml,
      }),
    });

    if (!resendRes.ok) {
      const errBody = await resendRes.text();
      console.error("Resend API error:", resendRes.status, errBody);
      throw new Error(`Email send failed: ${resendRes.status}`);
    }

    const resendData = await resendRes.json();

    return new Response(
      JSON.stringify({
        message: "Email sent successfully",
        email_id: resendData.id,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Function error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Failed to send email" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
