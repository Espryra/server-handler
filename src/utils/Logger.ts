import chalk from "chalk";
import { inspect } from "node:util";

type LogLevel = "DEBUG" | "INFO" | "SUCCESS" | "WARN" | "ERROR" | "FATAL";

export default abstract class Logger {
  public static Debug(system: string, ...data: unknown[]): void {
    if (process.env.DEBUG !== "true") {
      return;
    }

    Logger.Log("DEBUG", system, data);
  }

  public static Info(system: string, ...data: unknown[]): void {
    Logger.Log("INFO", system, data);
  }

  public static Success(system: string, ...data: unknown[]): void {
    Logger.Log("SUCCESS", system, data);
  }

  public static Warn(system: string, ...data: unknown[]): void {
    Logger.Log("WARN", system, data);
  }

  public static Error(system: string, ...data: unknown[]): void {
    Logger.Log("ERROR", system, data);
  }

  public static Fatal(system: string, ...data: unknown[]): never {
    Logger.Log("FATAL", system, data);
    process.exit(1);
  }

  private static Log(level: LogLevel, system: string, data: unknown[]): void {
    const now = new Date();

    const year = String(now.getFullYear());
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const time = now.toLocaleTimeString("en-US", { hour12: false });

    const dateText = chalk.gray(`[${year}-${month}-${day} ${time}]`);

    const levelText = Logger.FormatLevel(level);

    const systemText = [
      chalk.gray("["),
      chalk.blueBright(system.toUpperCase()),
      chalk.gray("]"),
    ].join("");

    const formattedData = data.map((value): string => Logger.Format(value));

    console.log(`${dateText} ${levelText} ${systemText}`, ...formattedData);
  }

  private static FormatLevel(level: LogLevel): string {
    let label: string;

    switch (level) {
      case "DEBUG":
        label = chalk.magenta(level);
        break;

      case "INFO":
        label = chalk.cyan(level);
        break;

      case "SUCCESS":
        label = chalk.greenBright(level);
        break;

      case "WARN":
        label = chalk.yellowBright(level);
        break;

      case "ERROR":
        label = chalk.redBright(level);
        break;

      case "FATAL":
        label = chalk.bgRed.white.bold(level);
        break;
    }

    const formatted = chalk.gray("[") + label + chalk.gray("]");
    return formatted + " ".repeat(9 - level.length);
  }

  private static Format(value: unknown): string {
    if (value === null) {
      return chalk.gray("null");
    }

    switch (typeof value) {
      case "string":
        return chalk.white(value);

      case "number":
        return chalk.cyan(String(value));

      case "bigint":
        return chalk.blueBright(`${String(value)}n`);

      case "boolean":
        return chalk.yellow(String(value));

      case "undefined":
        return chalk.gray("undefined");

      case "symbol":
        return chalk.magenta(String(value));

      case "function":
        return chalk.magenta(`[Function: ${value.name || "anonymous"}]`);

      case "object":
        return inspect(value, {
          colors: true,
          depth: 5,
          compact: true,
          breakLength: 120,
        });

      default:
        return inspect(value);
    }
  }
}
