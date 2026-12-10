import {
  type AutocompleteInteraction,
  type ChatInputCommandInteraction,
  Client,
  Events,
  type GuildMember,
  IntentsBitField,
  MessageFlags,
  REST,
  Routes,
} from "discord.js";
import * as fs from "fs";
import Config from "../utils/Config";
import Logger from "../utils/Logger";
import type { Command } from "./DiscordTypes";

export default class DiscordHandler {
  private static client: Client;
  private static commands: Command[] = [];

  public async Init(): Promise<void> {
    Logger.Info("discord", "Starting up discord...");

    const token = Config.DiscordToken();
    const id = Config.DiscordId();
    DiscordHandler.client = new Client({
      intents: [
        IntentsBitField.Flags.Guilds,
        IntentsBitField.Flags.GuildMessages,
      ],
    });

    this.Events();
    await this.LoadCommands();
    await this.DeployCommands(token, id);
    await DiscordHandler.client.login(token);

    Logger.Success("discord", "Discord is online.");
  }

  private async DeployCommands(token: string, id: string): Promise<void> {
    Logger.Info("discord", "Deploying discord commands...");

    const rest = new REST({ version: "10" });

    rest.setToken(token);

    const commands = DiscordHandler.commands.map((command) =>
      command.data.toJSON(),
    );

    try {
      await rest.put(Routes.applicationCommands(id), {
        body: commands,
      });

      Logger.Success(
        "discord",
        `Successfully deployed ${commands.length.toString()} commands.`,
      );
    } catch (error) {
      Logger.Fatal("discord", "Failed to deploy discord commands.", error);
    }
  }
  private async LoadCommands(): Promise<void> {
    Logger.Info("discord", "Loading commands...");

    const files = fs.readdirSync(`${__dirname}/commands`);
    let loaded = 0;

    for (const file of files) {
      try {
        const command =
          // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
          (await import(`${__dirname}/commands/${file}`)).default as Command;

        if (!("data" in command) || !("callback" in command)) {
          Logger.Warn(
            "discord",
            "Missing command callback or data for command",
            file,
          );
          continue;
        }

        DiscordHandler.commands.push(command);
        loaded++;

        Logger.Info("discord", `Loaded command ${command.data.name}.`);
      } catch (error) {
        Logger.Error("discord", "Failed to load command file", file, error);
      }
    }

    if (loaded !== files.length) {
      Logger.Fatal("discord", "Failed to load commands.");
    }

    Logger.Success(
      "discord",
      `Successfully loaded ${files.length.toString()} commands.`,
    );
  }

  private Events(): void {
    DiscordHandler.client.once(Events.ClientReady, () => {
      Logger.Success(
        "discord",
        `Discord is online, logged in as`,
        DiscordHandler.client.user?.tag,
      );
    });
    DiscordHandler.client.on(Events.InteractionCreate, (interaction) => {
      if (interaction.isChatInputCommand()) {
        void this.OnCommand(interaction);
        return;
      }
      if (interaction.isAutocomplete()) {
        void this.OnCompletion(interaction);
        return;
      }
    });
  }
  private async OnCompletion(
    interaction: AutocompleteInteraction,
  ): Promise<void> {
    const command = DiscordHandler.commands.find(
      (command) => command.data.name === interaction.commandName,
    );

    if (!command) {
      return;
    }
    if (!command.autocomplete) {
      return;
    }

    const option = interaction.options.getFocused(true);
    const group = interaction.options.getSubcommandGroup(false);
    const subcommand = interaction.options.getSubcommand(false);
    const key = [group, subcommand, option.name]
      .filter((value) => value !== null)
      .join(".");
    const callback = command.autocomplete[key];

    if (!callback) {
      await interaction.respond([]);
      return;
    }

    try {
      callback(interaction);
    } catch (error) {
      Logger.Error(
        "discord",
        `Failed to run autocomplete for key ${key}`,
        error,
      );
    }
  }
  private async OnCommand(
    interaction: ChatInputCommandInteraction,
  ): Promise<void> {
    if (!interaction.guild) {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      await interaction.editReply({
        content: "You may only use me in a server!",
      });
      return;
    }

    const member = interaction.member as GuildMember;
    const requiredRole = Config.DiscordRole();

    if (requiredRole && !member.roles.cache.has(requiredRole)) {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      await interaction.editReply({
        content: "You do not have the permissions to use my commands.",
      });
      return;
    }

    const command = DiscordHandler.commands.find(
      (command) => command.data.name === interaction.commandName,
    );

    if (!command) {
      Logger.Error(
        "discord",
        `${interaction.user.username} (#${interaction.user.id}) attempted to run a non-existing command.`,
        interaction.commandName,
      );
      return;
    }

    const subcommand = interaction.options.getSubcommand(false);

    Logger.Info(
      "discord",
      `${interaction.user.username} (#${interaction.user.id}) used command /${subcommand ? `${interaction.commandName} ${subcommand}` : interaction.commandName}.`,
    );

    try {
      await command.callback(interaction);
    } catch (error) {
      Logger.Error(
        "discord",
        `Failed to run command ${interaction.commandName} for ${interaction.user.username} (#${interaction.user.id})`,
        error,
      );

      if (!interaction.deferred) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      }

      await interaction.editReply({
        content:
          "Something went wrong while trying to run this command for you. Please check logs for the issue, and if not resolvable for you, please make a issue report at our github: https://github.com/Espryra/Server-Handler.",
      });
    }
  }
}
