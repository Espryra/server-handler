import { type Database } from "bun:sqlite";

export interface DatabaseMigration {
  version: string;
  patch: (instance: Database) => void | Promise<void>;
}
