import dotenv from 'dotenv'
import path from 'path'
import { existsSync } from 'fs'

const projectEnvPath = path.resolve(process.cwd(), '.env.local')
const workspaceEnvPath = path.resolve(process.cwd(), '..', '.env.local')

if (existsSync(projectEnvPath)) {
  dotenv.config({ path: projectEnvPath })
} else if (existsSync(workspaceEnvPath)) {
  dotenv.config({ path: workspaceEnvPath })
}

/** @type {import('next').NextConfig} */
const nextConfig = {}

export default nextConfig
