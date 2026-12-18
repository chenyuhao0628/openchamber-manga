export type Locale = 'zh-CN' | 'en';

export function resolveLocale(raw: string | null | undefined): Locale {
  if (typeof raw === 'string' && raw.trim().toLowerCase().startsWith('zh')) {
    return 'zh-CN';
  }
  return 'en';
}

export type TranslationVars = Record<string, string | number>;

export function interpolate(template: string, vars?: TranslationVars): string {
  if (!vars) return template;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key: string) => {
    const value = vars[key];
    return value === undefined ? match : String(value);
  });
}

export function createI18n<const T extends Record<string, string>>(enMessages: T) {
  let current: Locale = 'zh-CN';

  const setLocale = (raw: string | null | undefined): boolean => {
    const next = resolveLocale(raw);
    if (next === current) return false;
    current = next;
    return true;
  };

  const getLocale = (): Locale => current;

  const t = (zhKey: keyof T & string, vars?: TranslationVars): string => {
    const template = current === 'en' ? (enMessages[zhKey] ?? zhKey) : zhKey;
    return interpolate(template, vars);
  };

  return { setLocale, getLocale, t };
}
