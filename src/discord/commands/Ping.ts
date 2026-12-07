import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../DiscordTypes";

export default {
  data: new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Test to see if the bot is online."),

  async callback(interaction) {
    await interaction.deferReply();
    await interaction.editReply({ content: "Pong!" });
  },
} as Command;
