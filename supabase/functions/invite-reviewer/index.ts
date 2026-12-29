
import express, { Request, Response } from 'express'
import cors from 'cors'
import { createClient, User } from '@supabase/supabase-js'
import 'dotenv/config'

const router = express.Router()

router.use(cors())
router.use(express.json())

// Validate environment variables before initializing Supabase.
const supabaseUrl = process.env.SUPABASE_URL
const anonKey = process.env.SUPABASE_ANON_KEY
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const appUrl = process.env.APP_URL

if (!supabaseUrl || !anonKey || !serviceKey || !appUrl) {
  throw new Error(
    'Missing required environment variables: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, or APP_URL.'
  )
}

// User client verifies the caller's access token.
const userClientFor = (authorization: string) =>
  createClient(supabaseUrl, anonKey, {
    global: {
      headers: { Authorization: authorization }
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  })

// Admin client is only used on the trusted backend.
const adminClient = createClient(supabaseUrl, serviceKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
})

router.post(
  '/invite-reviewer',
  async (req: Request, res: Response) => {
    try {
      const authorization = req.headers.authorization

      if (!authorization?.startsWith('Bearer ')) {
        return res.status(401).json({
          error: 'Authentication required.'
        })
      }

      const userClient = userClientFor(authorization)

      // Verify the authenticated user.
      const {
        data: { user },
        error: authError
      } = await userClient.auth.getUser()

      if (authError || !user) {
        return res.status(401).json({
          error: 'Invalid authentication.'
        })
      }

      // Verify administrator role.
      const { data: profile, error: profileError } =
        await adminClient
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single()

      if (profileError || profile?.role !== 'admin') {
        return res.status(403).json({
          error: 'Only administrators can invite reviewers.'
        })
      }

      const email = String(req.body.email || '')
        .trim()
        .toLowerCase()

      const fullName = String(req.body.full_name || '').trim()

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({
          error: 'Enter a valid email address.'
        })
      }

      if (!fullName || fullName.length > 120) {
        return res.status(400).json({
          error: 'Enter a valid reviewer name.'
        })
      }

      // Check existing accounts.
      let page = 1
      let existingUser: User | undefined

      while (true) {
        const { data, error } =
          await adminClient.auth.admin.listUsers({
            page,
            perPage: 1000
          })

        if (error) throw error

        existingUser = data.users.find(
          (u: User) => u.email?.toLowerCase() === email
        )

        if (existingUser || data.users.length < 1000) {
          break
        }

        page++
      }

      if (existingUser) {
        return res.status(409).json({
          error: 'This email already has an account.'
        })
      }

      // Send invitation.
      const redirectTo =
        `${appUrl.replace(/\/$/, '')}/accept-invitation`

      const { data, error: inviteError } =
        await adminClient.auth.admin.inviteUserByEmail(
          email,
          {
            redirectTo,
            data: {
              full_name: fullName,
              invitation_role: 'reviewer'
            }
          }
        )

      if (inviteError) throw inviteError

      if (!data.user) {
        throw new Error(
          'Invitation did not return a user account.'
        )
      }

      // Assign reviewer role in the database.
      const { error: profileUpsertError } =
        await adminClient
          .from('profiles')
          .upsert(
            {
              id: data.user.id,
              full_name: fullName,
              role: 'reviewer'
            },
            {
              onConflict: 'id'
            }
          )

      if (profileUpsertError) {
        console.error(
          'Profile assignment failed:',
          profileUpsertError.message
        )

        return res.status(500).json({
          error:
            'Invitation created, but reviewer profile assignment failed. Please contact an administrator.'
        })
      }

      return res.status(200).json({
        success: true,
        message: 'Reviewer invitation sent successfully.'
      })

    } catch (error: unknown) {
      console.error('Invite reviewer error:', error)

      return res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Unable to send reviewer invitation.'
      })
    }
  }
)

export default router
