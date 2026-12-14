# CareLog · Historial de prompts

Prompts usados en el proyecto entre el 12 de noviembre y el 14 de diciembre de 2026, tomados de las conversaciones con Claude Code. Están **redactados de nuevo**, de forma completa y ordenada: no son el texto literal. Los mensajes cortos de seguimiento se unieron al prompt al que pertenecen. Van agrupados por tema y, dentro de cada tema, en orden aproximado.

## Planificación y reparto de tareas

1. Lee el plan de trabajo del backend, el reparto de archivos por issue y las reglas generales del proyecto (NestJS, Prisma, PostgreSQL y Vitest). Crea los archivos que se indican respetando la estructura por módulos, sin hacer commit todavía.
2. Lee el plan de trabajo por integrante para terminar el backend. Antes de tocar código, presenta el plan de lo que le corresponde a Jeffry, haciendo primero las correcciones que pide el documento y después sus funcionalidades.
3. Actualiza `grupo1-develop`, haz primero las correcciones puntuales y luego las tareas de Jeffry. Si el equipo sigue trabajando en los endpoints, genera un pull request para que se revise.
4. Lee el plan actualizado de tareas del backend, explica con palabras sencillas qué contiene y qué le toca hacer exactamente a Jeffry.
5. Actualiza la rama con `grupo1-develop` y revisa qué partes de Rigo y Steve ya están integradas, rama por rama. Con eso, indica qué tareas de Jeffry ya se pueden empezar y cuáles siguen bloqueadas.
6. Vuelve a revisar si ya está todo lo necesario para las tareas de Jeffry y di qué falta. Haz todo lo que se pueda avanzar y deja pendiente lo que dependa de Rigo hasta que lo confirme.
7. Dame un resumen de lo que hiciste, de lo que falta y de si las tareas quedaron completas según las instrucciones.

## Backend: pagos, disputas y liquidación

8. Crea la rama `grupo1-pagos-compensacion` desde `grupo1-develop` actualizado. Documenta el contrato de pagos con las operaciones de reserva y cancelación que expone `PagosService`, para que los demás módulos sepan cómo usarlo.
9. Implementa las claves de idempotencia y la compensación de pagos, de modo que una reserva que falle después de autorizar el cobro libere los fondos. Agrega las variables necesarias a `.env.example`, compila y ejecuta las pruebas.
10. Revisa la condición de carrera que reportó Rigo en `reservarYAsignar`: cuando dos cuidadores reclaman el mismo turno a la vez, el que pierde puede tomar como propia la autorización del ganador y liberar su pago. Confirma si ocurre, corrígelo y agrega una prueba que falle con el código anterior.
11. Implementa el cierre de disputas y la liquidación sobre el flujo ya integrado: reparto de los fondos retenidos, asientos en el libro mayor, comisión del 10 % y liquidación 24 horas después de la salida.
12. Envía notificaciones internas cuando se abra o resuelva una disputa, cuando se liquide un turno y cuando se asigne o cancele, y crea las rutas para listarlas y marcarlas como leídas.
13. Aplica los puntos pendientes del flujo de check-in, check-out y cola: deja vacío el secreto del QR en el ejemplo, haz que el check-in repetido no falle y que la cola reintente los trabajos de IA. Confirma que con el QR es suficiente para verificar.

## Pruebas del backend y Swagger

14. ¿Probaste los cambios en Swagger? Usa Playwright para abrir la documentación y recorrer las rutas como lo haría una persona.
15. Levanta la base con Docker, usa la IA simulada y haz el recorrido completo: registro, publicación, reclamo, check-in, check-out, revisión y liquidación.
16. Haz las pruebas en Swagger de todo lo implementado y, si pasan, crea el pull request hacia `grupo1-develop`.
17. Explica en detalle las dos pruebas que fallan y que pertenecen a la parte de Rigo, y redacta un mensaje que pueda enviarle para que las corrija.
18. Genera un archivo Markdown con los comandos para probar en Swagger. Incluye cada ruta creada para las tareas de Jeffry, el JSON completo que hay que escribir, quién la usa y la respuesta esperada.

## Git y pull requests

19. Haz el commit de los cambios sin ponerte como coautor y súbelo a la misma rama.
20. Las funcionalidades deben quedar en su propia rama, no directamente en `grupo1-develop`. Abre siempre un pull request de la rama hacia `grupo1-develop` para que quede documentado.
21. Dime qué archivos debo compartir con Rigo y abre el pull request que corresponde a su revisión.
22. Haz el merge del pull request cuando confirmes que las pruebas pasaron.
23. Sube todo lo que hizo Jeffry. Si ya existen los pull requests, únelos; si no, créalos y únelos a `develop` o `grupo1-develop` según el repositorio.
24. Haz commit y push en una rama nueva en ambos repositorios, crea la tarea que corresponda y deja preparado el inicio de la fase 4.
25. Haz commit de lo trabajado, abre los pull requests y únelos a sus ramas: `develop` en el frontend y `grupo1-develop` en el backend. Crea las tareas que correspondan.

## Entorno y base de datos

26. Con Docker levantado y la base que ya existe en el proyecto, crea el archivo `.env` con las variables necesarias, sin crear contenedores nuevos.
27. Actualiza mi archivo `.env` con las variables que se agregaron, sin borrar mis valores.
28. Actualiza el frontend y el backend en los dos repositorios, y actualiza los contenedores de Docker.
29. Cambia la contraseña de la base de datos para que coincida, aplica las migraciones y levanta Docker para revisar qué falta.
30. Cambia mi `DATABASE_URL` para usar la base de Docker.

## Frontend: planificación e issues

31. Crea la base del proyecto de frontend con Vite en la carpeta `Grupo-1-CareLog-Frontend`.
32. Revisa la especificación de lógica de negocio y propón el reparto de tareas para construir el frontend con Vite, escritas como issues de GitHub.
33. Revisa la plantilla HTML de referencia y, a partir de ella, crea la lista de tareas para construir las pantallas del frontend.
34. Reparte el trabajo para que Jeffry cree las pantallas, Steve las conecte a la API y Rigo las revise. Que sean seis tareas por persona, bien descritas y en secuencia, para que nadie dependa de otro mientras trabaja.
35. Crea los issues en el repositorio del frontend, asígnalos a cada integrante y agrégales puntos y etiquetas.
36. Revisa los issues antiguos del repositorio, ciérralos indicando en cuál de las tareas nuevas se atiende cada uno y agrega como tarea nueva lo que no esté cubierto.
37. Crea la rama `develop`, sube la plantilla y empieza las tareas de Jeffry. Haz una rama por tarea, vincúlala con `develop` y asigna el issue al proyecto del equipo.

## Frontend: revisión y mejoras

38. Revisa la carpeta del frontend y propón una lista de tareas posibles a partir de lo que ya está construido.
39. Según la lógica de negocio, explica si el cliente paga manualmente con la tarjeta seleccionada o si el cobro se hace de forma automática.
40. Revisa en la base de datos y en la especificación si el cliente puede crear tareas de cuidado propias o si solo existen las definidas.
41. En el turno nuevo, permite elegir la fecha en un calendario completo y la hora que sea, no solo opciones fijas.
42. Distribuye en seis tareas para Rigo estas mejoras: quitar el selector de rol del menú, dejar solo texto en lugar de voz, agregar cámara para escanear, usar Google Maps con ubicación, modales de pagos y perfil.
43. Haz más descriptivas esas tareas, indicando en cada una qué se debe hacer, en qué archivos y cuándo se considera terminada.
44. Agrega las seis tareas de Rigo al documento de distribución, renombra las revisiones como V1 a V6 y crea los issues R1 a R6 en GitHub. Muestra los montos en lempiras.

## Frontend: diseño y pantallas

45. Corrige los botones que quedan fuera de su tarjeta y haz que los botones del QR sigan el mismo estilo del resto de la página.
46. Rediseña la parte de tareas del turno en curso, que antes se veía mejor, y haz que el botón de reportar incidente sea rojo y llamativo para que no pase desapercibido.
47. Edita la agenda para poder ver las semanas siguientes y también una vista del mes completo.
48. En "Turnos en curso" muestra una lista, y al entrar en un turno abre la pantalla con el QR y sus tareas.
49. Muestra la hora de cada turno en la pantalla del turno.
50. Permite registrar a más personas a las que se les pueden crear turnos de cuidado, por ejemplo mamá o papá.

## Mapa y ubicación

51. Coloca las ubicaciones de los clientes en la zona 15°33'45.8"N 88°01'23.4"W y actualiza en el mapa los turnos ya creados.
52. Usa SerpApi para el mapa. Si hay una opción más adecuada, recomiéndala y aplícala.
53. Permite que el familiar seleccione en el mapa la ubicación donde se hará el turno nuevo.
54. Al obtener la ubicación GPS, ofrece abrir la dirección del turno en Google Maps.

## Conexión entre frontend y backend

55. Revisa qué partes del frontend no están conectadas y qué habría que crear en el backend.
56. Elabora el plan para conectar lo que falta, indicando los endpoints que hay que crear.
57. La agencia debe ver todos los turnos, con cuidador asignado o sin él. Aclara cómo se reclama un turno cuando queda poco tiempo, conecta lo que no esté conectado y pruébalo.
58. Indica qué flujos siguen sin conectar.
59. Conecta todo lo pendiente y corrige el documento de estado, dejando fuera por ahora la clave de OpenAI y el mapa.
60. Quita los avisos por correo y resuelve los detalles pendientes basándote en lo que dice la especificación.

## QR, check-in y turno en curso

61. No me deja abrir la cámara para escanear el QR y no veo que el familiar lo genere. Corrige el escaneo y la generación.
62. No puedo descargar el QR ni usar el token al pegarlo, tampoco cuando lo crea un familiar. Revisa el flujo completo.
63. No me deja entrar al turno porque el QR no se lee bien, y los turnos no cambian de estado cuando están en curso o terminados. Corrígelo.
64. Verifica que el sistema detecte cuando un turno ya está activo y muestre que estoy trabajando en él.

## Pagos en el frontend

65. Explica cómo funciona el flujo de pagos y si se le cobra automáticamente al cliente.
66. Mejora la tarjeta de pago para que el cliente ingrese el código y la fecha de vencimiento, se explique cómo funciona y quede cerrado el cobro.
67. Prueba el retiro de ganancias y el flujo completo, adelantando un turno de prueba si hace falta.

## Inteligencia artificial

68. La nota dice que la IA todavía no la procesa y no se puede revisar. Explica por qué pasa y cómo funciona.
69. Dime qué tengo que configurar para conectar la IA y qué significa el saldo de la cuenta.
70. Recomienda una IA gratuita que se pueda usar por API, ya que no quiero pagar por el modelo.
71. Ya puse la clave: verifica que las notas se procesen. Cambia al modelo Gemini Flash indicado y reintenta la nota que falló.
72. Extiende el tiempo de espera para que la IA pueda analizar y responder.

## Datos de prueba y pruebas de extremo a extremo

73. Crea turnos con horarios cercanos a la hora actual, en la ubicación 15.533811, -88.031871 y con nombres realistas, para poder probar.
74. Dame las credenciales de los usuarios de prueba para ingresar.
75. Actualiza los datos de ejemplo (seed) para que el sistema quede operativo. Antes del pull request, explica por qué se omitieron 26 pruebas.
76. Prueba todo el ciclo de principio a fin, incluida la revisión con IA.

## Documentación

77. Actualiza el README del proyecto con los cambios realizados.
78. Revisa las tareas pendientes y crea la documentación en Markdown: los dos manuales de usuario y el manual técnico.
79. Corrige los dos pendientes: el primer turno del seed deja de poder reclamarse 15 minutos después de sembrar, y la agencia no puede aprobar a mano una nota cuya revisión con IA falló.
80. Crea un historial de los prompts usados en el proyecto, numerado y agrupado por tema, en un archivo Markdown.
