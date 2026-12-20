const DISCORD_WEBHOOK_RE =
  /^https:\/\/(?:(?:ptb|canary)\.)?(?:discord\.com|discordapp\.com)\/api\/webhooks\/\d+\/[A-Za-z0-9._-]+$/i;

const DEFAULT_ORYVEN_AVATAR_URL =
  "https://raw.githubusercontent.com/imLolloTv/oryven/main/apps/web/public/apple-touch-icon.png";

const PRIVATE_HOST_RE =
  /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[?::1\]?|.*\.local$)/i;

function isValidDiscordWebhook(url) {
  return typeof url === "string" && DISCORD_WEBHOOK_RE.test(url.trim());
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function resolveLocale(eventLocale, configLang) {
  const raw = String(configLang && configLang !== "auto" ? configLang : eventLocale || "en")
    .trim()
    .toLowerCase();
  return raw.startsWith("it") ? "it" : "en";
}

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

const I18N = {
  en: {
    watched: "Watched",
    rewatched: "Rewatched",
    rated: "Rated",
    user: "User",
    type: "Type",
    movie: "Movie",
    tvShow: "TV Show",
    anime: "Anime",
    rewatch: "Rewatch",
    yes: "Yes",
    source: "Source",
    notes: "Notes",
    rating: "Rating",
    review: "Review",
    footer: "Oryven Media Tracker",
  },
  it: {
    watched: "Visto",
    rewatched: "Rivisto",
    rated: "Valutato",
    user: "Utente",
    type: "Tipo",
    movie: "Film",
    tvShow: "Serie TV",
    anime: "Anime",
    rewatch: "Rewatch",
    yes: "Sì",
    source: "Fonte",
    notes: "Note",
    rating: "Voto",
    review: "Recensione",
    footer: "Oryven Media Tracker",
  },
};

/**
 * Server-side Oryven domain event handler (#162, discord#1).
 * Automatically delivers localized Discord embeds with Oryven's logo as avatar_url.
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
  const locale = resolveLocale(payload.locale, ctx.config?.language);
  const t = I18N[locale];
  const avatarUrl = resolveAvatarUrl(ctx.config?.avatarUrl);

  if (!media || !media.title) return;

  const mediaTypeLabel =
    media.mediaType === "movie"
      ? t.movie
      : media.mediaType === "anime"
        ? t.anime
        : t.tvShow;

  let embed = null;

  if (event.type === "activity.created" && notifyWatched) {
    const act = payload.activity || {};
    const ep = payload.episode || null;
    const epTag =
      ep && ep.seasonNumber !== undefined && ep.episodeNumber !== undefined
        ? ` S${pad2(ep.seasonNumber)}E${pad2(ep.episodeNumber)}${ep.name ? ` · ${ep.name}` : ""}`
        : "";
    const actionLabel = act.isRewatch ? t.rewatched : t.watched;
    const fields = [
      { name: t.user, value: `@${username}`, inline: true },
      { name: t.type, value: mediaTypeLabel, inline: true },
    ];
    if (act.isRewatch) fields.push({ name: t.rewatch, value: t.yes, inline: true });
    if (act.source) fields.push({ name: t.source, value: String(act.source), inline: true });
    if (act.notes) fields.push({ name: t.notes, value: String(act.notes).slice(0, 400), inline: false });

    embed = {
      title: `${actionLabel}: ${media.title}${epTag}`,
      color: media.mediaType === "movie" ? 0x3b82f6 : 0x34d399,
      author: { name: username },
      ...(media.posterUrl ? { thumbnail: { url: media.posterUrl } } : {}),
      fields,
      footer: { text: t.footer },
      timestamp: event.timestamp,
    };
  } else if (event.type === "library.item.updated" && notifyRatings) {
    const lib = payload.library || {};
    if (lib.rating === null || lib.rating === undefined) return;
    const fields = [
      { name: t.user, value: `@${username}`, inline: true },
      { name: t.type, value: mediaTypeLabel, inline: true },
      { name: t.rating, value: `★ ${lib.rating} / 10`, inline: true },
    ];
    if (lib.notes) fields.push({ name: t.review, value: String(lib.notes).slice(0, 400), inline: false });

    embed = {
      title: `${t.rated}: ${media.title}`,
      color: 0xf59e0b,
      author: { name: username },
      ...(media.posterUrl ? { thumbnail: { url: media.posterUrl } } : {}),
      fields,
      footer: { text: t.footer },
      timestamp: event.timestamp,
    };
  }

  if (!embed) return;

  const body = {
    username: botUsername,
    avatar_url: avatarUrl,
    embeds: [embed],
  };

  let res = await ctx.fetch(webhookUrl.trim(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  // Clean fallback: if Discord rejects avatar_url, retry without avatar_url so delivery never breaks
  if (!res.ok && res.status === 400 && body.avatar_url) {
    const fallbackBody = { username: botUsername, embeds: [embed] };
    res = await ctx.fetch(webhookUrl.trim(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fallbackBody),
    });
  }

  if (!res.ok) {
    throw new Error(`Discord webhook delivery failed (HTTP ${res.status})`);
  }
}

export default onEvent;
