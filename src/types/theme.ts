export const themes = ['moonlight', 'teal', 'peach', 'blossom', 'graphite'] as const;
export type Theme = (typeof themes)[number];
export const defaultTheme: Theme = 'moonlight';

export function isTheme(value: unknown): value is Theme {
  return themes.some((theme) => theme === value);
}
