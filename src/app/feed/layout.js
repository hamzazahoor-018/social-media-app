import { requireUser } from '../lib/authGuards'

export default async function FeedLayout({ children }) {
  await requireUser('/login')
  return children
}