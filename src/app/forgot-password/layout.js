import { redirectIfAuthenticated } from '../lib/authGuards'

export default async function ForgotPasswordLayout({ children }) {
  await redirectIfAuthenticated('/feed')
  return children
}