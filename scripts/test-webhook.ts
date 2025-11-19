async function testWebhook() {
  try {
    console.log('Testing webhook connection...');
    
    const response = await fetch('https://ssn8nss.gersonzambrano.website/webhook-test/e26fc1da-1f0b-4391-9e8b-19736d89b924', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chatInput: 'Hello, test message',
        topK: 5,
        temperature: 0.7
      })
    });
    
    console.log('Webhook response status:', response.status);
    
    const text = await response.text();
    console.log('Webhook response body:', text);
    
    console.log('Webhook test completed');
  } catch (error) {
    console.error('Webhook test failed:', error);
  }
}

testWebhook();