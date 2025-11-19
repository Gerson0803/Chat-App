import os
import requests
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch

def create_sample_pdf():
    """
    Create a sample PDF document for the chatbot
    """
    filename = 'sample_document.pdf'
    
    # Create a PDF with sample content
    c = canvas.Canvas(filename, pagesize=letter)
    width, height = letter
    
    # Add title
    c.setFont("Helvetica-Bold", 16)
    c.drawString(1 * inch, height - 1 * inch, "Sample Document for Python Chatbot")
    
    # Add content
    c.setFont("Helvetica", 12)
    content = [
        "This is a sample PDF document for the Python chatbot.",
        "",
        "The chatbot will use this document to answer questions based on its content.",
        "You can replace this document with any PDF file to customize the chatbot's knowledge.",
        "",
        "How it works:",
        "1. The system creates embeddings from the document content",
        "2. When you ask a question, it searches for relevant parts using embeddings",
        "3. It then uses an LLM to generate answers based on the found content",
        "4. This is called Retrieval Augmented Generation (RAG)",
        "",
        "Example topics this document covers:",
        "- Python chatbot functionality",
        "- RAG (Retrieval Augmented Generation) systems",
        "- Document-based question answering",
        "",
        "You can ask questions like:",
        "- 'How does the chatbot work?'",
        "- 'What is RAG?'",
        "- 'What topics does this document cover?'"
    ]
    
    y_position = height - 1.5 * inch
    for line in content:
        c.drawString(1 * inch, y_position, line)
        y_position -= 0.3 * inch
    
    c.save()
    print(f"Created sample PDF document: {filename}")
    return filename

def create_sample_chatbot():
    """
    Create a sample chatbot by sending a PDF file to the backend
    """
    # Create a sample PDF file
    pdf_filename = create_sample_pdf()
    
    # Send the file to create a chatbot
    url = "http://localhost:5000/build_chatbot"
    
    try:
        with open(pdf_filename, 'rb') as f:
            files = {'file': f}
            response = requests.post(url, files=files)
        
        if response.status_code == 201:
            data = response.json()
            print(f"✅ Chatbot created successfully!")
            print(f"Chatbot ID: {data['chatbot_id']}")
            print("\nUpdate your .env.local file with:")
            print(f"DEFAULT_PYTHON_CHATBOT_ID={data['chatbot_id']}")
            return data['chatbot_id']
        else:
            print(f"❌ Error creating chatbot: {response.status_code}")
            print(response.text)
            return None
            
    except requests.exceptions.ConnectionError:
        print("❌ Could not connect to Python backend. Make sure it's running on http://localhost:5000")
        return None
    except Exception as e:
        print(f"❌ Error: {e}")
        return None

if __name__ == "__main__":
    print("Creating sample chatbot with PDF document...")
    chatbot_id = create_sample_chatbot()
    
    if chatbot_id:
        print(f"\n🎉 Success! Chatbot ID: {chatbot_id}")
        print("You can now use the Python model in your chat application.")
    else:
        print("\n❌ Failed to create chatbot.")