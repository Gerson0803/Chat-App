const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkConnection() {
  try {
    await prisma.$connect();
    console.log('✅ Conectado a la base de datos correctamente');
    
    // Listar tablas
    const result = await prisma.$queryRaw`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`;
    console.log('📊 Tablas en la base de datos:');
    console.table(result);
    
    // Verificar si la tabla User existe
    const userTable = result.some(t => t.table_name === 'User' || t.table_name === 'user');
    console.log(`🔍 ¿Existe la tabla User? ${userTable ? '✅ Sí' : '❌ No'}`);
    
  } catch (error) {
    console.error('❌ Error de conexión:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkConnection();
