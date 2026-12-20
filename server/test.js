const DISCORD_WEBHOOK_RE =
  /^https:\/\/(?:(?:ptb|canary)\.)?(?:discord\.com|discordapp\.com)\/api\/webhooks\/\d+\/[A-Za-z0-9._-]+$/i;

const DEFAULT_ORYVEN_AVATAR_URL =
  "https://raw.githubusercontent.com/imLolloTv/oryven/main/apps/web/public/apple-touch-icon.png";

const PRIVATE_HOST_RE =
  /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[?::1\]?|.*\.local$)/i;

function resolveAvatarUrl(customUrl) {
  const candidate = typeof customUrl === "string" ? customUrl.trim() : "";
  if (candidate) {
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === "https:" && !PRIVATE_HOST_RE.test(parsed.hostname)) {
        return parsed.toString();
      }
    } catch {}
  }
  return DEFAULT_ORYVEN_AVATAR_URL;
}

/**
 * Custom plugin route: POST /api/v1/p/oryven-plugin-discord/test (admin-only).
 * Sends a localized test embed from the server with Oryven's logo as avatar_url.
 */
export async function handler(req, ctx) {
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

  const langHint =
    ctx.config?.language && ctx.config.language !== "auto"
      ? String(ctx.config.language)
      : String(req.query?.locale || req.headers?.["accept-language"] || "en");
  const isIt = langHint.toLowerCase().startsWith("it");

  const embed = {
    title: isIt ? "Oryven Discord Bridge connesso" : "Oryven Discord Bridge Connected",
    description: isIt
      ? "La tua istanza Oryven è pronta a inviare notifiche di visione e valutazioni in questo canale."
      : "Your Oryven instance is ready to post automatic watch & rating embeds to this channel.",
    color: 0x22c55e,
    footer: { text: "Oryven Media Tracker · v2.1.0" },
    timestamp: new Date().toISOString(),
  };

  const avatarUrl = resolveAvatarUrl(ctx.config?.avatarUrl);
  let res = await ctx.fetch(webhookUrl.trim(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: botUsername,
      avatar_url: avatarUrl,
      embeds: [embed],
    }),
  });

  if (!res.ok && res.status === 400 && avatarUrl) {
    res = await ctx.fetch(webhookUrl.trim(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: botUsername,
        embeds: [embed],
      }),
    });
  }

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
    body: {
      ok: true,
      message: isIt ? "Messaggio di test inviato su Discord." : "Test embed delivered to Discord.",
    },
  };
}

export default handler;
