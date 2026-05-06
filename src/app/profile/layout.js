import { requireUser } from '../lib/authGuards'

export default async function ProfileLayout({ children }) {
  await requireUser('/login')
  return children
}