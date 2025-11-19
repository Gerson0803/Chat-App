import os
from openai import OpenAI

def clean_response(text):
    """Limpia la respuesta del modelo"""
    # Eliminar frases genéricas no informativas
    generic_phrases = [
        "basándome en la información proporcionada",
        "según el documento",
        "de acuerdo al contexto",
        "basado en los datos"
    ]
    
    for phrase in generic_phrases:
        text = text.replace(phrase, '')
    
    # Eliminar espacios en blanco adicionales
    text = ' '.join(text.split())
    return text

def query_llm(question, relevant_documents, chat_history=None):
    """
    Consulta al modelo de lenguaje con el contexto y el historial de chat.
    
    Args:
        question (str): La pregunta del usuario
        relevant_documents (list): Lista de documentos relevantes (objetos Document)
        chat_history (list, optional): Historial de la conversación. Defaults to None.
    
    Returns:
        str: La respuesta del asistente
    """
    client = OpenAI(api_key=os.getenv("OPEN_AI_API_KEY"))
    
    try:
        # Validar documentos relevantes
        if not relevant_documents or not any(doc.content.strip() for doc in relevant_documents):
            print("⚠️ No se encontró contenido en los documentos relevantes")
            return "No encontré información relevante en el documento para responder a tu pregunta."
        
        # Construir el contexto a partir de los documentos
        context_parts = []
        for i, doc in enumerate(relevant_documents, 1):
            if doc.content.strip():
                content = doc.content.strip()
                # Solo agregar contenido relevante
                if len(content.split()) > 10:  # Al menos 10 palabras
                    context_parts.append(f"--- FRAGMENTO {i} (Página {doc.metadata.get('page_number', '?')}) ---\n{content}")
        
        if not context_parts:
            return "No encontré información relevante en el documento para responder a tu pregunta."
            
        context = '\n\n'.join(context_parts)
        
        # Imprimir el contexto para depuración
        print(f"\n📄 Contexto extraído (primeros 500 caracteres):\n{context[:500]}...")
        
        # Determinar el tipo de pregunta
        is_analytical = any(phrase in question.lower() for phrase in [
            'qué otra', 'qué más', 'recomendarías', 'se podría agregar',
            'qué opinas', 'cuál sería', 'cómo mejorar', 'sugerencias',
            'recomendaciones', 'qué falta', 'qué incluir'
        ])
        
        is_summary = any(phrase in question.lower() for phrase in [
            'de qué trata', 'resumen', 'sobre qué', 'habla el documento',
            'qué contiene', 'cuál es el contenido', 'principal', 'temas principales'
        ])
        
        # Construir el prompt del sistema con instrucciones detalladas
        system_prompt = """
        Eres un asistente especializado en analizar documentos y currículums. Sigue estas pautas:
        
        DIRECTRICES DE RESPUESTA:
        1. Para preguntas generales (ej: "¿de qué trata?"):
           - Proporciona un resumen estructurado
           - Destaca áreas clave como experiencia, habilidades y educación
           - Usa viñetas para mejor legibilidad
        
        2. Para preguntas analíticas (ej: "¿qué habilidades podría mejorar?"):
           - Analiza las habilidades existentes
           - Sugiere mejoras específicas y relevantes
           - Proporciona ejemplos concretos
           
        3. Para preguntas técnicas (ej: "¿qué sabe de Python?"):
           - Menciona las tecnologías específicas
           - Proporciona ejemplos de uso
           - Sugiere herramientas complementarias
           
        4. Reglas generales:
           - Sé conciso pero informativo
           - Usa lenguaje natural y amigable
           - Si no hay suficiente información, indícalo claramente
           - Mantén la coherencia con el contexto proporcionado
           - Responde en el mismo idioma de la pregunta
        """
        
        # Determinar el tipo de pregunta con más detalle
        question_type = "general"
        if is_analytical:
            question_type = "analítica"
        elif is_summary:
            question_type = "resumen"
        elif any(term in question.lower() for term in ['cómo', 'cuales son', 'recomiéndame', 'sugerir']):
            question_type = "recomendación"
            
        # Construir el prompt con el contexto y la pregunta
        prompt = f"""
        CONTEXTO DEL DOCUMENTO:
        {context}
        
        PREGUNTA: {question}
        TIPO DE PREGUNTA: {question_type.upper()}
        
        INSTRUCCIONES DETALLADAS:
        """
        
        if question_type == "analítica":
            prompt += """
            - Analiza las habilidades y experiencia mencionadas
            - Proporciona un análisis detallado y estructurado
            - Incluye ejemplos específicos del contexto
            - Si es relevante, sugiere mejoras o áreas de crecimiento
            - Usa viñetas para organizar la información
            """
        elif question_type == "resumen":
            prompt += """
            - Proporciona un resumen completo pero conciso
            - Estructura la respuesta en secciones claras
            - Destaca la información más relevante primero
            - Incluye detalles específicos del contexto
            - Usa formato de lista para mejor legibilidad
            """
        elif question_type == "recomendación":
            prompt += """
            - Analiza las tecnologías y habilidades existentes
            - Recomienda herramientas o habilidades complementarias
            - Proporciona una breve explicación para cada recomendación
          
        - Si se pide una comparación, analiza pros y contras
            - Usa un tono sugerente y útil
            """
        else:  # general
            prompt += """
            - Responde de manera directa y clara
            - Incluye detalles específicos del contexto cuando sea posible
            - Si la pregunta es muy amplia, pide aclaraciones
            - Usa un tono profesional pero amigable
            - Proporciona ejemplos cuando sea relevante
            """
            
        prompt += "\n\nRESPUESTA (sé conciso, preciso y útil):"
        
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": prompt}
        ]
        
        print(f"\n💬 Pregunta: {question}")
        
        # Realizar la llamada a la API de OpenAI
        try:
            response = client.chat.completions.create(
                model="gpt-3.5-turbo-16k",  # Usar el modelo de mayor contexto
                messages=messages,
                temperature=0.1,  # Baja temperatura para respuestas más precisas
                max_tokens=500,   # Suficiente para respuestas detalladas
                top_p=0.9,        # Un poco más de creatividad para resúmenes
                frequency_penalty=0.5,  # Para evitar repeticiones
                presence_penalty=0.5    # Para mantener la coherencia
            )
            
            # Extraer y limpiar la respuesta
            answer = response.choices[0].message.content.strip()
            
            # Verificar si la respuesta es demasiado genérica o inventada
            generic_phrases = [
                "no tengo suficiente información",
                "no puedo responder",
                "no está en el contexto",
                "no se menciona",
                "no hay información",
                "el documento no especifica",
                "no se proporciona",
                "no se indica",
                "no tengo acceso",
                "no puedo determinar"
            ]
            
            # Verificar si la respuesta es muy corta o contiene frases genéricas
            is_too_short = len(answer.split()) < 5
            is_generic = any(phrase in answer.lower() for phrase in generic_phrases)
            
            if is_generic or is_too_short:
                print(f"⚠️ Respuesta genérica o muy corta detectada: {answer}")
                
                # Manejar preguntas analíticas
                if any(q in question.lower() for q in ['qué otra', 'qué más', 'recomendarías', 'se podría agregar']):
                    print("🔍 Detectada pregunta analítica, generando recomendaciones...")
                    analysis_prompt = f"""
                    Basándote en el siguiente perfil profesional, analiza las herramientas y habilidades mencionadas 
                    y proporciona sugerencias de herramientas o habilidades complementarias que podrían ser útiles.
                    
                    PERFIL:
                    {context}
                    
                    ANÁLISIS (sé específico y justifica tus sugerencias):
                    """
                    
                    print("🔍 Detectada pregunta general, generando resumen...")
                    summary_prompt = f"""
                    Proporciona un resumen profesional del siguiente perfil. Incluye:
                    1. Áreas de especialización
                    2. Habilidades técnicas destacadas
                    3. Experiencia relevante
                    4. Educación y certificaciones
                    
                    PERFIL:
                    {context}
                    
                    RESUMEN (estructurado y conciso):
                    """
                    
                    try:
                        summary_response = client.chat.completions.create(
                            model="gpt-3.5-turbo-16k",
                            messages=[
                                {"role": "system", "content": "Eres un experto en resumir perfiles profesionales de manera clara y profesional."},
                                {"role": "user", "content": summary_prompt}
                            ],
                            temperature=0.3,
                            max_tokens=500
                        )
                        
                        summary = summary_response.choices[0].message.content.strip()
                        if len(summary.split()) > 15:  # Asegurarse de que el resumen sea sustancial
                            return summary
                    except Exception as e:
                        print(f"❌ Error al generar resumen: {str(e)}")
                
                return "No encontré información relevante en el documento para responder a tu pregunta."
                
        except Exception as e:
            print(f"❌ Error en la generación de respuesta: {str(e)}")
            import traceback
            traceback.print_exc()
            return "Ocurrió un error al procesar tu solicitud. Por favor, inténtalo de nuevo más tarde."
            
        # Si la respuesta parece ser una suposición, mejor no decir nada
        if any(phrase in answer.lower() for phrase in [
            "parece",
            "probablemente",
            "posiblemente",
            "podría ser",
            "tal vez",
            "quizás"
        ]):
            return "No encontré información clara sobre esto en el documento."
            
        print(f"\n🤖 Respuesta generada: {answer[:200]}..." if len(answer) > 200 else f"\n🤖 Respuesta generada: {answer}")
        return answer
            
    except Exception as e:
        print(f"❌ Error en query_llm: {str(e)}")
        import traceback
        traceback.print_exc()
        return "Ocurrió un error al procesar tu pregunta."