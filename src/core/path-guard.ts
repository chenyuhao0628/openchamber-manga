import { access, realpath, stat } from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MangaError } from './errors.ts';

export function expandHomePath(rawPath: string, homeDir: string = os.homedir()): string {
  const trimmed = rawPath.trim();
  if (!trimmed) {
    throw new MangaError('INVALID_PATH', 400, '路径不能为空');
  }
  if (trimmed.includes('\0')) {
    throw new MangaError('INVALID_PATH', 400, '路径包含非法空字节');
  }
  if (trimmed === '~') {
    return path.resolve(homeDir);
  }
  if (trimmed.startsWith('~/') || trimmed.startsWith('~\\')) {
    return path.resolve(homeDir, trimmed.slice(2));
  }
  if (!path.isAbsolute(trimmed)) {
    throw new MangaError('INVALID_PATH', 400, '请输入绝对路径或以 ~/ 开头的路径');
  }
  return path.resolve(trimmed);
}

export function isPathInside(rootRealPath: string, candidateRealPath: string): boolean {
  const root = path.resolve(rootRealPath);
  const candidate = path.resolve(candidateRealPath);
  if (candidate === root) return true;
  const prefix = root.endsWith(path.sep) ? root : `${root}${path.sep}`;
  return candidate.startsWith(prefix);
}

export async function resolveCanonicalDirectory(
  rawPath: string,
  homeDir: string = os.homedir(),
): Promise<string> {
  const expanded = expandHomePath(rawPath, homeDir);
  let real: string;
  try {
    real = await realpath(expanded);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT' || code === 'ENOTDIR') {
      throw new MangaError('NOT_FOUND', 404, `目录不存在：${expanded}`);
    }
    if (code === 'EACCES' || code === 'EPERM') {
      throw new MangaError('FORBIDDEN', 403, `没有目录访问权限：${expanded}`);
    }
    throw new MangaError('IO_ERROR', 500, `无法读取目录：${expanded}`);
  }
  const info = await stat(real);
  if (!info.isDirectory()) {
    throw new MangaError('NOT_A_DIRECTORY', 400, `指定路径不是目录：${real}`);
  }
  try {
    await access(real, fsConstants.R_OK);
  } catch {
    throw new MangaError('FORBIDDEN', 403, `目录不可读：${real}`);
  }
  return real;
}

export async function assertCanonicalInsideRoot(
  rootRealPath: string,
  targetPath: string,
): Promise<string> {
  if (!targetPath || targetPath.includes('\0')) {
    throw new MangaError('INVALID_PATH', 400, '目标路径非法');
  }
  let realRoot: string;
  try {
    realRoot = await realpath(rootRealPath);
  } catch {
    throw new MangaError('ROOT_UNAVAILABLE', 404, '书库根目录当前不可访问');
  }
  let realTarget: string;
  try {
    realTarget = await realpath(targetPath);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT' || code === 'ENOTDIR') {
      throw new MangaError('NOT_FOUND', 404, '目标文件不存在，可能已被移动或删除');
    }
    if (code === 'EACCES' || code === 'EPERM') {
      throw new MangaError('FORBIDDEN', 403, '没有读取该文件的权限');
    }
    throw new MangaError('IO_ERROR', 500, '读取目标文件失败');
  }
  if (!isPathInside(realRoot, realTarget)) {
    throw new MangaError('PATH_ESCAPE', 403, '目标文件超出已授权的书库根目录边界');
  }
  return realTarget;
}

export function normalizeArchiveEntryName(rawName: string): string | null {
  const normalized = rawName.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!normalized || normalized.includes('\0')) return null;
  const parts = normalized.split('/');
  if (parts.some((seg) => seg === '..')) return null;
  return parts.filter((seg) => seg && seg !== '.').join('/');
}
