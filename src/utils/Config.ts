export default abstract class Config {
  public static DiscordId(): string {
    const value = process.env.DISCORD_ID;

    if (!value) {
      throw new Error("DISCORD_ID is not set in environment.");
    }

    return value;
  }
  public static DiscordToken(): string {
    const value = process.env.DISCORD_TOKEN;

    if (!value) {
      throw new Error("DISCORD_TOKEN is not set in environment.");
    }

    return value;
  }
  public static DiscordRole(): string {
    const value = process.env.DISCORD_ROLE;

    if (!value) {
      throw new Error("DISCORD_ROLE is not set in environment.");
    }

    return value;
  }
}
