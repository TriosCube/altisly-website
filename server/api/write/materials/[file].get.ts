import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { extname } from 'node:path'
import { createError, getRouterParam, sendStream, setResponseHeaders } from 'h3'
import { launchMaterialPath, listLaunchMaterials, requireMaterialsSession } from '~/server/utils/launchMaterials'

const types: Record<string, string> = {
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.pdf': 'application/pdf',
  '.zip': 'application/zip',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
}

export default defineEventHandler(async (event) => {
  requireMaterialsSession(event)
  const file = getRouterParam(event, 'file') || ''
  if (!/^[a-z0-9][a-z0-9-]*\.[a-z]+$/.test(file) || !(await listLaunchMaterials()).some(item => item.file === file)) {
    throw createError({ statusCode: 404, statusMessage: 'File not found' })
  }
  const path = launchMaterialPath(file)
  const info = await stat(path)
  const mime = types[extname(file)] || 'application/octet-stream'
  setResponseHeaders(event, {
    'Content-Type': mime,
    'Content-Length': info.size,
    'Content-Disposition': `${mime.startsWith('image/') ? 'inline' : 'attachment'}; filename="${file}"`,
  })
  return sendStream(event, createReadStream(path))
})
