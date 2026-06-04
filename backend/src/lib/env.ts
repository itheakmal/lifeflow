import { config } from 'dotenv'
import { z } from 'zod'

config()

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(8),
  PORT: z.coerce.number().default(4000),
  CORS_ORIGIN: z.string().default('http://127.0.0.1:5173'),
  UPLOAD_DIR: z.string().default('./uploads'),
})

export const env = schema.parse(process.env)
