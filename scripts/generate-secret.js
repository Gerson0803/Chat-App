const crypto = require('crypto');

// Generate a secure random string for NEXTAUTH_SECRET
const secret = crypto.randomBytes(32).toString('hex');
console.log('NEXTAUTH_SECRET:', secret);