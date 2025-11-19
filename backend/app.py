import os
import uuid
import datetime
from dotenv import load_dotenv
from flask import Flask, jsonify, request
import psycopg2
from psycopg2.extras import RealDictCursor
from werkzeug.utils import secure_filename
from flask_cors import CORS
from embeddings import create_embeddings, get_documents
from llm import query_llm

load_dotenv()

app = Flask(__name__)
CORS(app)

chatbot_status = {}

# En app.py
@app.route('/build_chatbot', methods=['POST'])
def build_chatbot():
    try:
        if 'file' not in request.files:
            print("❌ No se encontró ningún archivo en la solicitud")
            return jsonify({'error': 'No se encontró ningún archivo'}), 400

        file = request.files['file']
        if not file or file.filename == '':
            print("❌ Nombre de archivo vacío")
            return jsonify({'error': 'No se seleccionó ningún archivo'}), 400
            
        # Crear carpeta pdf_files si no existe
        os.makedirs('pdf_files', exist_ok=True)
        
        # Guardar el archivo
        filename = secure_filename(file.filename)
        if not filename.lower().endswith('.pdf'):
            print("❌ El archivo debe ser un PDF")
            return jsonify({'error': 'El archivo debe ser un PDF'}), 400
            
        filepath = os.path.join('pdf_files', filename)
        print(f"📄 Guardando archivo en: {filepath}")
        
        # Eliminar archivo anterior si existe
        if os.path.exists(filepath):
            os.remove(filepath)
            
        file.save(filepath)
        print("✅ Archivo guardado exitosamente")

        # Crear chatbot
        chatbot_id = 'default_chatbot'
        chatbot_status[chatbot_id] = {
            'status': 'processing',
            'filename': filename,
            'message': 'Procesando documento...',
            'progress': 0
        }
        
        try:
            print(f"🔍 Procesando archivo: {filename}")
            # Crear embeddings en un hilo separado para no bloquear
            import threading
            
            def process_file():
                try:
                    chatbot_status[chatbot_id].update({
                        'message': 'Extrayendo texto del PDF...',
                        'progress': 20
                    })
                    
                    print("📄 Extrayendo texto del PDF...")
                    from PyPDF2 import PdfReader
                    
                    # Verificar que el PDF sea legible
                    try:
                        print(f"🔍 Intentando abrir archivo en: {os.path.abspath(filepath)}")
                        print(f"🔍 Directorio actual: {os.getcwd()}")
                        print(f"🔍 El archivo existe: {os.path.exists(filepath)}")
                        
                        with open(filepath, 'rb') as f:
                            reader = PdfReader(f)
                            if not reader.pages:
                                raise Exception("El archivo PDF está vacío o dañado")
                    except Exception as e:
                        print(f"❌ Error al abrir el archivo: {str(e)}")
                        print(f"❌ Ruta absoluta del archivo: {os.path.abspath(filepath)}")
                        print(f"❌ Contenido del directorio: {os.listdir(os.path.dirname(os.path.abspath(filepath)))}")
                        raise Exception(f"Error al leer el PDF: {str(e)}")
                    
                    chatbot_status[chatbot_id].update({
                        'message': 'Creando representación del documento...',
                        'progress': 40
                    })
                    
                    print("🔍 Creando embeddings...")
                    # Pasar la ruta completa al archivo
                    create_embeddings(chatbot_id, os.path.abspath(filepath))
                    
                    chatbot_status[chatbot_id].update({
                        'status': 'ready',
                        'filename': filename,
                        'created_at': datetime.datetime.now().isoformat(),
                        'message': 'Documento listo para consultas',
                        'progress': 100,
                        'success': True
                    })
                    print("✅ Procesamiento completado exitosamente")
                    
                    # Devolver una respuesta exitosa
                    return {
                        'success': True,
                        'message': 'Documento procesado exitosamente',
                        'chatbot_id': chatbot_id,
                        'status': chatbot_status[chatbot_id]
                    }
                    
                except Exception as e:
                    import traceback
                    error_details = traceback.format_exc()
                    print(f"❌ Error al procesar el archivo: {str(e)}")
                    print(f"📝 Detalles del error:\n{error_details}")
                    chatbot_status[chatbot_id].update({
                        'status': 'error',
                        'error': str(e),
                        'message': f'Error al procesar el archivo: {str(e)}',
                        'progress': 0
                    })
            
            # Iniciar el procesamiento en segundo plano
            thread = threading.Thread(target=process_file)
            thread.daemon = True
            thread.start()
            
            # Esperar un momento para asegurar que el estado se actualice
            import time
            time.sleep(0.5)
            
            return jsonify({
                'success': True,
                'message': 'Procesando archivo...',
                'chatbot_id': chatbot_id,
                'status': chatbot_status.get(chatbot_id, {})
            }), 202
            
        except Exception as e:
            import traceback
            error_details = traceback.format_exc()
            error_msg = f"Error al iniciar el procesamiento: {str(e)}"
            print(f"❌ {error_msg}")
            print(f"📝 Detalles del error:\n{error_details}")
            
            # Actualizar el estado del chatbot con el error
            if 'chatbot_id' in locals():
                chatbot_status[chatbot_id] = {
                    'status': 'error',
                    'error': str(e),
                    'message': f'Error al procesar el archivo: {str(e)}',
                    'progress': 0
                }
            
            return jsonify({
                'success': False,
                'error': error_msg,
                'details': str(e),
                'status': chatbot_status.get(chatbot_id, {}) if 'chatbot_id' in locals() else {}
            }), 500
            
    except Exception as e:
        import traceback
        error_details = traceback.format_exc()
        print(f"❌ Error inesperado: {str(e)}")
        print(f"📝 Detalles del error:\n{error_details}")
        return jsonify({
            'error': 'Error inesperado al procesar la solicitud',
            'details': str(e)
        }), 500

# Ruta para listar chatbots
@app.route('/list_chatbots', methods=['GET'])
def list_chatbots():
    return jsonify({
        'chatbots': [{
            'chatbot_id': k,
            'status': v['status'],
            'filename': v.get('filename', '')
        } for k, v in chatbot_status.items()]
    })

@app.route('/ask_chatbot/<string:chatbot_id>', methods=['POST'])
def ask_chatbot(chatbot_id):
    try:
        # Usar el ID fijo del chatbot
        chatbot_id = 'default_chatbot'
        
        # Verificar si el chatbot está listo
        if chatbot_id not in chatbot_status or chatbot_status[chatbot_id]['status'] != 'ready':
            return jsonify({
                'answer': 'El chatbot no está listo. Por favor, sube un archivo PDF primero.'
            }), 200  # Cambiado a 200 para manejar el error en el frontend

        data = request.get_json()
        if 'question' not in data:
            return jsonify({
                'answer': 'Error: Falta el campo "question" en la solicitud.'
            }), 200

        question = data['question'].strip()
        if not question:
            return jsonify({'answer': 'La pregunta no puede estar vacía'}), 200

        print(f"\n{'='*50}\n📝 PREGUNTA: {question}")
        print(f"📜 Historial de chat: {len(data.get('history', []))} mensajes previos")
        
        # Obtener el historial de mensajes si está disponible
        chat_history = data.get('history', [])
        conversation_id = data.get('conversation_id')
        user_id = data.get('user_id')
        
        # Guardar el mensaje del usuario en la base de datos
        if conversation_id and user_id:
            saved_message = save_message(
                content=question,
                role='user',
                conversation_id=conversation_id,
                user_id=user_id
            )
            if saved_message:
                print(f"✅ Mensaje del usuario guardado con ID: {saved_message['id']}")
        
        # Obtener documentos relevantes
        print("\n🔍 Buscando documentos relevantes...")
        relevant_documents = get_documents(chatbot_id, question)
        
        if not relevant_documents or not any(doc.content.strip() for doc in relevant_documents):
            print("⚠️ No se encontraron documentos relevantes con contenido")
            return jsonify({
                'answer': 'No encontré información relevante en el documento para responder a tu pregunta.'
            }), 200
        
        # Mostrar información de depuración sobre los documentos encontrados
        print(f"✅ Se encontraron {len(relevant_documents)} fragmentos relevantes")
        for i, doc in enumerate(relevant_documents[:3], 1):  # Mostrar solo los primeros 3 para no saturar los logs
            doc_preview = doc.content[:100].replace('\n', ' ')
            print(f"   {i}. Página {doc.metadata.get('page_number', '?')}: {doc_preview}...")
        
        # Preguntar al modelo de lenguaje con los documentos relevantes
        print("\n💭 Generando respuesta...")
        answer = query_llm(question, relevant_documents, chat_history)
        
        # Preparar las fuentes para la respuesta
        sources = []
        for i, doc in enumerate(relevant_documents[:2]):  # Máximo 2 fuentes
            source_content = doc.content.strip()
            if not source_content:
                continue
                
            # Limitar el tamaño del contenido para la respuesta
            max_length = 200
            if len(source_content) > max_length:
                # Intentar cortar en un punto o salto de línea cercano
                cut_pos = source_content.rfind('.', 0, max_length)
                if cut_pos == -1 or cut_pos < max_length // 2:
                    cut_pos = source_content.rfind(' ', 0, max_length)
                    if cut_pos == -1:
                        cut_pos = max_length
                
                source_content = source_content[:cut_pos] + '...'
            
            sources.append({
                'content': source_content,
                'page': doc.metadata.get('page_number', 'N/A'),
                'source': os.path.basename(chatbot_status[chatbot_id].get('filename', 'Documento'))
            })
        
        # Guardar la respuesta del asistente en la base de datos
        if conversation_id and user_id:
            saved_response = save_message(
                content=answer,
                role='assistant',
                conversation_id=conversation_id,
                user_id=user_id
            )
            if saved_response:
                print(f"✅ Respuesta del asistente guardada con ID: {saved_response['id']}")
        
        # Registrar la respuesta final
        print(f"\n✅ RESPUESTA FINAL: {answer[:200]}..." if len(answer) > 200 else f"\n✅ RESPUESTA FINAL: {answer}")
        print(f"📝 Fuentes encontradas: {len(sources)}")
        print("="*50)
        
        return jsonify({
            'answer': answer,
            'sources': sources,
            'conversation_id': conversation_id,
            'message': 'Mensaje procesado correctamente'
        })
        
    except Exception as e:
        import traceback
        error_details = traceback.format_exc()
        error_msg = f"Error al procesar la pregunta: {str(e)}"
        print(f"\n❌ ERROR: {error_msg}\n{error_details}")
        
        return jsonify({
            'answer': 'Ocurrió un error al procesar tu pregunta. Por favor, inténtalo de nuevo más tarde.',
            'error': error_msg
        }), 200  # Mantener código 200 para manejar el error en el frontend, 200
        
    except Exception as e:
        import traceback
        error_details = traceback.format_exc()
        print(f"❌ Error en ask_chatbot: {str(e)}\n{error_details}")
        return jsonify({
            'error': 'Ocurrió un error al procesar tu pregunta',
            'details': str(e)
        }), 500


# Ruta para verificar el estado del chatbot
@app.route('/status')
def status():
    try:
        # Obtener el estado actual de los chatbots
        default_chatbot_ready = 'default_chatbot' in chatbot_status and chatbot_status['default_chatbot'].get('status') == 'ready'
        
        # Verificar si hay algún chatbot en procesamiento
        processing = any(
            status.get('status') == 'processing' 
            for status in chatbot_status.values()
        )
        
        # Obtener el último chatbot procesado
        latest_chatbot = None
        if chatbot_status:
            latest_chatbot = max(
                chatbot_status.items(), 
                key=lambda x: x[1].get('created_at', '')
            )
        
        response = {
            'status': 'processing' if processing else 'ready',
            'message': 'Servidor funcionando correctamente',
            'chatbot_ready': default_chatbot_ready,
            'processing': processing,
            'latest_chatbot': latest_chatbot[0] if latest_chatbot else None,
            'chatbots': {
                k: {
                    'status': v.get('status'),
                    'filename': v.get('filename'),
                    'created_at': v.get('created_at'),
                    'message': v.get('message'),
                    'progress': v.get('progress', 0)
                } 
                for k, v in chatbot_status.items()
            }
        }
        
        print(f"🔍 Estado actual: {response}")
        return jsonify(response)
        
    except Exception as e:
        error_msg = f"Error en el endpoint /status: {str(e)}"
        print(f"❌ {error_msg}")
        return jsonify({
            'status': 'error',
            'error': error_msg,
            'chatbot_ready': False,
            'processing': False
        }), 500

# Función para obtener conexión a la base de datos
def get_db_connection():
    return psycopg2.connect(
        dbname=os.getenv('DB_NAME', 'postgres'),
        user=os.getenv('DB_USER', 'postgres'),
        password=os.getenv('DB_PASSWORD', 'postgres'),
        host=os.getenv('DB_HOST', 'localhost'),
        port=os.getenv('DB_PORT', '5432')
    )

# Función para guardar un mensaje en la base de datos
def save_message(content, role, conversation_id, user_id):
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        
        # Insertar el mensaje
        cur.execute(
            """
            INSERT INTO messages (content, role, conversation_id, user_id, created_at, updated_at)
            VALUES (%s, %s, %s, %s, NOW(), NOW())
            RETURNING id, content, role, conversation_id, user_id, created_at, updated_at
            """,
            (content, role, conversation_id, user_id)
        )
        
        # Actualizar la fecha de actualización de la conversación
        cur.execute(
            "UPDATE conversations SET updated_at = NOW() WHERE id = %s",
            (conversation_id,)
        )
        
        message = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()
        
        if message:
            return {
                'id': message[0],
                'content': message[1],
                'role': message[2],
                'conversation_id': message[3],
                'user_id': message[4],
                'created_at': message[5],
                'updated_at': message[6]
            }
        return None
    except Exception as e:
        print(f"Error al guardar mensaje: {str(e)}")
        if 'conn' in locals():
            conn.rollback()
        return None

if __name__ == '__main__':
    # Crear carpeta de PDFs si no existe
    os.makedirs('pdf_files', exist_ok=True)
    
    # Configuración del puerto desde variables de entorno o por defecto 5000
    port = int(os.environ.get('PORT', 8000))
    
    # Iniciar la aplicación
    print("🚀 Iniciando servidor...")
    print("📌 Para comenzar, sube un archivo PDF usando el endpoint /build_chatbot")
    print(f"🌐 Servidor ejecutándose en http://localhost:{port}")
    
    # Desactivar el modo debug en producción
    debug_mode = os.environ.get('FLASK_DEBUG', 'false').lower() == 'true'
    
    app.run(host='0.0.0.0', port=port, debug=debug_mode, use_reloader=debug_mode)
