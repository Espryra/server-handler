export default abstract class Formatter {
  public static TimeSince(started_at: number): string {
    const current = Date.now();
    let seconds = Math.floor((current - started_at) / 1000);
    let minutes = Math.floor(seconds / 60);
    let hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    seconds = seconds % 60;
    minutes = minutes % 60;
    hours = hours % 24;

    if (days > 0) {
      return `${String(days)}d, ${String(hours)}h`;
    }
    if (hours > 0) {
      return `${String(hours)}h, ${String(minutes)}m`;
    }
    if (minutes > 0) {
      return `${String(minutes)}m, ${String(seconds)}s`;
    }

    return `${String(seconds)}s`;
  }
  public static FormatSize(bytes: number): string {
    if (bytes >= 1024 ** 3) {
      return `${(bytes / 1024 ** 3).toFixed(2)} GiB`;
    }
    if (bytes >= 1024 ** 2) {
      return `${(bytes / 1024 ** 2).toFixed(2)} MiB`;
    }
    if (bytes >= 1024 * 1024) {
      return `${(bytes / (1024 * 1024)).toFixed(2)} KiB`;
    }

    return `${String(bytes)} B`;
  }
}
