import { updateSession } from '@/lib/supabase/middleware'

export async function proxy(request) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    '/feed/:path*',
    '/friends/:path*',
    '/profile/:path*',
    '/login',
    '/signup',
    '/forgot-password',
    '/forgot-password/:path*',
    '/reset-password',
    '/reset-password/:path*',
  ],
}