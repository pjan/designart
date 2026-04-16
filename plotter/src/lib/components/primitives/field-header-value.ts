export interface HeaderValueConfig {
  value: string | number | null | undefined;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  format?: ((value: string | number | null | undefined) => string) | null;
}
