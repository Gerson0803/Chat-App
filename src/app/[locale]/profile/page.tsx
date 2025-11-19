import UserSettings from '@/components/UserSettings';
import { getTranslations } from 'next-intl/server';

export default async function ProfilePage() {
  const t = await getTranslations('Profile');
  
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">{t('title')}</h1>
      <UserSettings />
    </div>
  );
}

// Generar metadatos dinámicos
export async function generateMetadata() {
  const t = await getTranslations('Profile');
  
  return {
    title: t('title'),
    description: t('description'),
  };
}
