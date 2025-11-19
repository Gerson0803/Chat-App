# Chat Application

## Features

- Real-time chat interface with streaming responses via SSE
- Multi-language support (es-ES, en-US, es-CO)
- Integration with n8n webhooks for RAG/automations
- Conversation management
- Source viewing for responses
- Database authentication with email/password
- Google OAuth authentication
- File and folder upload for RAG processing
- AI model selection (OpenAI/Gemini/Python) with model-specific webhooks

## Requirements

- Node.js >= 18.19.0
- pnpm >= 8.0.0
- PostgreSQL database
- Docker and Docker Compose (for Docker setup)
- Python backend (for Python model support)

## Setup Instructions

1. Install dependencies:
   ```bash
   pnpm install
   ```

2. Set up environment variables:
   Copy `.env.local.example` to `.env.local` and update the values as needed.

3. For Python model support:
   - Install Python dependencies:
     ```bash
     cd backend
     pip install -r requirements.txt
     ```
   - Create a chatbot:
     ```bash
     cd backend
     python create_sample_chatbot.py
     ```
   - Update `.env.local` with the provided chatbot ID

4. Run the application:
   ```bash
   # Terminal 1: Start the Python backend
   cd backend
   python app.py
   
   # Terminal 2: Start the Next.js frontend
   npm run dev
   ```
   
   Or use the convenience script:
   ```bash
   start-with-python.bat
   ```

## Usage

1. Open your browser and navigate to `http://localhost:3000`
2. Log in with your credentials
3. Select your preferred AI model (OpenAI, Gemini, or Python)
4. Start chatting!

For the Python model, make sure the backend is running and a chatbot has been created.