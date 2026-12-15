import { describe, expect, it } from "bun:test";
import {
  buildTestWebhookPayload,
  buildWatchEmbed,
  isValidDiscordWebhookUrl,
} from "./discord.ts";

describe("oryven-plugin-discord", () => {
  it("validates Discord webhook URLs strictly", () => {
    expect(isValidDiscordWebhookUrl("https://discord.com/api/webhooks/123456789/abcdef_123-XYZ")).toBe(true);
    expect(isValidDiscordWebhookUrl("https://evil.example.com/webhooks/123/abc")).toBe(false);
    expect(isValidDiscordWebhookUrl("http://discord.com/api/webhooks/123/abc")).toBe(false);
  });

  it("builds a rich embed for a TV episode watch", () => {
    const embed = buildWatchEmbed({
      username: "alex",
      title: "Severance",
      mediaType: "tv_show",
      episodeCode: "S01E04",
      episodeName: "The You You Are",
      rating: 9.5,
      isRewatch: false,
    });
    expect(embed.title).toBe("Severance · S01E04");
    expect(embed.color).toBe(0x34d399);
    expect(embed.fields?.some((f) => f.name === "Rating" && f.value === "★ 9.5/10")).toBe(true);
  });

  it("builds a test payload with default username", () => {
    const payload = buildTestWebhookPayload();
    expect(payload.username).toBe("Oryven");
    expect(payload.embeds.length).toBe(1);
  });
});
