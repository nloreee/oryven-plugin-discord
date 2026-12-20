import { describe, expect, it } from "bun:test";
import {
  buildTestWebhookPayload,
  buildWatchEmbed,
  buildWatchWebhookPayload,
  DEFAULT_ORYVEN_AVATAR_URL,
  isValidDiscordWebhookUrl,
  resolvePublicAvatarUrl,
} from "./discord.ts";

describe("oryven-plugin-discord", () => {
  it("validates Discord webhook URLs strictly", () => {
    expect(isValidDiscordWebhookUrl("https://discord.com/api/webhooks/123456789/abcdef_123-XYZ")).toBe(true);
    expect(isValidDiscordWebhookUrl("https://evil.example.com/webhooks/123/abc")).toBe(false);
    expect(isValidDiscordWebhookUrl("http://discord.com/api/webhooks/123/abc")).toBe(false);
  });

  it("resolves Oryven public logo avatar_url and ignores private LAN URLs", () => {
    expect(resolvePublicAvatarUrl()).toBe(DEFAULT_ORYVEN_AVATAR_URL);
    expect(resolvePublicAvatarUrl("http://localhost:3000/logo.png")).toBe(DEFAULT_ORYVEN_AVATAR_URL);
    expect(resolvePublicAvatarUrl("https://192.168.1.50/logo.png")).toBe(DEFAULT_ORYVEN_AVATAR_URL);
    expect(resolvePublicAvatarUrl("https://cdn.example.com/oryven.png")).toBe(
      "https://cdn.example.com/oryven.png",
    );
  });

  it("builds localized English and Italian watch embeds with avatar_url", () => {
    const enPayload = buildWatchWebhookPayload(
      {
        username: "alex",
        title: "Severance",
        mediaType: "tv_show",
        episodeCode: "S01E04",
        episodeName: "The You You Are",
        rating: 9.5,
        isRewatch: true,
      },
      { botUsername: "Oryven", locale: "en" },
    );
    expect(enPayload.avatar_url).toBe(DEFAULT_ORYVEN_AVATAR_URL);
    expect(enPayload.embeds[0]?.title).toBe("Severance · S01E04");
    expect(enPayload.embeds[0]?.description).toBe("Episode: **The You You Are**");
    expect(enPayload.embeds[0]?.fields?.some((f) => f.name === "User" && f.value === "@alex")).toBe(true);
    expect(enPayload.embeds[0]?.fields?.some((f) => f.name === "Type" && f.value === "TV Show")).toBe(true);
    expect(enPayload.embeds[0]?.fields?.some((f) => f.name === "Rating" && f.value === "★ 9.5/10")).toBe(true);
    expect(enPayload.embeds[0]?.fields?.some((f) => f.name === "Rewatch" && f.value === "Yes")).toBe(true);

    const itEmbed = buildWatchEmbed(
      {
        username: "lollo",
        title: "Dune: Part Two",
        mediaType: "movie",
        rating: 9,
        isRewatch: true,
      },
      "it-IT",
    );
    expect(itEmbed.fields?.some((f) => f.name === "Utente" && f.value === "@lollo")).toBe(true);
    expect(itEmbed.fields?.some((f) => f.name === "Tipo" && f.value === "Film")).toBe(true);
    expect(itEmbed.fields?.some((f) => f.name === "Voto" && f.value === "★ 9/10")).toBe(true);
    expect(itEmbed.fields?.some((f) => f.name === "Rewatch" && f.value === "Sì")).toBe(true);
  });

  it("builds localized test payloads with Oryven avatar_url", () => {
    const enTest = buildTestWebhookPayload("Oryven", "en");
    expect(enTest.username).toBe("Oryven");
    expect(enTest.avatar_url).toBe(DEFAULT_ORYVEN_AVATAR_URL);
    expect(enTest.embeds[0]?.title).toBe("Oryven Discord Bridge Connected");

    const itTest = buildTestWebhookPayload("Oryven", "it");
    expect(itTest.avatar_url).toBe(DEFAULT_ORYVEN_AVATAR_URL);
    expect(itTest.embeds[0]?.title).toBe("Oryven Discord Bridge connesso");
  });
});
