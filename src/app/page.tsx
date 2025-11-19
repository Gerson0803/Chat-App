import { redirect } from 'next/navigation';

export default function Home() {
  // Redirect to the chat page with the default locale
  redirect('/es-CO/chat');
  return null;
}