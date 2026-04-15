import { auth } from '@/lib/auth/config'
import { NextResponse } from 'next/server'

export default auth((req) => {
  const { pathname } = req.nextUrl
  const publicPaths = ['/', '/login', '/signup', '/auth', '/api/auth', '/api/health', '/report']
  const isPublic = publicPaths.some(p => pathname.startsWith(p))
  if (!isPublic && !req.auth) {
    return NextResponse.redirect(new URL(`/login?callbackUrl=${pathname}`, req.url))
  }
})

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
