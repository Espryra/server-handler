import * as fs from "fs";
import DatabaseHandler from "../../core/database/DatabaseHandler";
import Logger from "../../utils/Logger";
import type { Instance, RestartEntry } from "./InstancesTypes";

export default abstract class InstanceManager {
  public static GetAll(): Instance[] {
    const instances = DatabaseHandler.GetInstance()
      .query("SELECT * FROM instances")
      .all() as Instance[];

    return instances;
  }
  public static GetTakenPorts(): number[] {
    const ports = DatabaseHandler.GetInstance()
      .query("SELECT port FROM instances")
      .all() as Pick<Instance, "port">[];

    return ports.map((entry) => entry.port);
  }
  public static GetTakenNames(): string[] {
    const names = DatabaseHandler.GetInstance()
      .query("SELECT name FROM instances")
      .all() as Pick<Instance, "name">[];

    return names.map((entry) => entry.name);
  }
  public static GetById(id: number): Instance | null {
    const instances = DatabaseHandler.GetInstance()
      .query("SELECT * FROM instances WHERE id = ?")
      .all(id) as Instance[];

    return instances[0] ?? null;
  }
  public static GetByName(name: string): Instance | null {
    const instances = DatabaseHandler.GetInstance()
      .query("SELECT * FROM instances WHERE name = ? LIMIT 1")
      .all(name) as Instance[];

    return instances[0] ?? null;
  }

  public static CreateInstance(
    name: string,
    port: number,
    template?: string,
  ): void {
    if (!InstanceManager.IsSafeName(name)) {
      throw new Error("Unsafe instance name.");
    }
    if (InstanceManager.IsTakenName(name)) {
      throw new Error("Taken instance name.");
    }
    if (!InstanceManager.IsSafePort(port)) {
      throw new Error("Port is not safe.");
    }
    if (InstanceManager.IsTakenPort(port)) {
      throw new Error("Port is already taken.");
    }
    if (!InstanceManager.IsSafeTemplate(template ?? "default")) {
      throw new Error("Unsafe template.");
    }

    const database = DatabaseHandler.GetInstance();
    const transaction = database.transaction(() => {
      const instanceDir = `/data/instances/${name}`;
      const templateDir = `lib/templates/${template ?? "default"}`;
      const templateItems = fs.readdirSync(templateDir);

      fs.mkdirSync(instanceDir);

      for (const item of templateItems) {
        fs.cpSync(`${templateDir}/${item}`, `${instanceDir}/${item}`, {
          recursive: true,
        });
      }

      database.run("INSERT INTO instances (name, port) VALUES (?, ?)", [
        name,
        port,
      ]);
    });

    try {
      transaction();

      Logger.Success(
        "instances",
        `Created instance ${name} on port ${String(port)}.`,
      );
    } catch (error) {
      if (fs.existsSync(`/data/instances/${name}`)) {
        fs.rmSync(`/data/instances/${name}`, { recursive: true, force: true });
      }

      throw new Error("Failed to create instance.", { cause: error });
    }
  }

  public static IsSafePort(port: number): boolean {
    return port < 65535 && port > 1024;
  }
  public static IsTakenPort(port: number): boolean {
    return InstanceManager.GetTakenPorts().some((entry) => entry === port);
  }

  public static IsSafeName(name: string): boolean {
    return /^[a-z0-9]{1,20}$/i.test(name);
  }
  public static IsTakenName(name: string): boolean {
    const takenNames = InstanceManager.GetTakenNames();

    if (
      takenNames.some((entry) => entry.toLowerCase() === name.toLowerCase())
    ) {
      return true;
    }

    const instanceFolders = fs.readdirSync("/data/instances/");

    return instanceFolders.some((entry) => entry === name);
  }

  public static IsSafeTemplate(template: string): boolean {
    if (!InstanceManager.TemplateExists(template)) {
      Logger.Warn("instances", `Template ${template} does not exist.`);
      return false;
    }
    if (
      !fs.existsSync(`lib/templates/${template}/volume/`) ||
      !fs.existsSync(`lib/templates/${template}/restart_countdown.json`)
    ) {
      Logger.Warn(
        "instances",
        `Template ${template} is missing volume folder or restart config file.`,
      );
      return false;
    }

    try {
      const file = fs.readFileSync(
        `lib/templates/${template}/restart_countdown.json`,
        "utf-8",
      );
      const restart = JSON.parse(file) as RestartEntry[];

      if (!Array.isArray(restart) || !restart[0]) {
        Logger.Warn(
          "instances",
          `Template ${template} does not have a setup restart countdown file.`,
        );
        return false;
      }
    } catch (error) {
      Logger.Error("instances", `Template ${template} safety error`, error);
      return false;
    }

    return true;
  }
  public static TemplateExists(template: string): boolean {
    const templates = fs.readdirSync("lib/templates/");

    if (!templates.some((entry) => entry === template)) {
      return false;
    }

    return true;
  }
}
