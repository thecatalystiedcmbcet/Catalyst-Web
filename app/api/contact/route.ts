import { NextResponse } from "next/server";
import { checkBotId } from "botid/server";

// Discord embed field values are capped at 1024 chars.
const clip = (v: unknown, max = 1024) =>
  (typeof v === "string" ? v.trim() : "").slice(0, max) || "—";

export async function POST(req: Request) {
  const verification = await checkBotId();
  if (verification.isBot) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  const webhookUrl = process.env.CONTACT_DISCORD_WEBHOOK_URL;
  if (!webhookUrl) {
    console.error("[contact] CONTACT_DISCORD_WEBHOOK_URL is not set");
    return NextResponse.json({ error: "Contact form is not configured" }, { status: 500 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (typeof body.name !== "string" || !body.name.trim() ||
      typeof body.email !== "string" || !body.email.trim() ||
      typeof body.message !== "string" || !body.message.trim()) {
    return NextResponse.json({ error: "Name, email and message are required" }, { status: 400 });
  }

  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      // Never let user input ping @everyone / roles
      allowed_mentions: { parse: [] },
      embeds: [
        {
          title: "New Contact Submission",
          color: 5814783,
          fields: [
            { name: "👤 Name", value: clip(body.name, 256), inline: true },
            { name: "📧 Email", value: clip(body.email, 256), inline: true },
            { name: "📞 Phone", value: clip(body.phone, 64), inline: true },
            { name: "📝 Subject", value: clip(body.subject, 256) },
            { name: "💬 Message", value: clip(body.message) },
          ],
          timestamp: new Date().toISOString(),
        },
      ],
    }),
  });

  if (!res.ok) {
    console.error("[contact] Discord webhook failed", res.status, await res.text().catch(() => ""));
    return NextResponse.json({ error: "Failed to send message" }, { status: 502 });
  }

  return NextResponse.json({ success: true });
}
