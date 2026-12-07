import Docker from "dockerode";
import Logger from "../utils/Logger";
import type { ContainerStats, PullProgressEvent } from "./DockerTypes";
import InstanceManager from "../managers/instances/InstancesManager";
import { hostname } from "node:os";
import path from "node:path";
import { sleep } from "bun";

export default class DockerHandler {
  private static client: Docker | null = null;
  private static dataDirectory: string | null = null;

  public async Init(): Promise<void> {
    Logger.Info("docker", "Starting up docker...");

    DockerHandler.client = new Docker({
      socketPath: "/var/run/docker.sock",
    });

    await this.GetHostDataDirectory();
    await this.PullImage(DockerHandler.client);

    Logger.Success("docker", "Docker is online.");
  }

  public static GetClient(): Docker {
    const client = this.client;

    if (!client) {
      throw new Error("Docker client is not online.");
    }

    return client;
  }
  public static async GetContainerInfo(
    id: number,
  ): Promise<Docker.ContainerInfo | null> {
    const client = DockerHandler.GetClient();
    const containers = await client.listContainers({
      filters: {
        name: [`^/server_${String(id)}$`],
      },
      limit: 1,
    });
    const container = containers[0];

    return container ?? null;
  }

  public static async GetContainerStats(
    container_id: string,
  ): Promise<ContainerStats | null> {
    const container = DockerHandler.GetContainer(container_id);

    try {
      const inspect = await container.inspect();
      const stats = await container.stats({ stream: false });
      const cpuDelta =
        stats.cpu_stats.cpu_usage.total_usage -
        stats.precpu_stats.cpu_usage.total_usage;
      const systemDelta =
        stats.cpu_stats.system_cpu_usage - stats.precpu_stats.system_cpu_usage;
      const cpuCount = stats.cpu_stats.online_cpus;
      const cpu =
        systemDelta > 0 && cpuDelta > 0
          ? (cpuDelta / systemDelta) * cpuCount * 100
          : 0;
      const networks = Object.values(stats.networks);
      const download = networks.reduce(
        (total, network) => total + network.rx_bytes,
        0,
      );
      const upload = networks.reduce(
        (total, network) => total + network.tx_bytes,
        0,
      );

      return {
        cpu,
        memory: stats.memory_stats.usage,
        started_at: new Date(inspect.State.StartedAt).getTime(),
        network: {
          download,
          upload,
        },
      };
    } catch (error) {
      Logger.Error(
        "Failed to get container stats for container",
        container_id,
        error,
      );

      return null;
    }
  }
  public static GetContainer(container_id: string): Docker.Container {
    const client = DockerHandler.GetClient();
    const container = client.getContainer(container_id);

    return container;
  }
  private async GetHostDataDirectory(): Promise<void> {
    Logger.Info("docker", "Getting host data directory...");

    const client = DockerHandler.GetClient();
    const handler = client.getContainer(hostname());
    const info = await handler.inspect();
    const mount = info.Mounts.find(
      (entry) => entry.Type === "bind" && entry.Destination === "/data",
    );

    if (!mount?.Source) {
      throw new Error("Could not resolve Docker host data directory.");
    }

    DockerHandler.dataDirectory = mount.Source;

    Logger.Info("docker", "Set host data directory", mount.Source);
  }

  public static async ExecuteCommand(
    id: number,
    commands: string[],
  ): Promise<void> {
    const info = await DockerHandler.GetContainerInfo(id);

    if (!info) {
      throw new Error("Instance is not online.");
    }

    const container = DockerHandler.GetContainer(info.Id);

    try {
      const stream = await container.attach({
        stream: true,
        stdin: true,
        stdout: false,
        stderr: false,
        hijack: true,
      });

      await new Promise<void>((resolve, reject) => {
        stream.once("error", reject);
        stream.end(`${commands.join("\n")}\n`, resolve);
      });
    } catch (error) {
      Logger.Error(
        "docker",
        `Failed to execute command in instance ${String(id)}`,
        error,
      );

      throw error;
    }
  }
  public static async StopInstance(id: number): Promise<void> {
    const instance = InstanceManager.GetById(id);

    if (!instance) {
      throw new Error("Instance could not be found.");
    }

    Logger.Info(
      "docker",
      `Attempting to stop instance ${String(instance.id)}...`,
    );

    const info = await DockerHandler.GetContainerInfo(instance.id);

    if (!info) {
      throw new Error("Instance is already offline.");
    }

    try {
      await DockerHandler.ExecuteCommand(instance.id, ["stop"]);

      let attempts = 0;

      while (attempts < 30) {
        attempts++;

        const start = Date.now();
        const info = await DockerHandler.GetContainerInfo(id);

        if (!info) {
          Logger.Success(
            "docker",
            `Successfully stopped instance ${String(id)}.`,
          );
          return;
        }

        const remaining = 1000 - (Date.now() - start);

        if (remaining > 0) {
          await sleep(remaining);
        }
      }

      throw new Error("Failed to stop instance within safe time.");
    } catch (error) {
      Logger.Error(
        "docker",
        `Failed to stop instance ${String(instance.id)}`,
        error,
      );

      throw error;
    }
  }
  public static async StartInstance(id: number): Promise<void> {
    const instance = InstanceManager.GetById(id);

    if (!DockerHandler.client) {
      throw new Error("Docker client is not defined.");
    }
    if (!instance) {
      throw new Error("Instance could not be found.");
    }

    Logger.Info(
      "docker",
      `Attempting to start instance ${String(instance.id)}...`,
    );

    const info = await DockerHandler.GetContainerInfo(instance.id);

    if (info) {
      throw new Error("Instance is already online.");
    }
    if (!DockerHandler.dataDirectory) {
      throw new Error("Host data directory is not defined.");
    }

    const instanceDir = path.join(
      DockerHandler.dataDirectory,
      "instances",
      instance.name,
      "volume",
    );

    try {
      const container = await DockerHandler.client.createContainer({
        Image: "endstone/endstone:latest",
        name: `server_${instance.id.toString()}`,
        Tty: true,
        OpenStdin: true,
        ExposedPorts: {
          "19132/udp": {},
          "19132/tcp": {},
        },
        HostConfig: {
          NanoCpus: instance.cpu_limit
            ? Math.round(instance.cpu_limit * 1_000_000_000)
            : undefined,
          Memory: instance.ram_limit
            ? instance.ram_limit * 1024 * 1024
            : undefined,
          MemorySwap: instance.ram_limit
            ? instance.ram_limit * 1024 * 1024
            : undefined,
          AutoRemove: true,
          Mounts: [
            {
              Type: "bind",
              Source: instanceDir,
              Target: "/data",
              ReadOnly: false,
            },
          ],
          PortBindings: {
            "19132/udp": [
              {
                HostPort: String(instance.port),
              },
            ],
            "19132/tcp": [
              {
                HostPort: String(instance.port),
              },
            ],
          },
        },
      });

      await new Promise<void>((resolve, reject) => {
        container.start((error) => {
          if (error) {
            reject(error as Error);
            return;
          }

          Logger.Success(
            "docker",
            `Successfully started instance ${String(instance.id)}.`,
          );
          resolve();
        });
      });
    } catch (error) {
      throw new Error("Failed to start instance", { cause: error });
    }
  }

  private async PullImage(client: Docker): Promise<void> {
    Logger.Info("docker", "Attempting to pull latest Endstone image...");

    try {
      const stream = await client.pull("endstone/endstone");

      await new Promise<void>((resolve) => {
        client.modem.followProgress(
          stream,
          (error, output: PullProgressEvent[]) => {
            if (error) {
              Logger.Fatal("docker", "Failed to pull Endstone image", error);
            }

            const failure = output.find(
              (event) => event.error ?? event.errorDetail?.message,
            );

            if (failure) {
              Logger.Fatal("docker", "Failed to pull Endstone image", failure);
            }

            Logger.Success(
              "docker",
              "Successfully pulled latest Endstone image.",
            );
            resolve();
          },
          (event: PullProgressEvent) => {
            const message =
              event.stream ??
              [event.id, event.status, event.progress]
                .filter(Boolean)
                .join(" ");

            if (message) {
              process.stdout.write(`${message}\n`);
            }
          },
        );
      });
    } catch (error) {
      Logger.Fatal("docker", "Failed to pull Endstone image:", error);
    }
  }
}
