insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'tenant-files',
  'tenant-files',
  false,
  8388608,
  array[
    'application/json',
    'application/pdf',
    'image/gif',
    'image/heic',
    'image/heif',
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;
