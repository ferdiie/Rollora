export type AppearanceSetting = 'system' | 'light' | 'dark';

export interface Settings {
  appearance: AppearanceSetting;
  haptics: boolean;
}
