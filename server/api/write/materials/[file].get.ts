import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { extname } from 'node:path'
import { createError, getQuery, getRouterParam, sendStream, setResponseHeaders } from 'h3'
import { launchMaterialPath, listLaunchMaterials, requireMaterialsSession } from '~/server/utils/launchMaterials'

const types: Record<string, string> = {
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.pdf': 'application/pdf',
  '.zip': 'application/zip',
  '.png': 'image/png',
  '.mp4': 'video/mp4',
  '.jpg': 'image/jpeg',
}

export default defineEventHandler(async (event) => {
  requireMaterialsSession(event)
  const file = getRouterParam(event, 'file') || ''
  if (!/^[a-z0-9][a-z0-9-]*\.[a-z0-9]+$/.test(file) || !(await listLaunchMaterials()).some(item => item.file === file)) {
    throw createError({ statusCode: 404, statusMessage: 'File not found' })
  }
  const preview = getQuery(event).preview === 'pdf'
  if (preview && file.endsWith('.mp4')) {
    throw createError({ statusCode: 415, statusMessage: 'Video is available as an MP4 download' })
  }
  if (preview && file.endsWith('-protected.docx')) {
    throw createError({ statusCode: 403, statusMessage: 'Password-protected document' })
  }
  const path = launchMaterialPath(preview && !file.endsWith('.pdf') ? `previews/${file}.pdf` : file)
  const info = await stat(path)
  const mime = types[extname(path)] || 'application/octet-stream'
  setResponseHeaders(event, {
    'Content-Type': mime,
    'Content-Length': info.size,
    'Content-Disposition': `${preview || mime.startsWith('image/') ? 'inline' : 'attachment'}; filename="${preview ? file.replace(/\.[^.]+$/, '.pdf') : file}"`,
  })
  return sendStream(event, createReadStream(path))
})
