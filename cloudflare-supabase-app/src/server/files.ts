/** Private files in Supabase Storage, keyed by unit and protected by the file route's ownership checks. */
import { getSupabaseAdminClient } from './supabase-admin.js'
import { UserError } from './auth.js'

const MAX_BYTES = 8 * 1024 * 1024
const IMAGE = /^image\/(png|jpe?g|webp|heic|heif|gif)$/
const DOC = /^(application\/pdf|image\/(png|jpe?g|webp|heic|heif))$/
const BUCKET = 'tenant-files'

export const filesStore = () => getSupabaseAdminClient().storage.from(BUCKET)

function isNotFound(error: { statusCode?: string }) {
  return Number(error.statusCode) === 404
}

export function unitIdFromKey(key: string) {
  const m = /^u(\d+)\//.exec(key)
  return m ? Number(m[1]) : null
}

export async function saveFile(unitId: number, folder: string, file: File, kind: 'image' | 'doc' = 'image') {
  if (!(file instanceof File) || file.size === 0) throw new UserError('Choose a file to upload.')
  if (file.size > MAX_BYTES) throw new UserError('That file is over 8 MB. Try a smaller photo or PDF.')
  const type = file.type || 'application/octet-stream'
  if (!(kind === 'image' ? IMAGE : DOC).test(type)) throw new UserError(kind === 'image' ? 'Choose a photo (JPG, PNG or WebP).' : 'Choose a PDF or a photo.')
  const key = `u${unitId}/${folder}/${crypto.randomUUID()}`
  const data = await file.arrayBuffer()
  const { error } = await filesStore().upload(key, data, {
    cacheControl: '3600',
    contentType: type,
    metadata: { name: file.name.slice(0, 120) },
    upsert: false,
  })
  if (error) throw error
  return { key, type, size: file.size, data }
}

export async function getPrivateFile(key: string, includeBody = true) {
  const storage = filesStore()
  const { data: info, error: infoError } = await storage.info(key)
  if (infoError) {
    if (isNotFound(infoError)) return null
    throw infoError
  }
  if (!info) return null
  const name = info.metadata && typeof info.metadata.name === 'string' ? info.metadata.name : 'file'
  const metadataType = info.metadata && typeof info.metadata.mimetype === 'string' ? info.metadata.mimetype : 'application/octet-stream'
  if (!includeBody) return { data: null, name, type: metadataType }
  const { data, error } = await storage.download(key)
  if (error) {
    if (isNotFound(error)) return null
    throw error
  }
  return { data, name, type: data.type || metadataType }
}

export async function savePrivateJson(key: string, value: unknown) {
  const { error } = await filesStore().upload(key, JSON.stringify(value), {
    cacheControl: 'no-store',
    contentType: 'application/json',
    upsert: true,
  })
  if (error) throw error
}

export async function getPrivateJson<T>(key: string): Promise<T | null> {
  const { data, error } = await filesStore().download(key)
  if (error) {
    if (isNotFound(error)) return null
    throw error
  }
  return JSON.parse(await data.text()) as T
}

export const fileUrl = (key: string) => `/api/files/${key}`
