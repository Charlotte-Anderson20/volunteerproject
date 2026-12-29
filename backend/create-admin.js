import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { createClient } from '@supabase/supabase-js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

dotenv.config({
  path: resolve(__dirname, '../.env')
})

const supabaseUrl = process.env.SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !serviceKey) {
  throw new Error(
    'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in root .env'
  )
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
})

async function createAdmin() {
  const email = 'admin@volunteerproof.local'
  const password = process.env.ADMIN_INITIAL_PASSWORD

  if (!password || password.length < 12) {
    throw new Error('Set a strong administrator password of at least 12 characters.')
  }

  // Create a confirmed administrator account.
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: 'VolunteerProof Administrator'
    }
  })

  if (error) throw error

  // Assign administrator role.
  const { error: profileError } = await supabase
    .from('profiles')
    .upsert({
      id: data.user.id,
      full_name: 'VolunteerProof Administrator',
      role: 'admin'
    }, {
      onConflict: 'id'
    })

  if (profileError) throw profileError

  console.log('Administrator account created successfully.')
  console.log('Email:', email)
}

createAdmin().catch(error => {
  console.error('Administrator creation failed:', error.message)
  process.exitCode = 1
})
