# Validación del primer prototipo

## Navegación comunitaria · 12 de diciembre de 2026

La suite completa pasó con 124 pruebas. JavaScript validado con Node. En Chromium
con datos ficticios y una base temporal se comprobaron 15 vistas públicas a 320,
390 y 1280 px, sin desbordamiento horizontal ni errores de JavaScript. Se envió
una opinión sin cuenta, se moderó y se comprobó el enlace al resultado. Se tomó
una tarea desde la lista filtrada, se retomó en Inicio y se entregó para revisión.

A 360 px se probó comentar una sección y proponer una tarea como invitado, así
como consultar cuenta, moderación, administración, planeación, mesa e hilo con
permisos. En el hilo se preparó una ficha manual, se aprobó y se registró un
cierre sin edición con confirmación expresa. Estos ensayos no sustituyen la
evaluación con personas prevista en [la hoja de ruta](ROADMAP.md).

## Revisión y mejoras del 26 de septiembre de 2026

Recorrido con Chromium a 1440 px y 390 px de 22 rutas públicas del sitio publicado: sin
errores de JavaScript ni desbordamiento horizontal. Se detectaron y corrigieron:

- **Comentarios invitados en Trabajo, Actividades, Convocatorias y Rolitas.** El servidor
  ya los aceptaba, pero `community/_comments.html` solo ofrecía «Inicia sesión». Ahora
  muestra «Comentar sin cuenta» con moderación previa.
- **Arranque paralelo de workers.** `test_parallel_startup_serializes_schema_migrations`
  fallaba de forma intermitente; una prueba de estrés reprodujo 13 fallos en 150
  arranques por `database is locked` al activar WAL. `connect()` reintenta ese cambio con
  espera acotada; después, 0 fallos en 150 arranques.
- Fechas en hora de Monterrey (filtros `hora` y `fecha`) en lugar de UTC.
- Portada con el problema, tres primeros pasos, indicadores de actividad, documentos
  esenciales destacados y el bot de rutas; `/miembros` con una sola lista; menú
  «Pregúntale» y textos de IA sin jerga interna.

La suite completa quedó en 67 pruebas aprobadas. Una vista previa local con copia de la
base confirmó las rutas modificadas antes de publicar.

## Evolución del 21 de septiembre de 2026

La suite completa pasó 57 pruebas. Después del ajuste de visibilidad de convocatorias
programadas, también pasaron las 22 pruebas de operación y asistente/mejoras. Se
probaron asignaciones concurrentes, aceptación y cierre únicos, permisos, privacidad
de invitados, contactos, reintentos y paginación de GitHub, y conservación del
historial de preguntas resueltas.

Chromium a 390 × 844 comprobó las nuevas rutas públicas y las vistas privadas sin
errores de JavaScript ni desbordamiento horizontal. La tarjeta de planeación más
alta midió 700 px. Una consulta ficticia con Luna high devolvió una respuesta con
referencias reales de LABNL y GitHub. La importación documental se ensayó en una
base temporal, incluidas versiones, anclas e idempotencia.

La verificación de publicación no encontró bases, audios, respuestas privadas ni
patrones conocidos de credenciales entre los cambios. Estos resultados no equivalen
a ratificar documentos ni a completar investigación, licencias o decisiones futuras.

## Primera versión

13 de septiembre de 2026. Se probaron escenarios con cuentas y mensajes ficticios en bases temporales, separadas de producción.

- 15 pruebas automatizadas: lectura pública, autenticación y rotación de sesiones, cambio de contraseña, CSRF y Origin, límites de acceso, roles y último administrador general, anclas/versiones, obsolescencia de fichas, archivo/reapertura, edición vinculada, sanitización y escape, cola de IA, fallos del proveedor y conservación de revisiones humanas.
- Navegador Chromium: ingreso y cambio de clave provisional, selección de fragmento, creación de hilo, comentario, ficha humana, aprobación, propuesta de cierre y archivo con consenso.
- Lectura móvil a 390 px sin desbordamiento de página en inicio, documento, hilo y administración.
- axe-core: comprobación de inicio, documento, cuenta, lista de discusiones, hilo, revisión, comunidad y administración. Se corrigió el contraste del encabezado del resumen y se volvió a comprobar esa pantalla.
- Verificación de resaltado persistente de un fragmento conservado y acceso al historial de fichas.
- Resumen real mediante Luna high con la sesión local: ficha JSON válida y diferencia de posturas preservada. Consumidor real probado sobre un hilo ficticio: almacena borrador, no aprueba y mantiene abierto el hilo.
- Auditoría de dependencias fijadas con pip-audit: sin vulnerabilidades conocidas reportadas en la consulta.
- Revisión previa de archivos Git: sin base de datos, registros, accesos reales ni patrones conocidos de credenciales. Las contraseñas provisionales quedaron fuera del repositorio.

Estas comprobaciones no equivalen a una auditoría completa ni a validación de la gobernanza de la comunidad. Las funciones futuras indicadas en ROADMAP.md no están implementadas.

## Verificación después de publicar

El prototipo quedó activo en https://plsmty.bespokem.mx/. Se verificaron las rutas públicas, rechazo de administración anónima y rutas de datos inexistentes. Se comprobó el ingreso real del administrador general con su contraseña provisional y el cierre de sesión; no se cambiaron claves ni se crearon mensajes de ensayo en producción. Las nueve cuentas conservan cambio de clave obligatorio. La CI de GitHub terminó correctamente.

## Archivo público de Proton

Se añadieron pruebas para el índice allowlisted, exclusión por ruta y contenido sensible, documentos nativos, cambios de versión y desactivación sin borrado. El conjunto completo quedó en 18 pruebas automatizadas.

En una base temporal se indexó el espejo real: 53 carpetas contando la raíz, 236 archivos descargables y 10 documentos nativos de Proton. Se excluyó un único archivo oculto; la carpeta de promotores nunca entró en el conjunto permitido. Se probaron navegación, búsqueda, previsualización de texto, acceso convencional a un documento nativo, conversación sobre carpeta, aparición en el historial global y cierre sin edición del archivo.

Chromium no encontró errores de ejecución ni desbordamiento a 390 px en la raíz del archivo, una carpeta, un archivo textual, un documento nativo y una discusión. axe-core no reportó incidencias WCAG A/AA después de hacer enfocable la región desplazable de texto. La auditoría de dependencias volvió a reportar que no conoce vulnerabilidades en las versiones fijadas.
