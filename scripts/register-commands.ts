import { MARKET_COMMAND } from "../src/commands.js";

async function main() {
  const applicationId = process.env.DISCORD_APPLICATION_ID;
  const botToken = process.env.DISCORD_BOT_TOKEN;
  const guildId = process.env.DISCORD_GUILD_ID; // Optional: nếu set sẽ đăng ký tức thì cho server đó

  if (!applicationId || !botToken) {
    throw new Error(
      "Missing DISCORD_APPLICATION_ID or DISCORD_BOT_TOKEN environment variables.",
    );
  }

  const url = guildId
    ? `https://discord.com/api/v10/applications/${applicationId}/guilds/${guildId}/commands`
    : `https://discord.com/api/v10/applications/${applicationId}/commands`;

  const res = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bot ${botToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([MARKET_COMMAND]),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(
      `Failed to register commands (${res.status}): ${JSON.stringify(data)}`,
    );
  }

  console.log(
    `Successfully registered /market command (${guildId ? `guild ${guildId}` : "global"})!`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
