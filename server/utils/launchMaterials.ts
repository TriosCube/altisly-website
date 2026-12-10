import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createError, getCookie, setResponseHeaders, type H3Event } from 'h3'
import { isValidWriteSession, WRITE_SESSION_COOKIE } from './writeAuth'

const directory = resolve(process.env.LAUNCH_MATERIALS_DIR || 'build-output/output/launch-materials')

export type LaunchMaterial = { file: string; title: string; group: string }

export function requireMaterialsSession(event: H3Event) {
  setResponseHeaders(event, {
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex, nofollow',
  })
  if (!isValidWriteSession(getCookie(event, WRITE_SESSION_COOKIE))) {
    throw createError({ statusCode: 401, statusMessage: 'CMS sign-in required' })
  }
}

export async function listLaunchMaterials(): Promise<LaunchMaterial[]> {
  return JSON.parse(await readFile(resolve(directory, 'manifest.json'), 'utf-8'))
}

export function launchMaterialPath(file: string) {
  return resolve(directory, file)
}
