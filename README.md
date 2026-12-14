# CareLog · Frontend

Aplicación web de CareLog para familias, cuidadores y agencias. Usa React, TypeScript y Vite, y
consume la [API de CareLog](https://github.com/DesarrolloWeb1005/CareLog-API). En su carpeta `docs/`
están el manual de usuario y el manual técnico.

## Sin Docker

Requiere Node.js 22 o posterior.

```bash
npm install
cp .env.example .env    # VITE_API_URL=http://localhost:3000
npm run dev             # http://localhost:5173
```

| Comando | Qué hace |
| --- | --- |
| `npm test` | Pruebas con Vitest |
| `npm run build` | Revisa tipos y genera `dist/` |
| `npm run lint` | Revisa el código |

## Estructura de `src/`

| Carpeta | Contenido |
| --- | --- |
| `pages/` | Pantallas por rol: `auth`, `familia`, `cuidador`, `agencia`, `comunes` |
| `components/` | Componentes compartidos; `ui/` es la base visual y `layout/` el menú |
| `servicios/` | Llamadas a la API; todas pasan por `servicios/api.ts` |
| `lib/` | Utilidades sin interfaz (fechas, pagos, distancias, QR) con sus pruebas |
| `context/` | Sesión y tema |
| `config/` | Dirección de la API y menú por rol (`navegacion.ts`) |
| `mocks/` | Listas fijas y datos de ejemplo que quedan |
| `styles/` | Estilos y variables de color |

Las rutas y el guard por rol están en `src/App.tsx`.

## Cambiar un dato de ejemplo por la API

1. Escribe la función en `src/servicios/`, usando `api()` de `servicios/api.ts`.
2. En la pantalla, léela con `useConsulta(clave, funcion)` (o `useFamiliaQuery` en familia) y
   muestra los estados de carga y error con `<Estado />`.
3. Quita el dato de `src/mocks/` cuando nadie más lo importe.

## Desarrollo con Docker

CareLog Frontend utiliza React, TypeScript y Vite.
Docker Compose permite ejecutar el entorno de desarrollo
sin instalar Node.js ni npm localmente.

### Requisitos

- Docker Desktop
- Docker Compose V2
- Git
- CareLog API en ejecucion para consumir los endpoints reales

### Configuracion inicial

Crear la red compartida con el Backend:

```bash
docker network inspect carelog-network >/dev/null 2>&1 || docker network create carelog-network
```

Si no existe el archivo `.env`, crearlo:

```bash
cp .env.example .env
```

Configurar las variables de entorno:

```env
VITE_API_URL=http://localhost:3000
```

El mapa usa Leaflet con OpenStreetMap y no necesita clave.

### Levantar el Frontend

```bash
docker compose up -d --build
```

### Servicios disponibles

| Servicio | Direccion |
| --- | --- |
| Frontend | http://localhost:5173 |
| Backend | http://localhost:3000 |
| Swagger | http://localhost:3000/api/docs |

### Comunicacion con el Backend

La URL del Backend se configura mediante VITE_API_URL
y se encuentra centralizada en `src/config/api.ts`.

Las solicitudes realizadas desde el navegador utilizan localhost:3000.
Dentro de la red Docker, el Backend puede localizarse mediante api:3000.

### Comandos utiles

```bash
# Estado del contenedor
docker compose ps

# Registros del Frontend
docker compose logs -f frontend

# Detener temporalmente el servicio
docker compose stop

# Iniciar nuevamente el servicio
docker compose start

# Eliminar el contenedor
docker compose down
```

### Desarrollo

El contenedor utiliza npm y Vite con Hot Module Replacement (HMR).
El codigo fuente se monta como volumen para facilitar el desarrollo.

Esta configuracion esta destinada a desarrollo local,
no a despliegues de produccion.
