import type { DatabaseMigration } from "./DatabaseTypes";

const DatabaseConstants = {
  Migrations: [
    {
      version: "1.0.0",
      patch(instance) {
        instance.run(`CREATE TABLE IF NOT EXISTS instances (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name VARCHAR(36) NOT NULL,
        port INTEGER NOT NULL,
        backup_speed INTEGER,
        backup_retention INTEGER DEFAULT 3 NOT NULL,
        restart_times TEXT DEFAULT '[]' NOT NULL CHECK (json_valid(restart_times) AND json_type(restart_times) = 'array'),
        cpu_limit REAL,
        ram_limit INTEGER,
        auto_reboot BOOLEAN DEFAULT false NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
        )`);
      },
    },
  ] as DatabaseMigration[],
};

export default DatabaseConstants;
