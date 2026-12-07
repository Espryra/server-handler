export interface PullProgressEvent {
  id?: string;
  status?: string;
  progress?: string;
  stream?: string;
  error?: string;
  errorDetail?: {
    message?: string;
  };
}

export interface ContainerStats {
  network: {
    download: number;
    upload: number;
  };
  cpu: number;
  memory: number;
  started_at: number;
}
