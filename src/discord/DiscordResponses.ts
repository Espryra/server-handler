import { Colors, EmbedBuilder } from "discord.js";
import type { ResponseOptions } from "./DiscordTypes";

export default abstract class DiscordResponses {
  public static Build(
    color: number,
    title: string,
    description: string,
    options: ResponseOptions = {},
  ): EmbedBuilder {
    return new EmbedBuilder({
      color,
      title,
      description,
      ...options,
    });
  }

  public static GenericError(options: ResponseOptions = {}): EmbedBuilder {
    return this.Build(
      Colors.DarkRed,
      "Error",
      "An unexpected error has occurred. Please check console for any errors.",
      options,
    );
  }
  public static GenericWarning(options: ResponseOptions = {}): EmbedBuilder {
    return this.Build(
      Colors.Orange,
      "Warning",
      "Please review the following information.",
      options,
    );
  }
  public static GenericSuccess(options: ResponseOptions = {}): EmbedBuilder {
    return this.Build(
      Colors.DarkGreen,
      "Success",
      "Your action was successful.",
      options,
    );
  }

  // Instances
  public static InvalidInstanceName(): EmbedBuilder {
    return this.Build(
      Colors.DarkRed,
      "Invalid Instance Name",
      "You entered a invalid instance name. This could be triggered by bad characters such as spaces or non a-Z/0-9 characters, or the name of the instance is an existing folder in the data directory.",
    );
  }
  public static TakenInstanceName(): EmbedBuilder {
    return this.Build(
      Colors.DarkRed,
      "Taken Instance Name",
      "The instance name you have entered is already claimed by another instance. Please enter a unique name and try again.",
    );
  }
  public static InstanceNotFoundByName(): EmbedBuilder {
    return this.Build(
      Colors.DarkRed,
      "Instance Not Found",
      "Could not find the instance you searched for by your query. Please make you typed the name of the instance correctly.",
    );
  }
  public static InstanceAlreadyOnline(): EmbedBuilder {
    return this.Build(
      Colors.DarkRed,
      "Instance Already Online",
      "The instance you are trying to start is already online.",
    );
  }
  public static InstanceAlreadyOffline(): EmbedBuilder {
    return this.Build(
      Colors.DarkRed,
      "Instance Already Offline",
      "The instance you are trying to stop is already offline.",
    );
  }
  public static StoppingInstance(): EmbedBuilder {
    return this.Build(
      Colors.Orange,
      "Stopping Instance",
      "Sit back while I attempt to stop your instance...",
    );
  }
  public static StartingInstance(): EmbedBuilder {
    return this.Build(
      Colors.Orange,
      "Starting Instance",
      "Sit back while I attempt to start your instance...",
    );
  }
  public static StartedInstance(): EmbedBuilder {
    return this.Build(
      Colors.DarkGreen,
      "Instance Started",
      "The instance you have selected has been successfully started.",
    );
  }
  public static FailedToStopInstance(): EmbedBuilder {
    return this.Build(
      Colors.DarkRed,
      "Failed to stop",
      "Failed to stop the selected instance. Please check the console for errors.",
    );
  }
  public static FailedToStartInstance(): EmbedBuilder {
    return this.Build(
      Colors.DarkRed,
      "Failed to Start",
      "Failed to start the selected instance. Please check the console for errors.",
    );
  }
  public static InstanceMustBeOnline(): EmbedBuilder {
    return this.Build(
      Colors.DarkRed,
      "Instance Offline",
      "In order to do this action, the instance must be online. Please turn on the server and try again.",
    );
  }

  // Ports
  public static InvalidPort(): EmbedBuilder {
    return this.Build(
      Colors.DarkRed,
      "Invalid Instance Port",
      "The port you entered is not a valid port (1024-65535).",
    );
  }
  public static TakenPort(): EmbedBuilder {
    return this.Build(
      Colors.DarkRed,
      "Taken Port",
      "The port you entered is already taken by another instance. Please enter a non-taken port.",
    );
  }

  // Templates
  public static TemplateMissing(): EmbedBuilder {
    return this.Build(
      Colors.DarkRed,
      "Missing Template",
      "The template name you entered does not exist. Please check your spelling or see if that template exists.",
    );
  }
  public static UnsafeTemplate(): EmbedBuilder {
    return this.Build(
      Colors.DarkRed,
      "Unsafe Template",
      "The template you are trying to use is not safe. This could be because of missing files, invalid auto restart config, or other errors. If you are not sure, check the console.",
    );
  }
}
