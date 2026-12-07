import {
  type AutocompleteInteraction,
  type ChatInputCommandInteraction,
  type EmbedData,
  type SlashCommandBuilder,
  type SlashCommandSubcommandsOnlyBuilder,
} from "discord.js";

export type AutoCompleteCallback = (
  interaction: AutocompleteInteraction,
) => void;
export interface Command {
  data: SlashCommandBuilder | SlashCommandSubcommandsOnlyBuilder;
  callback: (interaction: ChatInputCommandInteraction) => Promise<void>;
  autocomplete?: Record<string, AutoCompleteCallback>;
}

export type ResponseOptions = Partial<
  Pick<
    EmbedData,
    | "description"
    | "title"
    | "timestamp"
    | "footer"
    | "image"
    | "thumbnail"
    | "fields"
  >
>;
