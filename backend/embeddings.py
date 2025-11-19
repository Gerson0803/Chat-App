import os
import uuid
import PyPDF2
import chromadb
from document import Document

def create_embeddings(chatbot_id, file_name):
    # Extraer el texto del PDF con mejor manejo de formato
    documents = []
    
    # Si el archivo ya tiene la ruta completa, usarla directamente
    if os.path.isabs(file_name):
        file_path = file_name
    # Si ya incluye 'pdf_files' en la ruta, usarla directamente
    elif 'pdf_files' in file_name:
        file_path = file_name
    else:
        # Si solo es el nombre del archivo, construir la ruta completa
        file_path = os.path.join('pdf_files', os.path.basename(file_name))
    
    # Obtener la ruta absoluta para depuración
    abs_path = os.path.abspath(file_path)
    print(f"🔍 Ruta del archivo: {abs_path}")
    print(f"🔍 El archivo existe: {os.path.exists(abs_path)}")
    
    # Verificar que el archivo existe
    if not os.path.exists(abs_path):
        raise FileNotFoundError(f"No se pudo encontrar el archivo: {abs_path}")
    
    print(f"🔍 Buscando archivo en: {os.path.abspath(file_path)}")
    
    try:
        with open(file_path, 'rb') as pdf_file:
            pdf_reader = PyPDF2.PdfReader(pdf_file)
            
            # Extraer metadatos del PDF
            pdf_metadata = {
                'title': pdf_reader.metadata.title or os.path.basename(file_name),
                'author': pdf_reader.metadata.author or 'Desconocido',
                'pages': len(pdf_reader.pages),
                'source': file_name
            }
            
            # Procesar cada página del PDF
            for page_num, page in enumerate(pdf_reader.pages, 1):
                # Extraer texto de la página
                text = page.extract_text()
                
                # Limpiar el texto
                lines = text.split('\n')
                cleaned_lines = []
                
                # Filtrar encabezados y pies de página comunes
                skip_phrases = [
                    'Página', 'de', 'Escuela Sabática', 'Lección',
                    'www.escuelasabaticamaestros.com', 'Maestros', 'Alumnos',
                    '1er Trimestre', '2do Trimestre', '3er Trimestre', '4to Trimestre',
                    'Para el', 'del', 'al', 'de', '2025', '2024', '2023'
                ]
                
                for line in lines:
                    line = line.strip()
                    if not line:
                        continue
                        
                    # Saltar líneas que parecen ser encabezados/pies de página
                    if any(phrase in line for phrase in skip_phrases) and len(line.split()) < 10:
                        continue
                        
                    cleaned_lines.append(line)
                
                # Unir líneas limpias
                clean_text = '\n'.join(cleaned_lines)
                
                # Solo agregar páginas con contenido significativo
                if len(clean_text.split()) > 20:  # Al menos 20 palabras
                    document = Document(
                        doc_id=f"{file_name}_p{page_num}",
                        content=clean_text,
                        metadata={
                            'page_number': page_num,
                            'source': file_name,
                            'title': pdf_metadata['title']
                        }
                    )
                    documents.append(document)
                
        print(f"✅ Se extrajeron {len(documents)} páginas con contenido significativo de {file_name}")
        
    except Exception as e:
        print(f"❌ Error al procesar el archivo {file_name}: {str(e)}")
        raise


    # Inicializar el cliente de ChromaDB
    client = chromadb.Client()
    
    try:
        # Intentar obtener la colección existente
        collection = client.get_collection(chatbot_id)
        print(f"✅ Usando colección existente: {chatbot_id}")
    except ValueError:
        # Si la colección no existe, crearla
        print(f"🔍 Creando nueva colección: {chatbot_id}")
        collection = client.create_collection(chatbot_id)
    
    # Limpiar la colección existente antes de agregar nuevos documentos
    collection.delete(where={"$exists": True})
    
    # Agregar los documentos a la colección
    for doc in documents:
        collection.add(
            documents=doc.content,
            ids=doc.id,
            metadatas=doc.metadata
        )
    
    print(f"✅ {len(documents)} documentos procesados y guardados en la colección")

def get_documents(chatbot_id, question, min_similarity=0.5, recursion_depth=0):
    """
    Busca documentos relevantes para una pregunta dada.
    
    Args:
        chatbot_id (str): ID del chatbot/colección donde buscar
        question (str): Pregunta del usuario
        min_similarity (float): Umbral de similitud mínimo para considerar un documento relevante
        recursion_depth (int): Profundidad de recursión para búsquedas ampliadas
        
    Returns:
        list: Lista de objetos Document relevantes
    """
    MAX_RECURSION_DEPTH = 2  # Límite de recursión para evitar bucles infinitos
    
    try:
        client = chromadb.Client()
        
        # Verificar si la colección existe
        collections = client.list_collections()
        collection_names = [col.name for col in collections]
        
        if chatbot_id not in collection_names:
            print(f"❌ La colección {chatbot_id} no existe")
            return []
            
        collection = client.get_collection(chatbot_id)
        count = collection.count()
        
        if count == 0:
            print("⚠️ La colección está vacía")
            return []
        
        # Ajustar parámetros de búsqueda basados en la profundidad de recursión
        n_results = min(8, count)  # Aumentar el número de resultados en búsquedas posteriores
        
        if recursion_depth > 0:
            print(f"🔍 Búsqueda ampliada (nivel {recursion_depth}) - Umbral de similitud: {min_similarity:.2f}")
        else:
            print(f"🔍 Buscando en la colección {chatbot_id} con {count} documentos")
        
        # Realizar la búsqueda
        results = collection.query(
            query_texts=[question],
            n_results=n_results,
            include=["metadatas", "documents", "distances"]
        )
        
        relevant_docs = []
        
        if results and 'ids' in results and results['ids'][0]:
            for i in range(len(results['ids'][0])):
                doc_id = results['ids'][0][i]
                content = results['documents'][0][i]
                metadata = results['metadatas'][0][i]
                distance = results['distances'][0][i] if 'distances' in results and results['distances'] else None
                
                # Calcular similitud (1 - distancia normalizada)
                similarity = 1.0 - (distance if distance is not None else 1.0)
                
                # Ajustar el umbral de similitud basado en la profundidad de recursión
                effective_similarity = max(0.2, min_similarity - (recursion_depth * 0.1))
                
                if similarity >= effective_similarity:
                    print(f"📄 Documento encontrado - ID: {doc_id[:8]}..., Similitud: {similarity:.2f}")
                    
                    cleaned_content = clean_document_content(content, metadata)
                    
                    # Umbral más bajo para contenido en búsquedas recursivas
                    min_words = 5 if recursion_depth > 0 else 10
                    if len(cleaned_content.split()) > min_words:
                        relevant_docs.append(
                            Document(
                                doc_id=doc_id,
                                content=cleaned_content,
                                metadata=metadata
                            )
                        )
                    else:
                        print(f"  ⚠️ Contenido insuficiente después de limpieza")
                else:
                    print(f"  ⚠️ Documento descartado - Similitud baja: {similarity:.2f} < {effective_similarity:.2f}")
        
        # Si no hay documentos relevantes y aún podemos profundizar
        if not relevant_docs and recursion_depth < MAX_RECURSION_DEPTH:
            print(f"⚠️ No se encontraron documentos relevantes. Ampliando búsqueda...")
            return get_documents(
                chatbot_id, 
                question, 
                min_similarity=max(0.2, min_similarity - 0.2),  # Reducir umbral
                recursion_depth=recursion_depth + 1
            )
        
        # Si llegamos aquí sin documentos, devolver los más cercanos encontrados
        if not relevant_docs and results and 'documents' in results and results['documents'][0]:
            print("⚠️ No se encontraron documentos suficientemente relevantes. Usando los más cercanos...")
            # Tomar los 2 documentos con mayor similitud
            for i in range(min(2, len(results['ids'][0]))):
                doc_id = results['ids'][0][i]
                content = results['documents'][0][i]
                metadata = results['metadatas'][0][i]
                distance = results['distances'][0][i] if 'distances' in results and results['distances'] else None
                similarity = 1.0 - (distance if distance is not None else 1.0)
                
                cleaned_content = clean_document_content(content, metadata)
                if cleaned_content.strip():
                    relevant_docs.append(
                        Document(
                            doc_id=doc_id,
                            content=cleaned_content,
                            metadata=metadata
                        )
                    )
        
        print(f"✅ Se encontraron {len(relevant_docs)} fragmentos relevantes")
        return relevant_docs
        
    except Exception as e:
        print(f"❌ Error en get_documents: {str(e)}")
        import traceback
        traceback.print_exc()
        return []

def clean_document_content(content, metadata):
    """
    Limpia el contenido del documento eliminando ruido pero manteniendo la información relevante.
    Versión optimizada para CVs y documentos profesionales.
    """
    if not content or not isinstance(content, str):
        return ""
    
    # Lista reducida de frases de ruido específicas para CVs
    noise_phrases = [
        'Página', 'de', 'Página \d+', '\b\d{1,2}\s+de\s+\d{1,2}\b',
        'Copyright', 'Derechos reservados', 'Todos los derechos reservados',
        'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
        'Actual', 'Presente', '•', '·', '▪', '●', '○', '■', '□', '▢', '▣', '▤', '▥', '▦', '▧', '▨', '▩', '▪', '▫', '▬', '◊', '○', '◌', '◘', '◙', '☺', '☻', '♥', '♦', '♣', '♠', '•', '◘', '◙', '♂', '♀', '♪', '♫', '☼', '►', '◄', '↕', '‼', '¶', '§', '▬', '↨', '↑', '↓', '→', '←', '∟', '↔', '▲', '▼', ' ', '\t', '\n', '\r', '\f', '\v', '\u2028', '\u2029'
    ]
    
    # Expresiones regulares para detectar patrones comunes de ruido
    email_regex = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
    url_regex = r'https?:\/\/(?:www\.)?[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+[^\s]*'
    phone_regex = r'\+?\d{1,4}?[-.\s]?\(?\d{1,3}?\)?[-.\s]?\d{1,4}[-.\s]?\d{1,4}[-.\s]?\d{1,9}'
    
    # Primero, normalizamos los saltos de línea y espacios
    cleaned_content = ' '.join(content.split())
    
    # Eliminamos correos electrónicos, URLs y teléfonos (si es necesario)
    # cleaned_content = re.sub(email_regex, '', cleaned_content)
    # cleaned_content = re.sub(url_regex, '', cleaned_content)
    # cleaned_content = re.sub(phone_regex, '', cleaned_content)
    
    # Eliminamos caracteres especiales problemáticos
    cleaned_content = re.sub(r'[\x00-\x1F\x7F-\x9F]', ' ', cleaned_content)
    
    # Eliminamos espacios múltiples
    cleaned_content = re.sub(r'\s+', ' ', cleaned_content).strip()
    
    # Dividimos en oraciones para un mejor manejo
    sentences = re.split(r'(?<=\w[.!?])\s+', cleaned_content)
    
    # Filtramos oraciones que son solo ruido
    cleaned_sentences = []
    for sentence in sentences:
        sentence = sentence.strip()
        if not sentence:
            continue
            
        # Verificamos si la oración es solo ruido
        is_noise = (
            len(sentence) < 10 and 
            (sentence.isdigit() or 
             all(word.lower() in [p.lower() for p in noise_phrases] 
                 for word in sentence.split() if len(word) > 2))
        )
        
        if not is_noise:
            cleaned_sentences.append(sentence)
    
    # Unimos las oraciones limpias
    cleaned_content = ' '.join(cleaned_sentences)
    
    return cleaned_content