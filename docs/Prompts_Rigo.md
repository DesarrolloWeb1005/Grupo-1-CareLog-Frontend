# CareLog · Proyecto de Desarrollo Web

## Colección de 86 prompts de desarrollo web

**Edición revisada** · 8 secciones

<a id="indice"></a>

## Índice

| Sección | Tema | Prompts |
|:--:|:--|--:|
| 01 | [Planificación y lógica de negocio](#seccion-01) | 1–10 |
| 02 | [Git, Docker y entorno local](#seccion-02) | 11–20 |
| 03 | [Guía funcional en Swagger](#seccion-03) | 21–32 |
| 04 | [Turnos y flujo entre usuarios](#seccion-04) | 33–42 |
| 05 | [Certificaciones y persistencia](#seccion-05) | 43–52 |
| 06 | [Registros de cuidado, pagos y notificaciones](#seccion-06) | 53–64 |
| 07 | [Frontend y asignación de tareas](#seccion-07) | 65–76 |
| 08 | [Correcciones V5 y verificación local](#seccion-08) | 77–86 |

---

<a id="seccion-01"></a>

## 01 · Planificación y lógica de negocio

**01** Revisa la lógica de negocio de CareLog e identifica los módulos que debe cubrir el proyecto.

**02** Comprueba si los roles definidos en la especificación se aplican en las rutas y servicios del backend.

**03** Contrasta la especificación con la implementación e identifica los flujos incompletos.

**04** Actualiza el plan de trabajo del equipo según el avance real del backend.

**05** Reorganiza las tareas para que cada integrante tenga un alcance y dependencias claros.

**06** Ordena las tareas pendientes según las dependencias entre perfiles, turnos, pagos y agencias.

**07** Resume cómo se relacionan cliente, cuidador y coordinador de agencia dentro del flujo de un turno.

**08** Identifica qué funcionalidades están disponibles por HTTP y cuáles dependen de servicios internos.

**09** Señala las diferencias entre los requisitos de riesgos y lo que el sistema registra actualmente.

**10** Prepara una lista de prioridades para cerrar el backend y facilitar la integración con el frontend.

[↑ Volver al índice](#indice)

---

<a id="seccion-02"></a>

## 02 · Git, Docker y entorno local

**11** Recomienda una estrategia de ramas para integrar Docker en el backend y el frontend de CareLog.

**12** Revisa la rama activa y el estado de Git antes de aplicar cambios. Si una integración se interrumpió, identifica cómo retomarla conservando mi trabajo.

**13** Inspecciona los archivos comprimidos del backend y del frontend e identifica qué falta para dockerizarlos.

**14** Prepara la integración Docker del backend NestJS con PostgreSQL y Prisma.

**15** Adapta Docker Compose para levantar la API sin perder el volumen existente de PostgreSQL.

**16** Configura el contenedor del frontend React y Vite para que pueda consumir la API local.

**17** Revisa las variables de entorno necesarias y documenta valores de ejemplo sin incluir credenciales.

**18** Comprueba la comunicación entre el navegador, la API y PostgreSQL, incluyendo la configuración de CORS.

**19** Explica cómo aplicar las migraciones de Prisma en el entorno existente sin reiniciar la base de datos.

**20** Documenta en ambos README cómo levantar y comprobar los servicios integrados.

[↑ Volver al índice](#indice)

---

<a id="seccion-03"></a>

## 03 · Guía funcional en Swagger

**21** Inspecciona los controladores, DTO, guards y el esquema Prisma antes de redactar la guía de Swagger.

**22** Enumera las rutas reales del backend con método, rol, parámetros y respuesta esperada.

**23** Prepara un Markdown con un recorrido completo que empiece en el Swagger que ya está funcionando.

**24** Reordena la guía para comenzar con el registro y el login, continuar con perfiles y pasar a la creación del turno.

**25** Incluye ejemplos JSON que pueda pegar directamente en Swagger y marca los identificadores que debo sustituir.

**26** Muestra cómo iniciar sesión con cada rol real y cambiar el token en Authorize.

**27** Explica cómo crear los perfiles de cliente y cuidador, y cómo usar un coordinador de prueba ya provisionado.

**28** Incluye pruebas para distinguir errores de autenticación, permisos, datos inválidos y conflictos de estado.

**29** Señala qué pruebas requieren credenciales externas o datos previos.

**30** Simplifica el documento para mostrar por paso el endpoint, el usuario, el cuerpo y el resultado esperado.

**31** Mejora la presentación del Markdown con encabezados, bloques JSON y casillas de verificación.

**32** Mueve la verificación de certificaciones al final como paso opcional del recorrido.

[↑ Volver al índice](#indice)

---

<a id="seccion-04"></a>

## 04 · Turnos y flujo entre usuarios

**33** Diseña una prueba continua para que un cliente cree y publique un turno, y un cuidador lo reclame.

**34** Explica cómo crear el borrador en Swagger y reutilizar su identificador al publicarlo.

**35** Coloca el registro del método de pago después de publicar el turno y antes de reclamarlo.

**36** Indica cómo verificar si el perfil del cuidador cumple el requisito para reclamar el turno.

**37** Documenta cómo probar el reclamo con coordenadas y una clave de intento válida.

**38** Muestra cómo generar el QR de entrada como cliente y validarlo como cuidador dentro del horario permitido.

**39** Explica cómo generar el QR de salida y enviar las coordenadas y la nota de cuidado exigidas.

**40** Incluye una prueba de cancelación sobre un segundo borrador para conservar el turno del flujo principal.

**41** Identifica los estados que debo comprobar al crear, publicar, reclamar, entrar y completar el turno.

**42** Amplía las pruebas enfocadas del servicio de turnos para cubrir el QR y el check-in, y comprueba que el backend compile.

[↑ Volver al índice](#indice)

---

<a id="seccion-05"></a>

## 05 · Certificaciones y persistencia

**43** Prepara una solicitud para probar el módulo de certificaciones en Swagger. Pide revisar primero el controlador, el servicio, los DTO, los permisos y Prisma.

**44** Consulta en Swagger el catálogo de certificaciones con y sin autenticación.

**45** Crea cuidadores ficticios mediante registro y perfil para comprobar el aislamiento entre cuentas.

**46** Registra una certificación de catálogo y comprueba que quede pendiente de verificación.

**47** Verifica una certificación con un coordinador de la agencia autorizada.

**48** Prueba si otro cuidador o un coordinador fuera del ámbito pueden verificar una asociación ajena.

**49** Comprueba las respuestas al enviar una certificación inexistente o registrar dos veces la misma.

**50** Prueba la validación de UUID, fechas de vigencia y URL del documento.

**51** Consulta PostgreSQL para confirmar a quién pertenece cada asociación y si cambió su estado de verificación.

**52** Evalúa si el módulo está listo para el frontend y qué consultas faltan para mostrar certificaciones registradas o pendientes.

[↑ Volver al índice](#indice)

---

<a id="seccion-06"></a>

## 06 · Registros de cuidado, pagos y notificaciones

**53** Identifica qué datos se guardan con el check-out y qué identificadores devuelve la operación.

**54** Documenta cómo probar el procesamiento de la nota de cuidado con IA y qué credenciales requiere.

**55** Describe cómo aprobar o rechazar un registro de cuidado pendiente con el coordinador autorizado.

**56** Incluye una prueba de reintento de un trabajo de IA fallido y especifica su estado inicial.

**57** Retoma el trabajo de la rama de riesgos y notificaciones. Revisa cómo se generan y consultan los avisos de asignación y riesgo.

**58** Prueba que un usuario pueda marcar un aviso propio como leído y que se rechace el acceso a un aviso ajeno.

**59** Documenta el registro de un método de pago simulado y la selección del método predeterminado.

**60** Explica en qué punto del reclamo ocurre la retención y cómo comprobarla en el libro mayor.

**61** Muestra cómo abrir una disputa sobre el turno y conservar su identificador para la resolución.

**62** Comprueba cómo se reparten la devolución a Familia, el pago al cuidador y la comisión de plataforma.

**63** Distingue la resolución por disputa de la liquidación automática y describe cómo verificar ambas.

**64** Incluye una prueba de pago rechazado y explica cómo comprobar que el turno no se asigne.

[↑ Volver al índice](#indice)

---

<a id="seccion-07"></a>

## 07 · Frontend y asignación de tareas

**65** Analiza la estructura del frontend CareLog, sus tecnologías, rutas, componentes, hooks y servicios.

**66** Comprueba que la rama develop local coincida con la rama remota antes de evaluar el avance.

**67** Revisa las ramas de trabajo, los commits y los pull requests para identificar qué módulos ya fueron integrados.

**68** Consulta los Issues abiertos y cerrados para encontrar las tareas asignadas a mi cuenta.

**69** Distingue las asignaciones directas de las menciones, la autoría y la participación histórica.

**70** Revisa GitHub Projects si está disponible y explica cualquier limitación de acceso.

**71** Cruza mis tareas de frontend con el trabajo realizado en los módulos del backend.

**72** Clasifica cada tarea según su avance y enlaza los Issues, pull requests o archivos que lo demuestran.

**73** Identifica las pantallas existentes que puedo reutilizar y el trabajo de integración asignado a otros integrantes.

**74** Lista los endpoints que necesitan las pantallas de turnos, certificaciones, check-in, check-out y notificaciones.

**75** Ordena mis tareas por prioridad e indica qué debo coordinar antes de programar.

**76** Prepara un Markdown con mis tareas confirmadas, los archivos involucrados y un checklist para continuar en otro chat.

[↑ Volver al índice](#indice)

---

<a id="seccion-08"></a>

## 08 · Correcciones V5 y verificación local

**77** Aplica las correcciones del Issue V5 en su rama local después de comprobar el estado de Git.

**78** Centraliza los umbrales de riesgo y añade pruebas para los límites 50, 51, 75 y 76.

**79** Haz que Pendientes muestre el puntaje del registro seleccionado y un aviso cuando ese dato falte.

**80** Unifica los contadores del panel, la bandeja y el menú a partir del mismo estado.

**81** Comprueba que abrir una disputa cambie su categoría sin aumentar el total de pendientes.

**82** Valida en centavos que la devolución, el pago neto y la comisión sumen exactamente lo retenido.

**83** Verifica que cancelar una confirmación no ejecute la liberación ni la liquidación.

**84** Identifica qué operaciones de Agencia siguen simuladas y qué contratos hacen falta para probarlas con la API.

**85** Ejecuta Vitest, compila con Vite y comprueba que el diff solo incluya los archivos del alcance V5.

**86** Entrega el resultado y un checklist de pruebas manuales. Deja los cambios locales sin commit, push ni pull request.

[↑ Volver al índice](#indice)

---

> **Nota sobre la recopilación**
>Esta recopilación reúne **86 prompts** a partir de las solicitudes de los chats disponibles del proyecto CareLog. 

