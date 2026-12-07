import * as fs from "fs";
import { Database } from "bun:sqlite";
import DatabaseConstants from "./DatabaseConstants";
import Logger from "../../utils/Logger";

export default class DatabaseHandler {
  private static instance?: Database;

  public async Init(): Promise<void> {
    Logger.Info("database", "Setting up database...");

    if (!fs.existsSync("/data/instances/")) {
      Logger.Info("database", "Creating instances folder...");
      fs.mkdirSync("/data/instances/");
    }

    DatabaseHandler.instance = new Database("/data/database.db");
    DatabaseHandler.instance.run("PRAGMA foreign_keys = ON");
    DatabaseHandler.instance.run(`CREATE TABLE IF NOT EXISTS migrations (
      version VARCHAR(36) PRIMARY KEY
    )`);

    Logger.Info("database", "Running database migrations...");

    const migrations = DatabaseHandler.instance
      .query("SELECT version FROM migrations")
      .all() as { version: string }[];

    for (const entry of DatabaseConstants.Migrations) {
      if (migrations.some((migration) => migration.version === entry.version)) {
        continue;
      }

      Logger.Info("database", `Running migration ${entry.version}...`);

      await entry.patch(DatabaseHandler.instance);
      DatabaseHandler.instance.run(
        "INSERT INTO migrations (version) VALUES (?)",
        [entry.version],
      );
    }

    Logger.Success("database", "Database up and running.");
  }

  public static GetInstance(): Database {
    if (this.instance) {
      return this.instance;
    }

    throw new Error("Database is not running.");
  }
}
