import type { AutocompleteInteraction } from "discord.js";
import DatabaseHandler from "../../core/database/DatabaseHandler";
import type { Instance } from "../../managers/instances/InstancesTypes";

export default function InstancesAutocomplete(
  interaction: AutocompleteInteraction,
): void {
  const focused = interaction.options.getFocused();
  const names = DatabaseHandler.GetInstance()
    .query(
      "SELECT name FROM instances WHERE name LIKE '%' || ? || '%' ORDER BY name COLLATE NOCASE LIMIT 25",
    )
    .all(focused) as Pick<Instance, "name">[];

  void interaction.respond(
    names.map((entry) => ({ name: entry.name, value: entry.name })),
  );
}
