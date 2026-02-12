import { redirect } from 'next/navigation';

/**
 * Root page -- redirects to the Level Builder, which is the primary
 * workspace for ForgeFlow users.
 */
export default function RootPage(): never {
  redirect('/level-builder');
}
