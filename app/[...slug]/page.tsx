import { notFound } from 'next/navigation'
import SiteApp from '@/components/site-app'

// First path segments that SiteApp renders. Any other URL gets a real 404 status
// instead of a 200 "Page not found" page. Keep this in step with the branches in
// components/site-app.tsx.
const KNOWN_FIRST_SEGMENTS = new Set([
  'shop', 'gallery', 'search', 'cart', 'checkout', 'payment-result', 'collections', 'artists',
  'about', 'account', 'login', 'register', 'forgot-password', 'reset-password', 'orders',
  'shipping', 'contact', 'foundation', 'events', 'cafe', 'track-order',
])

export default async function Page({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params
  if (!KNOWN_FIRST_SEGMENTS.has(slug[0])) notFound()
  return <SiteApp path={`/${slug.join('/')}`} />
}
