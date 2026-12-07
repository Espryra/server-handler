import Logger from "./Logger";
import * as fs from "fs";
import Path from "node:path";

export default function GetSize(item: string): number | null {
  try {
    if (!fs.existsSync(item)) {
      return null;
    }

    const pathStats = fs.statSync(item);

    if (!pathStats.isDirectory()) {
      return pathStats.size;
    }

    return getDirectorySize(item);
  } catch (error) {
    Logger.Error("getsize", `Failed to get size for ${item}`, error);

    return null;
  }
}

function getDirectorySize(folder: string): number {
  let total = 0;

  for (const item of fs.readdirSync(folder)) {
    const path = Path.join(folder, item);
    const stats = fs.statSync(path);

    if (stats.isDirectory()) {
      total += getDirectorySize(path);
    } else {
      total += stats.size;
    }
  }

  return total;
}
