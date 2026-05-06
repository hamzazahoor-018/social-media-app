import { requireUser } from '../lib/authGuards'

export default async function FriendsLayout({ children }) {
  await requireUser('/login')
  return children
}