import { redirect } from 'next/navigation';

export default function LoginPage() {
  // Redirect to the default locale login page
  redirect('/es-CO/login');
}