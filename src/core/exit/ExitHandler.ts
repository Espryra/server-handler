import Logger from "../../utils/Logger";

export default class ExitHandler {
  public Init(): void {
    process.on("SIGTERM", () => {
      this.HandleExit();
    });
  }

  private HandleExit(): void {
    Logger.Info("exit", "Shutting down service...");
    Logger.Success("exit", "Service shutdown correctly.");

    process.exit(0);
  }
}
