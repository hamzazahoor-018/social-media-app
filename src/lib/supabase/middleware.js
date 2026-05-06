import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server';

const PROTECTED_ROUTES = ['/feed', '/friends', '/profile'];

const AUTH_ROUTES = ['/login', '/signup', '/forgot-password', '/reset-password'];

export async function updateSession(request) {
  try {
    let supabaseResponse = NextResponse.next({
      request,
    })
    
    // Create new Supabase server client
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
            supabaseResponse = NextResponse.next({
              request,
            })
            cookiesToSet.forEach(({ name, value, options }) =>
              supabaseResponse.cookies.set(name, value, options))
          },
        },
      }
    )

    // Get user from JWT
    const { data } = await supabase.auth.getClaims()
    const user = data?.claims
    
    const pathname = request.nextUrl.pathname;

    const isProtectedRoute = PROTECTED_ROUTES.some(route => pathname.startsWith(route))
    if (isProtectedRoute) {
      if (!user) {
        const url = request.nextUrl.clone()
        url.pathname = '/login'
        return NextResponse.redirect(url)
      }
      // User exists, allow access
      return supabaseResponse
    }

    const isAuthRoute = AUTH_ROUTES.some(route => pathname.startsWith(route))
    if (isAuthRoute) {
      if (user) {
        // User exists, redirect to feed
        const url = request.nextUrl.clone()
        url.pathname = '/feed'
        return NextResponse.redirect(url)
      }
      // No user, allow access to auth pages
      return supabaseResponse
    }

    // Other routes - no protection
    return supabaseResponse
  } catch (error) {
    console.error('[MIDDLEWARE ERROR]', error)
    return NextResponse.next({
      request,
    })
  }
}
