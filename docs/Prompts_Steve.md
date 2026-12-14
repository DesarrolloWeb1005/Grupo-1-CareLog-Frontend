# Registro de prompts y uso de IA

**Proyecto:** Sistema de Matrícula  
**Propósito:** Documentar cómo utilicé la IA para trabajar con el repositorio, probar funcionalidades y ajustar los resultados a partir de lo que observé.

Este registro reúne solicitudes de mis conversaciones sobre Sistema de Matrícula, agrupadas por etapa del proyecto. Las citas numeradas son reformulaciones que preparé para dar contexto, delimitar la tarea e indicar qué quería verificar. Los fragmentos originales se identifican al final. Las referencias a capturas y archivos se describen cuando aportan contexto.

## 1. Actualizar la rama de desarrollo

> Estoy trabajando en el repositorio `sistema-matricula`. Actualiza la rama local `develop` con los cambios de `origin/develop`. Antes de hacerlo, revisa mi rama actual y si tengo cambios pendientes. Conserva mi trabajo local y confirma el commit al que quedó apuntando `develop`.

## 2. Avanzar con las tareas de Steve

> Lee la guía adjunta `tareas-semana-6-7.md` para identificar las tareas asignadas a Steve. Confirma que `develop` local esté sincronizada con `origin/develop`. Sigue el orden de la guía y trabaja cada issue en una rama propia, con su PR hacia `develop`. Indica qué pudiste probar y qué tareas tienen dependencias pendientes.

## 3. Distinguir las tareas asignadas de las ya integradas

> Resume las tareas que la guía asigna a Steve en las semanas 6 y 7, incluido cualquier pendiente anterior. Consulta GitHub y comprueba cuáles tienen un PR abierto, cuáles ya se integraron a `develop` y cuáles siguen pendientes. Incluye el número del issue y el enlace de cada PR.

## 4. Revisar que los cambios funcionen juntos

> Combina en una copia de prueba los cambios de las tareas de Steve. Compila el backend y el frontend, ejecuta las pruebas y comprueba que los flujos de matrícula, responsables, expedientes y reportes funcionen juntos. Si encuentras un problema, corrígelo en la rama correspondiente e indica cuáles verificaciones usaron datos simulados.

## 5. Preparar una revisión manual

> Compila la versión que reúne los cambios y, si el entorno lo permite, déjala funcionando en local con datos ficticios. Dame un recorrido por las pantallas afectadas. Para cada cambio, indica qué acción debo realizar, con qué dato de prueba y qué resultado debería observar.

## 6. Entrar a la aplicación local

> Ya tengo la aplicación local abierta. Indícame la URL de inicio de sesión y cómo entrar con la cuenta de prueba creada para esta revisión.

## 7. Preguntar qué datos son reales

> En la versión local que estoy probando, ¿qué pantallas consultan o guardan datos en PostgreSQL y cuáles todavía usan datos de ejemplo? Aclara si los cambios que haga desde la interfaz se conservan al recargar y dime cómo puedo comprobarlo.

## 8. Abrir automáticamente los resultados de búsqueda

> En **Buscar matrículas → Corregir responsable en una ficha**, al escribir un nombre y pulsar **Buscar**, abre automáticamente el desplegable con las coincidencias. Muestra nombre e identidad para distinguir personas con nombres iguales. Al elegir un estudiante, cierra la lista y carga sus responsables. Si la búsqueda queda vacía, informa que no hubo coincidencias.

## 9. Auditar el estado de `develop`

> Compara `develop` local con `origin/develop` y comprueba si los PR de Steve ya se integraron. Compila la versión remota y ejecuta las pruebas. Informa por separado qué se publicó, qué quedó en ramas o cambios locales y qué errores o funcionalidades pendientes encontraste.

## 10. Completar las exportaciones

> Implementa la descarga en Excel y PDF para los reportes de estudiantes y encargados. Los archivos deben incluir las filas que coincidan con los filtros, los encabezados y el total. Compara el trabajo local con `develop` y sube los cambios que aún no estén integrados.

## 11. Publicar los cambios juntos en una rama

> Crea una rama llamada `excel-pdf-cambios` desde `develop` actualizada. Reúne en ella las descargas de Excel y PDF y cualquier cambio local que todavía falte en `develop`. Comprueba que el XLSX se pueda abrir y que el PDF incluya encabezado y total, incluso con varias páginas. Sube la rama y abre un solo PR hacia `develop`.

## 12. Entender el tamaño del cambio

> Explícame brevemente por qué el PR de Excel y PDF muestra más de 1,600 líneas agregadas. Distingue las líneas de implementación de las que pnpm generó automáticamente en el archivo de dependencias.

## 13. Diagnosticar las exportaciones en local

> En la aplicación local que estoy probando, los botones de Excel y PDF no funcionan como esperaba. Revisa qué versión está sirviendo el puerto que tengo abierto, si incluye la rama `excel-pdf-cambios` y si el reporte tiene resultados. Si estoy usando una versión anterior, indícame la URL local donde puedo probar las descargas.

## 14. Preparar este registro para el maestro

> Prepara un archivo Markdown para que el maestro pueda revisar cómo usé la IA en este proyecto. Incluye los prompts visibles en orden cronológico, conserva su redacción original y acompaña cada uno con una versión mejorada que añada contexto, restricciones y un resultado verificable.

## Trabajo previo en el backend y revisión de seguridad

### 15. Implementar el inicio de sesión en el backend (#23)

> Revisa el módulo de autenticación del repositorio `j-tor/sistema-matricula`. Implementa el inicio de sesión verificando las contraseñas contra hashes bcrypt y emite un token que se pueda validar y revocar al cerrar sesión. Prueba el acceso válido, las credenciales incorrectas y la expiración. Trabaja en la issue #23 y dame los comandos de Git para que yo haga el commit.

### 16. Proteger las rutas y registrar quién modifica los datos (#24)

> Parte del login de la #23 y protege las rutas de negocio en NestJS. Usa la identidad de la sesión para auditar quién crea o modifica cada registro y cuándo. Conecta el formulario de login al API y documenta en Swagger cómo probar una ruta con el token Bearer. Verifica que una petición sin sesión devuelva `401` y que la auditoría se guarde junto con el cambio.

### 17. Resolver un conflicto del PR de login

> En la captura del PR #76, GitHub muestra un conflicto en `backend/src/app.module.ts` entre `inicio-sesion-backend` y `develop`. Indícame qué opción elegir y cómo debe quedar el archivo para conservar tanto `AutenticacionModule` como `CursosModule`. Yo aplicaré la resolución en GitHub.

### 18. Administrar secciones de un curso (#29)

> Implementa el backend de la #29 reutilizando los cursos y años lectivos de las issues #27 y #28, que corresponden a otro compañero. Permite crear secciones por curso y año, rechaza los duplicados y desactiva una sección que ya tenga estudiantes matriculados. Comprueba que sus matrículas se conserven y documenta las rutas en Swagger.

### 19. Rastrear los cambios y entender el flujo del login

> Revisa el historial y enumera los archivos que cambiaron en las issues #23, #24 y #29. Después explica cómo viajan las credenciales desde `Login.jsx` hasta NestJS. Muéstrame qué verifica `api.js`, dónde se valida el formato del token y en qué archivo se registra `SesionGuard` como guard global.

### 20. Traer los cambios de `develop` antes de continuar

> Actualiza mi rama local `develop` desde GitHub con un pull simple. Comprueba primero la rama activa y el estado del árbol de trabajo. Confirma qué commit quedó en mi computadora y si Git pudo avanzar sin crear un commit de merge.

### 21. Corregir una ficha ya guardada (#34)

> Crea la rama desde la sección Development de la issue #34, usando `develop` como base. Implementa una operación que corrija los datos del alumno y del responsable en una sola transacción. Si el responsable está asociado a otros alumnos y sus datos van a cambiar, devuelve un aviso y espera una confirmación explícita antes de guardar. Verifica que el aviso deje la ficha intacta. Dame los comandos para preparar mi commit y abrir un solo PR para la issue.

### 22. Comprobar la rama y corregir la ruta de PowerShell

> Verifica en GitHub que la rama de la #34 esté vinculada a esa issue y confirma qué rama está activa en mi copia local. Te comparto la salida de PowerShell: `git add` devuelve `pathspec did not match any files` y el intento de commit muestra otra rama. Identifica el directorio correcto y dame comandos para preparar únicamente los archivos de la #34.

### 23. Comprobar si el login está en GitHub

> GitHub muestra que el PR #76 de la #23 nunca se fusionó. Compara sus archivos con el `develop` remoto y verifica si el código llegó mediante el PR #77 de la #24. Indica qué componentes del login están presentes y qué cambios añadió la #24. Quiero saber qué evidencia puedo mostrarle al maestro sobre mi aporte.

### 24. Buscar y reutilizar estudiantes registrados (#35)

> En una rama vinculada a la #35, implementa una búsqueda de estudiantes por nombre, apellido o identidad. Devuelve los datos y el identificador que necesita la ficha para reutilizar un alumno existente. Comprueba que al guardar una matrícula con ese ID se vincule al mismo alumno y se conserven sus datos. Mantén el trabajo en el backend.

### 25. Buscar y vincular a un responsable registrado (#36)

> En una rama vinculada a la #36, implementa una búsqueda por número de identidad y permite usar el responsable encontrado al guardar una matrícula. Conserva el parentesco en el vínculo de cada estudiante. Prueba el caso de dos hermanos y verifica que ambos queden asociados a un solo registro de responsable.

### 26. Escanear el proyecto y evaluar los pendientes

> Revisa el código y las dependencias de producción en busca de riesgos de seguridad. Indica qué comprobaste, qué requiere verificar el despliegue y cuáles son los hallazgos más urgentes. Señala las funcionalidades pendientes. Las búsquedas de las issues #35 y #36 fueron nuestros aportes al backend. Deja las pantallas con datos simulados por ahora.

### 27. Entregar la mejora de seguridad en un PR propio

> Verifica si la issue #23 sigue abierta y si su PR original ya se cerró. Si la issue permite continuar, crea desde `develop` una rama vinculada para limitar los intentos de inicio de sesión. Mantén aparte mis cambios de la #36. Prueba que la API devuelva `429` con el tiempo de espera y que se pueda volver a intentar cuando expire el límite. Propón un título de PR que describa la mejora y deja el commit a mi cargo.

## Reloj del sistema y validación del año lectivo

### 28. Actualizar desde `develop` y corregir la fuente del año lectivo

> Estoy trabajando en `j-tor/sistema-matricula`. Antes de editar, revisa mi rama activa y los cambios locales, y trae las novedades de `develop` sin perder mi trabajo. La validación del año lectivo depende de la fecha de la computadora, que podría estar mal configurada en producción. Identifica dónde se obtiene el año actual y dónde se rechazan los años futuros, tanto en el backend como en PostgreSQL. Implementa una referencia de tiempo confiable mediante un servicio de Google o una alternativa estándar. Conserva la zona horaria de Honduras. Verifica que la API muestre el año correcto, acepte el año actual y los anteriores, y rechace los futuros. Indícame qué se debe configurar en producción para mantener la hora sincronizada.

### 29. Preparar el commit del cambio de reloj

> Dame los comandos de PowerShell para hacer el commit del cambio de hora del año lectivo. Indica desde qué carpeta ejecutarlos, prepara solo los archivos de esta mejora e incluye un comando para revisar lo que quedó preparado. Sugiere un mensaje de commit que describa el cambio. Yo ejecutaré el commit.

## Fragmentos de mensajes originales

- «RELGA DE ORO, tu no haces commits, solo me das comandos para hacerlos yo»
- «QUE NO SE TE OLVIDE CREAR LA BRANCH DESDE LA ISSUES»
- «mi inge quiere q cada issue sea una branch distinta, y tenga un PR por cada issue»
- «la pantalla con datos mockeados dejemosla asi por ahora»
- «Esto puede ser un problema a la hora de hacer deploy»
- «me das comandos para hacer el commit»

## Ejemplos de revisión por parte del estudiante

- Pedí comprobar si los PR ya estaban integrados antes de dar las tareas por terminadas.
- Solicité una versión local para probar personalmente los cambios y señalé un problema de usabilidad en el buscador.
- Pregunté qué partes usaban la base de datos y reporté que las exportaciones no aparecían en la versión que estaba usando.
- Verifiqué que mi rama estuviera vinculada a su issue y consulté el historial de GitHub para saber por qué el login aparecía en `develop` aunque su PR original no se hubiera fusionado.
