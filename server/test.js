const DISCORD_WEBHOOK_RE =
  /^https:\/\/(?:(?:ptb|canary)\.)?(?:discord\.com|discordapp\.com)\/api\/webhooks\/\d+\/[A-Za-z0-9._-]+$/i;

/**
 * Custom plugin route: POST /api/v1/p/oryven-plugin-discord/test (admin-only).
 * Sends a test embed from the server using the stored `webhookUrl` secret.
 */
export async function handler(_req, ctx) {
  const webhookUrl = await ctx.getSecret("webhookUrl");
  if (!webhookUrl || !DISCORD_WEBHOOK_RE.test(webhookUrl.trim())) {
    return {
      status: 400,
      body: {
        error: {
          message: "Save a valid Discord webhook URL (https://discord.com/api/webhooks/...) first.",
        },
      },
    };
  }

  const botUsername =
    typeof ctx.config?.botUsername === "string" && ctx.config.botUsername.trim()
      ? ctx.config.botUsername.trim()
      : "Oryven";

  const res = await ctx.fetch(webhookUrl.trim(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: botUsername,
      embeds: [
        {
          title: "Oryven Discord Webhooks Connected",
          description: "Automatic server-side watch & rating notifications are active.",
          color: 0x22c55e,
          footer: { text: "Oryven Plugin API v0.2.0" },
          timestamp: new Date().toISOString(),
        },
      ],
    }),
  });

  if (!res.ok) {
    return {
      status: 502,
      body: {
        error: { message: `Discord rejected the test webhook (HTTP ${res.status}).` },
      },
    };
  }

  return {
    status: 200,
    body: { ok: true, message: "Test embed delivered to Discord." },
  };
}

export default handler;
