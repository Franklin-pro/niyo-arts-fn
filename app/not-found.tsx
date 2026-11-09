import SiteApp from '@/components/site-app'

// Rendered with the storefront header and footer for unknown URLs (HTTP 404).
export default function NotFound() {
  return <SiteApp path="/not-found" />
}
