# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.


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
VITE_GOOGLE_MAPS_KEY=
```

La variable de Google Maps debe configurarse cuando se utilicen
las funcionalidades que requieren dicho servicio.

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
