# TaskFlow Frontend

Interfaz web de TaskFlow: React 18 + Vite + React Router. Consume la API de
[TASKFLOW_BACKEND](https://github.com/Camilorc05-code/TASKFLOW_BACKEND).

## Requisitos

- Node.js 18 o superior.
- Backend en ejecución (local o desplegado).

## Instalación

```bash
npm install
cp .env.example .env
npm run dev
```

La URL del backend se configura con `VITE_API_URL` (ver `.env.example`). En
desarrollo, si no se define, se usa `http://127.0.0.1:8000`.

> En producción la variable debe apuntar a la **URL final** del backend, sin
> redirecciones. Los valores `VITE_*` se incluyen en el bundle durante el build:
> después de cambiarlos hay que generar un deploy nuevo.

## Scripts

| Comando | Descripción |
| ------- | ----------- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción en `dist/` |
| `npm run preview` | Servir el build localmente |

## Estructura

```
src/
  components/   Layout, UI y componentes de tareas/tablero
  context/      Auth, toasts y confirmaciones
  hooks/        Carga de tareas y equipos
  pages/        Rutas de la aplicación
  services/     Cliente HTTP, configuración y almacenamiento seguro
  utils/        Helpers y constantes
```

## Autenticación

El token JWT se guarda en `localStorage`. Al cargar una sesión guardada se
valida contra `GET /profile` antes de mostrar las rutas protegidas; un `401` cierra
la sesión. El acceso a `localStorage` está envuelto en `src/services/storage.js`
para no romper la app si el navegador bloquea el almacenamiento.

## Deploy

`vercel.json` reescribe todas las rutas a `index.html` (SPA). Configurar
`VITE_API_URL` en las variables de entorno de Vercel y volver a desplegar.

## Estado de pruebas

No hay suite automatizada en este proyecto. Las verificaciones disponibles son
`npm run build` y las pruebas manuales/E2E sobre el entorno desplegado.
