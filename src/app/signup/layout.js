import { redirectIfAuthenticated } from '../lib/authGuards'

export default async function SignUpLayout({ children }) {
  await redirectIfAuthenticated('/feed')
  return children
}