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
}

const DISCORD_WEBHOOK_REGEX = /^https:\/\/(discord\.com|discordapp\.com)\/api\/webhooks\/\d+\/[A-Za-z0-9_-]+$/;

export function isValidDiscordWebhookUrl(url: string): boolean {
  return DISCORD_WEBHOOK_REGEX.test(url.trim());
}

export function buildWatchEmbed(event: WatchEventInput): DiscordEmbed {
  const isMovie = event.mediaType === "movie";
  const color = isMovie ? 0x3b82f6 : 0x34d399;
  const heading = event.episodeCode
    ? `${event.title} · ${event.episodeCode}`
    : event.title;

  const fields: DiscordEmbedField[] = [
    { name: "User", value: `@${event.username}`, inline: true },
    { name: "Type", value: isMovie ? "Movie" : event.mediaType === "anime" ? "Anime" : "TV Show", inline: true },
  ];

  if (event.rating !== undefined && event.rating !== null) {
    fields.push({ name: "Rating", value: `★ ${event.rating}/10`, inline: true });
  }
  if (event.isRewatch) {
    fields.push({ name: "Rewatch", value: "Yes", inline: true });
  }

  return {
    title: heading,
    description: event.episodeName ? `Episode: **${event.episodeName}**` : undefined,
    color,
    fields,
    thumbnail: event.posterUrl ? { url: event.posterUrl } : undefined,
    footer: { text: "Oryven Media Tracker" },
    timestamp: event.watchedAt ?? new Date().toISOString(),
  };
}

export function buildTestWebhookPayload(botUsername = "Oryven"): DiscordWebhookPayload {
  return {
    username: botUsername,
    embeds: [
      {
        title: "Oryven Discord Bridge Connected",
        description: "Your Oryven instance is ready to post rich watch activity embeds to this channel.",
        color: 0x3b82f6,
        footer: { text: "oryven-plugin-discord v1.0.0" },
        timestamp: new Date().toISOString(),
      },
    ],
  };
}
