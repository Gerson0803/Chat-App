'use client';

import { useState } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';

export default function UserSettings() {
  const router = useRouter();
  const { data: session } = useSession();
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');

  const handleDeleteAccount = async () => {
    if (!window.confirm('¿Estás seguro de que quieres eliminar tu cuenta? Esta acción no se puede deshacer.')) {
      return;
    }

    setIsDeleting(true);
    setError('');

    try {
      const response = await fetch('/api/profile', {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Error al eliminar la cuenta');
      }

      // Cerrar sesión y redirigir a la página de inicio
      await signOut({ redirect: false });
      window.location.href = '/';
    } catch (err) {
      console.error('Error al eliminar la cuenta:', err);
      setError(err instanceof Error ? err.message : 'Error al eliminar la cuenta');
      setIsDeleting(false);
    }
  };

  if (!session) {
    return <div>Por favor inicia sesión para ver la configuración.</div>;
  }

  return (
    <div className="max-w-md mx-auto p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-6">Configuración de la cuenta</h2>
      
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-2">Información del perfil</h3>
        <div className="space-y-2">
          <p><span className="font-medium">Nombre:</span> {session.user?.name || 'No especificado'}</p>
          <p><span className="font-medium">Correo electrónico:</span> {session.user?.email || 'No especificado'}</p>
        </div>
      </div>

      <div className="border-t border-gray-200 pt-6">
        <h3 className="text-lg font-semibold text-red-600 mb-4">Zona de peligro</h3>
        
        {!showConfirm ? (
          <button
            onClick={() => setShowConfirm(true)}
            className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
          >
            Eliminar mi cuenta
          </button>
        ) : (
          <div className="space-y-4">
            <p className="text-red-600">
              ¿Estás seguro de que quieres eliminar tu cuenta? Esta acción no se puede deshacer y se perderán todos tus datos.
            </p>
            <div className="flex space-x-4">
              <button
                onClick={handleDeleteAccount}
                disabled={isDeleting}
                className={`px-4 py-2 ${
                  isDeleting ? 'bg-red-400' : 'bg-red-600 hover:bg-red-700'
                } text-white rounded-md transition-colors`}
              >
                {isDeleting ? 'Eliminando...' : 'Sí, eliminar mi cuenta'}
              </button>
              <button
                onClick={() => setShowConfirm(false)}
                disabled={isDeleting}
                className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
