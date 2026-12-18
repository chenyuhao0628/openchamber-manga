export class MangaError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, status: number, message: string) {
    super(message);
    this.name = 'MangaError';
    this.code = code;
    this.status = status;
  }
}

export function isMangaError(value: unknown): value is MangaError {
  return value instanceof MangaError;
}
