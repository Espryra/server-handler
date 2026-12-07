import {
  type ChatInputCommandInteraction,
  Colors,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import type { Command } from "../DiscordTypes";
import InstanceManager from "../../managers/instances/InstancesManager";
import DiscordResponses from "../DiscordResponses";
import Logger from "../../utils/Logger";
import InstancesAutocomplete from "../autocompletes/InstancesAutocomplete";
import DockerHandler from "../../docker/DockerHandler";
import type { ContainerStats } from "../../docker/DockerTypes";
import Formatter from "../../utils/Formatter";
import Path from "node:path";
import GetSize from "../../utils/GetSize";

export default {
  data: new SlashCommandBuilder()
    .setName("instance")
    .setDescription("Manage your instances.")
    .addSubcommand((subcommand) =>
      subcommand
        .setName("create")
        .setDescription("Create a basic instance with an optional template.")
        .addStringOption((option) =>
          option
            .setName("name")
            .setDescription("The name of the instance.")
            .setRequired(true)
            .setMinLength(1)
            .setMaxLength(20),
        )
        .addNumberOption((option) =>
          option
            .setName("port")
            .setDescription("The port of the instance to run on.")
            .setRequired(true)
            .setMinValue(1024)
            .setMaxValue(65535),
        )
        .addStringOption((option) =>
          option
            .setName("template")
            .setDescription(
              "The template of the instance. Not answered will be default.",
            ),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("start")
        .setDescription("Start a instance.")
        .addStringOption((option) =>
          option
            .setName("name")
            .setDescription("The name of the instance.")
            .setRequired(true)
            .setAutocomplete(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("stop")
        .setDescription("Stop a instance.")
        .addStringOption((option) =>
          option
            .setName("name")
            .setDescription("The name of the instance.")
            .setRequired(true)
            .setAutocomplete(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("restart")
        .setDescription("Restart a instance.")
        .addStringOption((option) =>
          option
            .setName("name")
            .setDescription("The name of the instance.")
            .setRequired(true)
            .setAutocomplete(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("execute")
        .setDescription("Execute a command on a instance if online.")
        .addStringOption((option) =>
          option
            .setName("name")
            .setDescription("The name of the instance.")
            .setRequired(true)
            .setAutocomplete(true),
        )
        .addStringOption((option) =>
          option
            .setName("command")
            .setDescription("The command you want to execute on the instance.")
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand.setName("list").setDescription("List your instances."),
    ),
  autocomplete: {
    "start.name": InstancesAutocomplete,
    "stop.name": InstancesAutocomplete,
    "restart.name": InstancesAutocomplete,
    "execute.name": InstancesAutocomplete,
  },
  async callback(interaction) {
    const subcommand = interaction.options.getSubcommand(true);

    switch (subcommand) {
      case "create":
        void Create(interaction);
        break;
      case "start":
        void Start(interaction);
        break;
      case "stop":
        void Stop(interaction);
        break;
      case "restart":
        void Restart(interaction);
        break;
      case "execute":
        void Execute(interaction);
        break;
      case "list":
        void List(interaction);
        break;
      default:
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        await interaction.editReply({
          content: "This subcommand is not implemented yet!",
        });
        break;
    }
  },
} as Command;

async function List(interaction: ChatInputCommandInteraction): Promise<void> {
  const instances = InstanceManager.GetAll();

  if (instances.length === 0) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await interaction.editReply({
      embeds: [
        DiscordResponses.Build(
          Colors.Orange,
          "No Instances",
          "You do not have any instances to list.",
        ),
      ],
    });
    return;
  }

  await interaction.deferReply();
  await interaction.editReply({
    embeds: [
      DiscordResponses.Build(
        Colors.Orange,
        "Fetching Servers",
        "Hold tight while I fetch your servers and they're information...",
      ),
    ],
  });

  const stats: Record<number, ContainerStats> = {};

  for (const instance of instances) {
    const info = await DockerHandler.GetContainerInfo(instance.id);

    if (!info) {
      continue;
    }

    const containerStats = await DockerHandler.GetContainerStats(info.Id);

    if (!containerStats) {
      continue;
    }

    stats[instance.id] = containerStats;
  }

  const embeds = instances.map((instance) => {
    const containerStats = stats[instance.id];
    const instancePath = Path.join("/data/instances/", instance.name);
    const isOnline = containerStats !== undefined;
    const cpuLimit =
      instance.cpu_limit === null
        ? "∞"
        : `${String(Math.floor(instance.cpu_limit * 100))}%`;
    const ramLimit = instance.ram_limit
      ? `${String(instance.ram_limit)}MiB`
      : "∞";
    const cpuUsage = isOnline ? `${containerStats.cpu.toFixed(2)}%` : "N/A";
    const ramUsage = isOnline
      ? Formatter.FormatSize(containerStats.memory)
      : "N/A";
    const tps = isOnline ? "20" : "N/A";
    const players = isOnline ? "10" : "N/A";
    const uptime = isOnline
      ? Formatter.TimeSince(containerStats.started_at)
      : "N/A";
    const backups = "3";
    const averageBackupSize = "100 KiB";
    const rawFolderSize = GetSize(Path.join(instancePath, "volume"));
    const folderSize = !rawFolderSize
      ? "N/A"
      : Formatter.FormatSize(rawFolderSize);
    const createdTimestamp = new Date(instance.created_at).getTime();
    const createdAt = `<t:${String(Math.floor(createdTimestamp / 1000))}:D>`;

    return {
      color: isOnline ? Colors.DarkGreen : Colors.DarkRed,
      title: `${isOnline ? ":green_circle:" : ":red_circle:"} ${instance.name}`,
      description: `**Instance ID:** \`#${String(instance.id)}\``,
      fields: [
        {
          name: "📊 Performance",
          value: [
            `**TPS:** \`${tps}\``,
            `**CPU:** \`${cpuUsage}\` / \`${cpuLimit}\``,
            `**Memory:** \`${ramUsage}\` / \`${ramLimit}\``,
            `**Uptime:** \`${uptime}\``,
          ].join("\n"),
          inline: false,
        },
        {
          name: "🌐 Server Information",
          value: [
            `**Status:** \`${isOnline ? "Online" : "Offline"}\``,
            `**Port:** \`${String(instance.port)}\``,
            `**Players:** \`${players}\``,
          ].join("\n"),
          inline: true,
        },
        {
          name: "💾 Storage & Backups",
          value: [
            `**Backups:** \`${backups}\``,
            `**Average Size:** \`${averageBackupSize}\``,
            `**Folder Size:** \`${folderSize}\``,
          ].join("\n"),
          inline: true,
        },
        {
          name: "📅 Created",
          value: createdAt,
          inline: false,
        },
      ],
      footer: {
        text: `Instance #${String(instance.id)} • Server Handler`,
      },
    };
  });

  for (let index = 0; index < embeds.length; index += 5) {
    const batch = embeds.slice(index, index + 5);

    if (index === 0) {
      await interaction.editReply({ embeds: batch });
    } else {
      await interaction.followUp({ embeds: batch });
    }
  }
}
async function Execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const name = interaction.options.getString("name", true);
  const command = interaction.options.getString("command", true);
  const instance = InstanceManager.GetByName(name);

  if (!instance) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await interaction.editReply({
      embeds: [DiscordResponses.InstanceNotFoundByName()],
    });
    return;
  }

  const info = await DockerHandler.GetContainerInfo(instance.id);

  if (!info) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await interaction.editReply({
      embeds: [DiscordResponses.InstanceMustBeOnline()],
    });
    return;
  }

  await interaction.deferReply();

  try {
    await DockerHandler.ExecuteCommand(instance.id, [command]);
    await interaction.editReply({
      embeds: [
        DiscordResponses.Build(
          Colors.DarkGreen,
          "Command Executed",
          "Successfully executed your command on the selected instance.",
        ),
      ],
    });
  } catch (error) {
    Logger.Error(
      "discord",
      `Failed to execute command on instance ${String(instance.id)}`,
      error,
    );

    await interaction.editReply({
      embeds: [
        DiscordResponses.Build(
          Colors.DarkRed,
          "Failed to Execute",
          "Failed to execute your command on the selected instance. Please check the console for any errors.",
        ),
      ],
    });
  }
}
async function Restart(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const name = interaction.options.getString("name", true);
  const instance = InstanceManager.GetByName(name);

  if (!instance) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await interaction.editReply({
      embeds: [DiscordResponses.InstanceNotFoundByName()],
    });
    return;
  }

  const info = await DockerHandler.GetContainerInfo(instance.id);

  await interaction.deferReply();

  if (info) {
    try {
      await interaction.editReply({
        embeds: [DiscordResponses.StoppingInstance()],
      });
      await DockerHandler.StopInstance(instance.id);
    } catch (error) {
      Logger.Error(
        "discord",
        `Failed to stop instance ${instance.name} (${String(instance.id)})`,
        error,
      );

      await interaction.editReply({
        embeds: [DiscordResponses.FailedToStopInstance()],
      });
      return;
    }
  }

  try {
    await interaction.editReply({
      embeds: [DiscordResponses.StartingInstance()],
    });
    await DockerHandler.StartInstance(instance.id);
    await interaction.editReply({
      embeds: [
        DiscordResponses.Build(
          Colors.DarkGreen,
          "Restarted Instance",
          "Successfully restart the selected instance.",
        ),
      ],
    });
  } catch (error) {
    Logger.Error(
      "discord",
      `Failed to start instance ${instance.name} (${String(instance.id)})`,
      error,
    );

    await interaction.editReply({
      embeds: [DiscordResponses.FailedToStartInstance()],
    });
  }
}
async function Stop(interaction: ChatInputCommandInteraction): Promise<void> {
  const name = interaction.options.getString("name", true);
  const instance = InstanceManager.GetByName(name);

  if (!instance) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await interaction.editReply({
      embeds: [DiscordResponses.InstanceNotFoundByName()],
    });
    return;
  }

  const info = await DockerHandler.GetContainerInfo(instance.id);

  if (!info) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await interaction.editReply({
      embeds: [DiscordResponses.InstanceAlreadyOffline()],
    });
    return;
  }

  await interaction.deferReply();
  await interaction.editReply({
    embeds: [DiscordResponses.StoppingInstance()],
  });

  try {
    await DockerHandler.StopInstance(instance.id);
    await interaction.editReply({
      embeds: [
        DiscordResponses.Build(
          Colors.DarkGreen,
          "Instance Stopped",
          "The instance you have selected has been successfully stopped.",
        ),
      ],
    });
  } catch (error) {
    Logger.Error(
      "discord",
      `Failed to stop instance ${instance.name} (${String(instance.id)})`,
      error,
    );

    await interaction.editReply({
      embeds: [DiscordResponses.FailedToStopInstance()],
    });
  }
}
async function Start(interaction: ChatInputCommandInteraction): Promise<void> {
  const name = interaction.options.getString("name", true);
  const instance = InstanceManager.GetByName(name);

  if (!instance) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await interaction.editReply({
      embeds: [DiscordResponses.InstanceNotFoundByName()],
    });
    return;
  }

  const info = await DockerHandler.GetContainerInfo(instance.id);

  if (info) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await interaction.editReply({
      embeds: [DiscordResponses.InstanceAlreadyOnline()],
    });
    return;
  }

  await interaction.deferReply();
  await interaction.editReply({
    embeds: [DiscordResponses.StartingInstance()],
  });

  try {
    await DockerHandler.StartInstance(instance.id);
    await interaction.editReply({
      embeds: [DiscordResponses.StartedInstance()],
    });
  } catch (error) {
    Logger.Error(
      "discord",
      `Failed to start instance ${instance.name} (${String(instance.id)})`,
      error,
    );

    await interaction.editReply({
      embeds: [DiscordResponses.FailedToStartInstance()],
    });
  }
}
async function Create(interaction: ChatInputCommandInteraction): Promise<void> {
  const name = interaction.options.getString("name", true);
  const port = interaction.options.getNumber("port", true);
  const template = interaction.options.getString("template");

  if (!InstanceManager.IsSafeName(name)) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await interaction.editReply({
      embeds: [DiscordResponses.InvalidInstanceName()],
    });
    return;
  }
  if (InstanceManager.IsTakenName(name)) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await interaction.editReply({
      embeds: [DiscordResponses.TakenInstanceName()],
    });
    return;
  }
  if (!InstanceManager.IsSafePort(port)) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await interaction.editReply({
      embeds: [DiscordResponses.InvalidPort()],
    });
    return;
  }
  if (InstanceManager.IsTakenPort(port)) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await interaction.editReply({
      embeds: [DiscordResponses.TakenPort()],
    });
    return;
  }
  if (!InstanceManager.TemplateExists(template ?? "default")) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await interaction.editReply({
      embeds: [DiscordResponses.TemplateMissing()],
    });
    return;
  }
  if (!InstanceManager.IsSafeTemplate(template ?? "default")) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await interaction.editReply({
      embeds: [DiscordResponses.UnsafeTemplate()],
    });
    return;
  }

  try {
    InstanceManager.CreateInstance(name, port, template ?? undefined);
  } catch (error) {
    Logger.Error("instance", "Failed to create instance", error);
  }

  await interaction.deferReply();
  await interaction.editReply({
    embeds: [
      DiscordResponses.Build(
        Colors.DarkGreen,
        "Created Instance",
        "Successfully created your instance!",
      ),
    ],
  });
}
