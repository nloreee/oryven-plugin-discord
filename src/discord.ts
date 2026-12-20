export type DiscordLocale = "en" | "it";

export const DEFAULT_ORYVEN_AVATAR_URL =
  "https://raw.githubusercontent.com/imLolloTv/oryven/main/apps/web/public/apple-touch-icon.png";

export interface DiscordEmbedField {
  name: string;
  value: string;
  inline?: boolean;
}

export interface DiscordEmbed {
  title: string;
  description?: string;
  color: number;
  fields?: DiscordEmbedField[];
  thumbnail?: { url: string };
  footer?: { text: string };
  timestamp?: string;
}

export interface DiscordWebhookPayload {
  username?: string;
  avatar_url?: string;
  embeds: DiscordEmbed[];
}

export interface WatchEventInput {
  username: string;
  title: string;
  mediaType: "movie" | "tv_show" | "anime";
  episodeCode?: string | null;
  episodeName?: string | null;
  rating?: number | null;
  isRewatch?: boolean;
  posterUrl?: string | null;
  watchedAt?: string;
  locale?: string | null;
}

const DISCORD_WEBHOOK_REGEX =
  /^https:\/\/(?:(?:ptb|canary)\.)?(?:discord\.com|discordapp\.com)\/api\/webhooks\/\d+\/[A-Za-z0-9._-]+$/i;

const PRIVATE_HOST_REGEX =
  /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[?::1\]?|.*\.local$)/i;

export function isValidDiscordWebhookUrl(url: string): boolean {
  return DISCORD_WEBHOOK_REGEX.test(url.trim());
}

export function normalizeDiscordLocale(raw?: string | null): DiscordLocale {
  return typeof raw === "string" && raw.trim().toLowerCase().startsWith("it") ? "it" : "en";
}

export function resolvePublicAvatarUrl(customUrl?: string | null): string {
  const candidate = typeof customUrl === "string" ? customUrl.trim() : "";
  if (candidate) {
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === "https:" && !PRIVATE_HOST_REGEX.test(parsed.hostname)) {
        return parsed.toString();
      }
    } catch {
      // Fall back to default public Oryven logo URL
    }
  }
  return DEFAULT_ORYVEN_AVATAR_URL;
}

const STRINGS = {
  en: {
    user: "User",
    type: "Type",
    movie: "Movie",
    tvShow: "TV Show",
    anime: "Anime",
    rating: "Rating",
    rewatch: "Rewatch",
    yes: "Yes",
    episodePrefix: "Episode",
    footer: "Oryven Media Tracker",
    testTitle: "Oryven Discord Bridge Connected",
    testDescription:
      "Your Oryven instance is ready to post rich watch activity embeds to this channel.",
  },
  it: {
    user: "Utente",
    type: "Tipo",
    movie: "Film",
    tvShow: "Serie TV",
    anime: "Anime",
    rating: "Voto",
    rewatch: "Rewatch",
    yes: "Sì",
    episodePrefix: "Episodio",
    footer: "Oryven Media Tracker",
    testTitle: "Oryven Discord Bridge connesso",
    testDescription:
      "La tua istanza Oryven è pronta a inviare notifiche di visione in questo canale.",
  },
} as const;

export function buildWatchEmbed(
  event: WatchEventInput,
  localeInput?: string | null,
): DiscordEmbed {
  const locale = normalizeDiscordLocale(localeInput ?? event.locale);
  const t = STRINGS[locale];
  const isMovie = event.mediaType === "movie";
  const color = isMovie ? 0x3b82f6 : 0x34d399;
  const heading = event.episodeCode
    ? `${event.title} · ${event.episodeCode}`
    : event.title;

  const mediaTypeLabel = isMovie
    ? t.movie
    : event.mediaType === "anime"
      ? t.anime
      : t.tvShow;

  const fields: DiscordEmbedField[] = [
    { name: t.user, value: `@${event.username}`, inline: true },
    { name: t.type, value: mediaTypeLabel, inline: true },
  ];

  if (event.rating !== undefined && event.rating !== null) {
    fields.push({ name: t.rating, value: `★ ${event.rating}/10`, inline: true });
  }
  if (event.isRewatch) {
    fields.push({ name: t.rewatch, value: t.yes, inline: true });
  }

  return {
    title: heading,
    description: event.episodeName ? `${t.episodePrefix}: **${event.episodeName}**` : undefined,
    color,
    fields,
    thumbnail: event.posterUrl ? { url: event.posterUrl } : undefined,
    footer: { text: t.footer },
    timestamp: event.watchedAt ?? new Date().toISOString(),
  };
}

export function buildWatchWebhookPayload(
  event: WatchEventInput,
  options?: { botUsername?: string; locale?: string | null; avatarUrl?: string | null },
): DiscordWebhookPayload {
  return {
    username: options?.botUsername?.trim() || "Oryven",
    avatar_url: resolvePublicAvatarUrl(options?.avatarUrl),
    embeds: [buildWatchEmbed(event, options?.locale ?? event.locale)],
  };
}

export function buildTestWebhookPayload(
  botUsername = "Oryven",
  localeInput: string | null = "en",
  avatarUrl?: string | null,
): DiscordWebhookPayload {
  const locale = normalizeDiscordLocale(localeInput);
  const t = STRINGS[locale];
  return {
    username: botUsername,
    avatar_url: resolvePublicAvatarUrl(avatarUrl),
    embeds: [
      {
        title: t.testTitle,
        description: t.testDescription,
        color: 0x3b82f6,
        footer: { text: `${t.footer} · v2.1.0` },
        timestamp: new Date().toISOString(),
      },
    ],
  };
}
