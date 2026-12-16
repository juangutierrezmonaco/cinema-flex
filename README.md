# CINEMAFLEX

Página de venta de entradas de cine responsive realizada para el curso de "React JS" de Coderhouse. Se consumió la API "The Movie Database API" para generar las películas y se usó Firestore como DB para almacenar compras de tickets y usuarios, como también para obtener las funciones disponibles con cada película. Por último, para crear el proyecto con React se utilizó Vite JS y para el hosting Vercel.

## Tecnologias Utilizadas

- SASS
- Framework CSS: Tailwind CSS (También se integró la librería DaisyUI).
- React JS
  - Hooks utilizados: useState, useEffect, useContext y useRef.
  - Librerías complementarias: react-credit-cards, react-barcode y react-qr-code.
- Vite JS.
- Vercel.
- Firebase.
- Librerías complementarias: UUID/SweetAlert2.

## Deploy

[Link para ir a la página](https://cinemaflex.vercel.app/)

## ¿Qué se puede hacer en la página?

- Buscar películas.
- Agregar o quitar entradas al carrito y que esto tenga persistencia en el local storage, y en el caso de estar loggeado, en la base de datos.
- Modificar en el carrito la función seleccionada para cada película.
- Simular una compra con tarjeta de crédito, seleccionando los asientos a través de una interfaz gráfica.
- Crear una cuenta donde se almacenan todos los tickets de las compras realizadas.

En este video se recorre un poco la página:

<https://user-images.githubusercontent.com/104147035/193689795-be4e69a8-dc78-49f4-b73f-4cd1b8ff0f36.mp4>

## Correrlo en la compu

- Node 24 (la versión de `.nvmrc` y de `engines` en `package.json`, que es la que usa Vercel) y npm.
- `npm ci --legacy-peer-deps` instala las dependencias. Algunas librerías de 2022 piden versiones viejas de React; la opción se va cuando se actualicen (#2).
- Un archivo `.env`, que no se versiona, con las variables de Firebase (`VITE_FS_API_KEY`, `VITE_FS_AUTH_DOMAIN`, `VITE_FS_PROJECT_ID`, `VITE_FS_STORAGE_BUCKET`, `VITE_FS_MESSAGING_SENDER_ID`, `VITE_FS_APP_ID`) y la de TMDB (`VITE_TMDB_API_KEY`). Los valores están en las variables del proyecto en Vercel.
- `npm run dev` levanta el sitio. Si cambiás un `.scss`, `npm run sass` vuelve a armar `src/App.min.css`.
- `scripts/check.sh` corre los mismos chequeos que el CI.

## Cómo se trabaja

Desde diciembre de 2026 el proyecto se está reviviendo como demo: cómo se trabaja (issues, PRs y los chequeos obligatorios) está en [docs/contributing.md](docs/contributing.md), las decisiones en [docs/adr/](docs/adr/) y los servicios que usa, con sus límites, en [docs/services.md](docs/services.md).

## Screenshots

![1](https://user-images.githubusercontent.com/104147035/193694608-a4c2b28f-0fdf-412e-a377-5067552a7197.png)
![2](https://user-images.githubusercontent.com/104147035/193694617-0de7cdc4-cfd7-4706-96b6-5c1c616df372.png)
![3](https://user-images.githubusercontent.com/104147035/193694619-9254422e-4b85-487a-8d5d-a131b33fcb46.png)
![4](https://user-images.githubusercontent.com/104147035/193694620-fe18e782-41c5-434f-93b4-2de6db027ab4.png)
![5](https://user-images.githubusercontent.com/104147035/193694621-8009fc92-6668-4c79-b7b8-a734aa85ae22.png)
![6](https://user-images.githubusercontent.com/104147035/193694623-63ced44d-e638-414b-9b9e-21a10692f7fd.png)
![7](https://user-images.githubusercontent.com/104147035/193694628-b5f01163-0861-4136-a70a-fe444cc6180f.png)
