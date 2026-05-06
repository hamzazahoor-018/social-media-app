import { redirectIfAuthenticated } from '../lib/authGuards'

export default async function ResetPasswordLayout({ children }) {
  await redirectIfAuthenticated('/feed')
  return children
}