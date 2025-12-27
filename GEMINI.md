# Integración Avanzada con Modelos Gemini

Este documento describe las clases y funciones principales para una interacción robusta y flexible con los modelos de IA de Gemini. Cubre desde llamadas directas a la API hasta integraciones complejas en un ecosistema de LLMs, incluyendo configuración para proveedores de terceros como OpenRouter.

## `GeminiModel` (Clase de Interacción Directa)

La clase `GeminiModel` es una envoltura (wrapper) de alto nivel diseñada para simplificar y robustecer las llamadas a la API de Gemini.

### Características Principales:

-   **Configuración Flexible:** A través de su constructor, permite definir `model_name`, `temperature`, `distribute_requests` para balanceo de carga entre regiones, y un `cache_name` para la caché de respuestas.
-   **Reintentos Automáticos:** Utiliza un decorador (`@retry`) para reintentar automáticamente las llamadas a la API que fallen por errores transitorios (ej. `502 Bad Gateway`), mejorando significativamente la fiabilidad.
-   **Llamadas Concurrentes:** Incluye un método `call_parallel` que emplea un `ThreadPoolExecutor` para realizar múltiples llamadas a la API de forma concurrente, procesando lotes de prompts de manera eficiente.
-   **Procesamiento de Salida:** Admite una `parser_func` para transformar la respuesta cruda del modelo a un formato deseado.

### Ejemplo de Implementación:

```python
# Ejemplo conceptual de la clase
from concurrent.futures import ThreadPoolExecutor
from google.api_core.retry import Retry

class GeminiModel:
    def __init__(self, model_name: str, temperature: float = 0.5, distribute_requests: bool = False, cache_name: str = None, **kwargs):
        self.model_name = model_name
        self.temperature = temperature
        # ... más inicializaciones ...

    @Retry()
    def call(self, prompt: str) -> str:
        # Lógica para llamar a la API de Gemini
        # ...
        return response

    def call_parallel(self, prompts: list[str]) -> list[str]:
        with ThreadPoolExecutor() as executor:
            results = list(executor.map(self.call, prompts))
        return results

# Uso
model = GeminiModel(model_name="gemini-1.5-flash-001")
response = model.call("Describe la computación cuántica en 50 palabras.")
print(response)
```

## `Gemini` (Clase de Integración en Framework LLM)

La clase `Gemini` extiende una `BaseLlm` para una integración profunda y estandarizada dentro de un framework de Modelos de Lenguaje Grandes.

-   **Generación Asíncrona y Streaming:** Su método `generate_content_async` no solo es asíncrono, sino que también soporta *streaming* de respuestas. Esto permite procesar los tokens a medida que son generados por el modelo, ideal para aplicaciones interactivas.
-   **Gestión de Clientes API:** Administra automáticamente el `api_client`, inyectando encabezados de seguimiento (`tracking headers`) y asegurando la versión correcta de la API para cada llamada.
-   **Preprocesamiento de Solicitudes:** Realiza ajustes en el objeto de la solicitud (`_preprocess_request`) para garantizar la compatibilidad con la API de Gemini, como la eliminación de campos no soportados (`labels`, `display_name`) en ciertos contextos.
-   **Soporte Multi-Backend:** Puede configurarse para apuntar a diferentes backends de API, incluyendo la API nativa de Google y endpoints de terceros.

## Configuración para Endpoints de Terceros (OpenRouter)

Es posible utilizar los modelos de Gemini a través de servicios intermediarios como OpenRouter. Esto se logra mediante una función de configuración que prepara los parámetros necesarios.

-   **Función `setup_gemini_config`:** Esta utilidad construye un diccionario de configuración que el `Gemini` LLM puede utilizar.
-   **Parámetros Clave:**
    -   `provider`: Se debe establecer en `"openai"`, ya que OpenRouter expone una API compatible con OpenAI.
    -   `model_name`: El nombre del modelo específico en OpenRouter (ej. `"google/gemini-flash-1.5"`).
    -   `openai_endpoint_url`: La URL base de la API de OpenRouter (ej. `"https://openrouter.ai/api/v1"`).
    -   `api_key`: Tu clave de API de OpenRouter.

### Ejemplo de Configuración:

```python
def setup_gemini_config(api_key: str) -> dict:
    """Prepara la configuración para usar un modelo Gemini a través de OpenRouter."""
    return {
        "provider": "openai",
        "model_name": "google/gemini-flash-1.5",
        "openai_endpoint_url": "https://openrouter.ai/api/v1",
        "api_key": api_key,
        "temperature": 0.5,
        "top_p": 1.0,
        "max_output_tokens": 8192,
    }

# Uso con una función factory
# gemini_llm = gemini_llm_factory(**setup_gemini_config("TU_API_KEY"))
```

## Conversión de Esquemas

La integración incluye funciones de utilidad para la conversión entre los formatos de esquema de Gemini y el estándar JSON Schema.

-   `gemini_to_json_schema(gemini_schema: Schema) -> Dict[str, Any]`: Convierte un objeto `Schema` de Gemini a su representación en un diccionario JSON Schema. Esto es crucial para exponer las capacidades de una herramienta (tool) o función del modelo a sistemas externos que operan con JSON Schema.

-   `_to_gemini_schema(openapi_schema: dict[str, Any]) -> Schema`: Realiza la operación inversa, convirtiendo un diccionario de esquema OpenAPI (compatible con JSON Schema) a un objeto `Schema` de Gemini. Esto facilita la definición de herramientas que el modelo puede usar a partir de una especificación estándar.

Estas herramientas son fundamentales para construir aplicaciones robustas que aprovechan al máximo las capacidades de los modelos Gemini, asegurando fiabilidad, eficiencia y una correcta integración con otros sistemas.