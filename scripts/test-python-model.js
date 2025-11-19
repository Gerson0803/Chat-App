const fetch = require('node-fetch');

async function testPythonModel() {
  try {
    console.log('Testing Python model integration...');
    
    // Get the Python backend URL from environment variables or use default
    const pythonBackendUrl = process.env.PYTHON_BACKEND_URL || 'http://localhost:5000';
    const chatbotId = process.env.DEFAULT_PYTHON_CHATBOT_ID || 'default-chatbot';
    
    console.log(`Using Python backend URL: ${pythonBackendUrl}`);
    console.log(`Using chatbot ID: ${chatbotId}`);
    
    // Test question
    const question = "What is the capital of France?";
    
    console.log(`Sending question: ${question}`);
    
    // Send request to Python backend
    const response = await fetch(`${pythonBackendUrl}/ask_chatbot/${chatbotId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        question: question
      })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Error: ${response.status} - ${errorText}`);
      return;
    }
    
    const data = await response.json();
    console.log('Response from Python backend:');
    console.log(JSON.stringify(data, null, 2));
    
    if (data.answer) {
      console.log('\n✅ Python model integration test PASSED');
      console.log(`Answer: ${data.answer}`);
    } else {
      console.log('\n❌ Python model integration test FAILED');
      console.log('No answer found in response');
    }
  } catch (error) {
    console.error('Error testing Python model integration:', error);
  }
}

// Run the test
testPythonModel();