import { z } from 'zod'

export const fileName = z
  .string()
  .transform((name) =>
    name
      .toWellFormed()
      .replace(/[/\\\p{Cc}]/gu, '-')
      .trim(),
  )
  .pipe(z.string().min(1, 'Give the file a name').max(255, 'This name is too long'))

export const addFileInput = z.object({ name: fileName })
