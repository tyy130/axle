export interface CardConfig {
  id: string;
  name: string;
  url: string;
  healthEndpoint: string;
  metric?: string;
  aiCallable: boolean;
  icon: string;
  color: string;
  authEnvVar?: string;
}
