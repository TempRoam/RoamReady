'use server'

/**
 * a) Module Name: Auth Actions
 * b) Date of Code: October 9, 2026 - December 6, 2026
 * c) Programmer's Name: Peter Kimberley & Daniela Chavez
 * d) Brief Description: Server-side remote procedure calls ('use server') executing in Node.js
 *    to handle user authentication (login, signup, logout/signout, Google OAuth) with Supabase Auth
 *    and manage encrypted HTTP-only session cookies.
 * e) Important Functions:
 *    - login(formData: FormData): Validates email/password credentials and establishes an active session.
 *    - signup(formData: FormData): Registers a new user account in Supabase Auth and sets session cookies.
 *    - logout() / signout(): Revokes the active session token and clears auth cookies.
 *    - signInWithGoogle(): Initiates Google OAuth login redirecting to /auth/callback.
 * f) Important Data Structures:
 *    - FormData: W3C standard key-value representation of HTML form submissions.
 *    - ReadonlyRequestCookies: Next.js asynchronous cookie store representing HTTP request headers.
 * g) Algorithm & Justification:
 *    - Server Action RPC over REST Endpoints: Using Next.js Server Actions executes code directly on
 *      the server behind form submissions. This keeps API keys, database credentials, and session
 *      management completely off the client-side JavaScript bundle, mitigating XSS token theft.
 */

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { cookies, headers } from 'next/headers'
import { createClient } from '@/utils/supabase/server'

// Builds the site's own origin (works on localhost and on Vercel)
async function getOrigin() {
  const headerList = await headers()
  const host = headerList.get('x-forwarded-host') || headerList.get('host')
  const proto = headerList.get('x-forwarded-proto') || 'http'
  return headerList.get('origin') || (host ? `${proto}://${host}` : 'http://localhost:3000')
}

// Redirects back to a page with a URL-encoded error message
function fail(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`)
}

export async function login(formData: FormData) {
  const email = ((formData.get('email') as string) ?? '').trim()
  const password = (formData.get('password') as string) ?? ''

  if (!email || !password) fail('/login', 'Missing email or password')

  const supabase = createClient(await cookies())
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) fail('/login', error.message)

  revalidatePath('/', 'layout') // makes the Navbar re-render as logged in
  redirect('/')
}

export async function signup(formData: FormData) {
  const email = ((formData.get('email') as string) ?? '').trim()
  const password = (formData.get('password') as string) ?? ''
  const fullName = ((formData.get('fullName') as string) ?? '').trim()

  if (!email || !password) fail('/signup', 'Missing email or password')

  const supabase = createClient(await cookies())
  const origin = await getOrigin()

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${origin}/auth/callback`,
    },
  })

  if (error) fail('/signup', error.message)

  // With email confirmation turned on there is no session until the user clicks the link in their email
  if (!data.session) {
    redirect(`/login?message=${encodeURIComponent('Check your email to confirm your account, then log in.')}`)
  }

  revalidatePath('/', 'layout')
  redirect('/')
}

export async function logout() {
  const supabase = createClient(await cookies())
  await supabase.auth.signOut()

  revalidatePath('/', 'layout') // makes the Navbar re-render as logged out
  redirect('/login')
}

export async function signout() {
  return logout()
}

export async function signInWithGoogle() {
  const supabase = createClient(await cookies())
  const origin = await getOrigin()

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${origin}/auth/callback` },
  })

  if (error || !data?.url) fail('/login', 'Could not authenticate with Google')

  redirect(data.url)
}
