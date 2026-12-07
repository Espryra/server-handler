export interface Instance {
  id: number;
  name: string;
  port: number;
  backup_speed: number | null;
  backup_retention: number;
  restart_times: string[];
  cpu_limit: number | null;
  ram_limit: number | null;
  auto_reboot: boolean;
  created_at: Date;
}
export interface RestartEntry {
  commands: string[];
  delay?: number;
}
