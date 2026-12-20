const DISCORD_WEBHOOK_RE =
  /^https:\/\/(?:(?:ptb|canary)\.)?(?:discord\.com|discordapp\.com)\/api\/webhooks\/\d+\/[A-Za-z0-9._-]+$/i;

function isValidDiscordWebhook(url) {
  return typeof url === "string" && DISCORD_WEBHOOK_RE.test(url.trim());
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

/**
 * Server-side Oryven domain event handler (#162).
 * Automatically delivers rich Discord embeds when watches or ratings are logged,
 * using the webhook URL stored securely as a server-side secret in Oryven's DB.
 */
export async function onEvent(event, ctx) {
  const webhookUrl = await ctx.getSecret("webhookUrl");
  if (!webhookUrl || !isValidDiscordWebhook(webhookUrl)) {
    return;
  }

  const botUsername =
    typeof ctx.config?.botUsername === "string" && ctx.config.botUsername.trim()
      ? ctx.config.botUsername.trim()
      : "Oryven";
  const notifyWatched = ctx.config?.notifyWatched !== false;
  const notifyRatings = ctx.config?.notifyRatings !== false;
  const payload = event.payload || {};
  const media = payload.media || null;
  const username = payload.username || "Oryven User";

  if (!media || !media.title) return;

  let embed = null;

  if (event.type === "activity.created" && notifyWatched) {
    const act = payload.activity || {};
    const ep = payload.episode || null;
    const epTag =
      ep && ep.seasonNumber !== undefined && ep.episodeNumber !== undefined
        ? ` S${pad2(ep.seasonNumber)}E${pad2(ep.episodeNumber)}${ep.name ? ` · ${ep.name}` : ""}`
        : "";
    const actionLabel = act.isRewatch ? "Rewatched" : "Watched";
    const fields = [];
    if (act.source) fields.push({ name: "Source", value: String(act.source), inline: true });
    if (act.notes) fields.push({ name: "Notes", value: String(act.notes).slice(0, 400), inline: false });

    embed = {
      title: `${actionLabel}: ${media.title}${epTag}`,
      color: 0x3b82f6,
      author: { name: username },
      ...(media.posterUrl ? { thumbnail: { url: media.posterUrl } } : {}),
      ...(fields.length > 0 ? { fields } : {}),
      footer: { text: "Oryven" },
      timestamp: event.timestamp,
    };
  } else if (event.type === "library.item.updated" && notifyRatings) {
    const lib = payload.library || {};
    if (lib.rating === null || lib.rating === undefined) return;
    const fields = [{ name: "Rating", value: `${lib.rating} / 10`, inline: true }];
    if (lib.notes) fields.push({ name: "Review", value: String(lib.notes).slice(0, 400), inline: false });

    embed = {
      title: `Rated: ${media.title}`,
      color: 0xf59e0b,
      author: { name: username },
      ...(media.posterUrl ? { thumbnail: { url: media.posterUrl } } : {}),
      fields,
      footer: { text: "Oryven" },
      timestamp: event.timestamp,
    };
  }

  if (!embed) return;

  const res = await ctx.fetch(webhookUrl.trim(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: botUsername,
      embeds: [embed],
    }),
  });

  if (!res.ok) {
    throw new Error(`Discord webhook delivery failed (HTTP ${res.status})`);
  }
}

export default onEvent;
