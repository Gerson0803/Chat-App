/**
 * Script to automatically set up a Python chatbot
 * This script creates a sample chatbot with a basic document
 */

const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');
const { FormData } = require('formdata-node');
const { fileFrom } = require('fetch-blob/from.js');

async function setupPythonChatbot() {
  try {
    console.log('Setting up Python chatbot...');
    
    // Check if backend is running
    const pythonBackendUrl = process.env.PYTHON_BACKEND_URL || 'http://localhost:5000';
    console.log(`Checking Python backend at: ${pythonBackendUrl}`);
    
    // Create a sample document if it doesn't exist
    const sampleDocPath = path.join(__dirname, '..', 'backend', 'sample_document.txt');
    if (!fs.existsSync(sampleDocPath)) {
      const sampleContent = `This is a sample document for the Python chatbot.
It contains some basic information that can be used to test the RAG functionality.
The chatbot will use this document to answer questions based on its content.
You can replace this document with any PDF file to customize the chatbot's knowledge.`;
      
      fs.writeFileSync(sampleDocPath, sampleContent);
      console.log('Created sample document');
    }
    
    // Convert txt to PDF for the backend (simplified approach)
    // In a real implementation, you would use a library to convert txt to PDF
    // For now, we'll just use the txt file directly
    
    // Create form data
    const formData = new FormData();
    const fileBlob = await fileFrom(sampleDocPath);
    formData.append('file', fileBlob);
    
    console.log('Creating chatbot with sample document...');
    
    // Call the build_chatbot endpoint
    const response = await fetch(`${pythonBackendUrl}/build_chatbot`, {
      method: 'POST',
      body: formData
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Error creating chatbot: ${response.status} - ${errorText}`);
      return;
    }
    
    const data = await response.json();
    console.log('Chatbot creation response:', JSON.stringify(data, null, 2));
    
    if (data.chatbot_id) {
      console.log(`\n✅ Chatbot created successfully with ID: ${data.chatbot_id}`);
      
      // Update .env.local with the new chatbot ID
      const envLocalPath = path.join(__dirname, '..', '.env.local');
      let envContent = fs.readFileSync(envLocalPath, 'utf8');
      
      // Replace or add the DEFAULT_PYTHON_CHATBOT_ID
      if (envContent.includes('DEFAULT_PYTHON_CHATBOT_ID')) {
        envContent = envContent.replace(
          /DEFAULT_PYTHON_CHATBOT_ID=.*/g,
          `DEFAULT_PYTHON_CHATBOT_ID=${data.chatbot_id}`
        );
      } else {
        envContent += `\n# Python chatbot ID\nDEFAULT_PYTHON_CHATBOT_ID=${data.chatbot_id}\n`;
      }
      
      fs.writeFileSync(envLocalPath, envContent);
      console.log('✅ Updated .env.local with chatbot ID');
      
      console.log('\n🎉 Setup complete! You can now use the Python model in the chat interface.');
      console.log('Make sure the Python backend is running with: cd backend && python app.py');
    } else {
      console.log('❌ Failed to create chatbot - no chatbot_id in response');
    }
  } catch (error) {
    console.error('Error setting up Python chatbot:', error);
  }
}

// Run the setup
setupPythonChatbot();