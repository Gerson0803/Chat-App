import bcrypt from 'bcryptjs';

async function testBcrypt() {
  try {
    console.log('Testing bcrypt functionality...');
    
    // Test hashing a password
    const plainPassword = 'testpassword123';
    const saltRounds = 10;
    
    console.log('Hashing password...');
    const hashedPassword = await bcrypt.hash(plainPassword, saltRounds);
    console.log('Plain password:', plainPassword);
    console.log('Hashed password:', hashedPassword);
    
    // Test verifying the password
    console.log('Verifying password...');
    const isValid = await bcrypt.compare(plainPassword, hashedPassword);
    console.log('Password verification result:', isValid);
    
    // Test with wrong password
    console.log('Verifying with wrong password...');
    const isInvalid = await bcrypt.compare('wrongpassword', hashedPassword);
    console.log('Wrong password verification result:', isInvalid);
    
    console.log('Bcrypt test completed successfully!');
  } catch (error) {
    console.error('Bcrypt test error:', error);
  }
}

testBcrypt();