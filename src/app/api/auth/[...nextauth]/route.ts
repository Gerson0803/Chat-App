import NextAuth, { AuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { PrismaClient } from "@prisma/client";
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

export const authOptions: AuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
      authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code",
          scope: 'openid email profile',
        },
      },
      async profile(profile) {
        try {
          // Definir el tipo para el usuario
          interface DbUser {
            id: number;
            username: string;
            email: string;
            password: string | null;
            created_at: Date;
          }

          // Buscar usuario por email
          const users = await prisma.$queryRaw<DbUser[]>`
            SELECT * FROM users WHERE email = ${profile.email} LIMIT 1
          `;
          
          let user = users[0]; // Tomar el primer resultado

          // Si no existe, crearlo
          if (!user) {
            const username = (profile.name || '').replace(/\s+/g, '').toLowerCase() || 
                           profile.email?.split('@')[0] || 'usuario';
            
            const newUsers = await prisma.$queryRaw<DbUser[]>`
              INSERT INTO users (username, email, password, created_at)
              VALUES (
                ${username},
                ${profile.email},
                NULL,  -- No necesitamos contraseña para inicio de sesión con Google
                NOW()
              )
              RETURNING *
            `;
            
            user = newUsers[0];
          }

          return {
            id: user.id.toString(),
            name: user.username,  // Usar username en lugar de name
            email: user.email,
            image: null,  // No tenemos campo de imagen en la tabla
          };
        } catch (error) {
          console.error('Error in profile callback:', error);
          throw error;
        }
      }
    })
  ],
  secret: process.env.NEXTAUTH_SECRET || "default-secret",
  debug: process.env.NODE_ENV === 'development',
  pages: {
    signIn: '/login',
    error: '/auth/error',
    newUser: '/chat',
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      console.log('Sign in attempt:', { 
        user, 
        accountProvider: account?.provider,
        profileEmail: profile?.email 
      });

      if (account?.provider === "google") {
        try {
          if (!user.email) {
            console.error('No email found in user object');
            return false;
          }
          
          // Buscar o crear el usuario manualmente
          const username = (profile?.name || '').replace(/\s+/g, '').toLowerCase() || 
                         user.email.split('@')[0] || 'usuario';
          
          // Usar el correo como contraseña (hasheado)
          const hashedPassword = await bcrypt.hash(user.email, 10);
          
          // Insertar o actualizar el usuario
          const result = await prisma.$queryRaw`
            WITH inserted_user AS (
              INSERT INTO users (username, email, password, created_at)
              VALUES (${username}, ${user.email}, ${hashedPassword}, NOW())
              ON CONFLICT (email) DO UPDATE 
              SET username = EXCLUDED.username
              RETURNING *
            )
            SELECT * FROM inserted_user
            UNION
            SELECT * FROM users WHERE email = ${user.email} AND NOT EXISTS (
              SELECT 1 FROM inserted_user
            )
          ` as any[];
          
          if (result && result[0]) {
            user.id = result[0].id.toString();
            user.name = result[0].username;
          }
          
          return true;
          
        } catch (error) {
          console.error('Error in signIn callback:', error);
          return false;
        }
      }
      return false; // Solo permitir inicio de sesión con Google
    },
    async jwt({ token, user, account }) {
      // Pasar el ID del usuario al token
      if (user) {
        token.id = user.id;
        token.name = user.name;
        token.email = user.email;
      }
      return token;
    },
    async session({ session, token }) {
      // Pasar el ID del usuario a la sesión
      if (session?.user) {
        session.user.id = token.id as string;
        session.user.name = token.name as string;
        session.user.email = token.email as string;
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      // Redirigir a /es-CO/chat después del inicio de sesión
      const targetUrl = new URL(url.startsWith(baseUrl) ? url : baseUrl + '/es-CO/chat');
      console.log('Redirecting to:', targetUrl.toString());
      return targetUrl.toString();
    }
  },
  session: {
    strategy: "jwt"
  },
  cookies: {
    sessionToken: {
      name: `__Secure-next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: true,
        maxAge: 30 * 24 * 60 * 60 // 30 días
      }
    },
    callbackUrl: {
      name: `__Secure-next-auth.callback-url`,
      options: {
        sameSite: 'lax',
        path: '/',
        secure: true
      }
    },
    csrfToken: {
      name: `__Host-next-auth.csrf-token`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: true
      }
    }
  },
  events: {
    async signIn(message) {
      console.log('Successful sign in:', message);
    },
    async signOut(message) {
      console.log('User signed out:', message);
    },
    // @ts-ignore - The error event is valid but not in the type definition
    async error(error) {
      console.error('Auth error:', error);
    },
  } as const,
  logger: {
    error(code, metadata) {
      console.error('Auth error:', { code, metadata });
    },
    warn(code) {
      console.warn('Auth warning:', code);
    },
    debug(code, metadata) {
      console.log('Auth debug:', { code, metadata });
    },
  }
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };