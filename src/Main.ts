import DatabaseHandler from "./core/database/DatabaseHandler";
import ExitHandler from "./core/exit/ExitHandler";
import DiscordHandler from "./discord/DiscordHandler";
import DockerHandler from "./docker/DockerHandler";
import Logger from "./utils/Logger";

Logger.Info("service", "Starting up service...");

new ExitHandler().Init();
await new DatabaseHandler().Init();
await new DockerHandler().Init();
await new DiscordHandler().Init();

Logger.Success("service", "Service up and running.");
