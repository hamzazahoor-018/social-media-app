import { redirectIfAuthenticated } from '../lib/authGuards'

export default async function LoginLayout({ children }) {
  await redirectIfAuthenticated('/feed')
  return children
}