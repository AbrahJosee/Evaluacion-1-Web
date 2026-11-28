# Lumina Home

Tienda online de lámparas, iluminación smart, iluminación exterior y adornos.

La primera versión la hice con HTML, CSS y JavaScript normal, con una página .html por sección y el carrito manejado a mano con el DOM. Para esta entrega la pasé a React con Vite, le agregué Bootstrap para que sea responsiva y le hice pruebas unitarias con Jasmine y Karma. Traté de mantener el diseño que ya tenía (los colores dorados, las fuentes Jost e Inter, etc).

## Backend

Desde la Evaluación 3 la tienda ya no lee los JSON: todo viene del backend `lumina-backend` (Spring Boot + MongoDB + JWT) por la API `/api/v1`.

1. Levantar el backend (puerto 8081). La primera vez carga solo los productos, categorías y usuarios.
2. Copiar `.env.example` a `.env` si el backend está en otra URL (por defecto usa `http://localhost:8081/api/v1`).
3. `npm install` y `npm run dev` (puerto 5173, que ya está permitido en el CORS del backend).

## Usuarios para probar

Los crea el backend la primera vez que arranca:

- admin: ab.herreraa@duoc.cl / admin123
- vendedor: matias.reyes@luminahome.cl / vendedor123
- cliente: camila.ibanez@gmail.com / cliente123

Si entras con el admin o el vendedor te manda al panel de administración (`/admin.html`). Si entras con el cliente vuelves a donde estabas (por ejemplo, al carrito si ibas a pagar).

## Sesión y roles

- `src/api.js` es el cliente de la API. El login (`POST /auth/login`) devuelve un access token (15 min) y un refresh token (7 días).
- El access token queda solo en memoria. El refresh token y los datos del usuario se guardan en sessionStorage (`lumina_sesion`), así la sesión **sobrevive a recargar la página** pero se cierra al cerrar la pestaña.
- Al recargar, la primera llamada privada pide un access token nuevo con `POST /auth/refresh`. Si una llamada responde 401 (token vencido), se renueva una vez y se reintenta. Si varias llamadas lo necesitan a la vez, comparten una sola renovación (el backend rota el refresh token y no acepta el viejo dos veces).
- Si el refresh también falla con 401, se cierra la sesión y la app vuelve al login.
- `src/sesion.jsx` tiene el `SesionProvider` (usuario actual, iniciar y cerrar sesión) y `RutaPrivada`, que protege `/mis-pedidos`.
- `src/catalogo.jsx` carga productos y categorías (`GET /productos` y `/categorias`, públicos) una vez para toda la app.

Qué ve cada perfil en el panel (`src/admin/secciones.js`):

| Perfil | Secciones | Puede modificar |
|---|---|---|
| Administrador | Dashboard, Productos, Órdenes, Categorías, Usuarios | Todo (CRUD y estado de las órdenes) |
| Vendedor | Productos, Órdenes | Nada: solo lista y detalle |
| Cliente | No entra al panel | Solo compra en la tienda y ve sus pedidos |

El backend aplica las mismas reglas: aunque alguien llame a la API a mano, un vendedor recibe 403 si intenta crear, editar o borrar.

## Cómo está organizado

- `index.html` y `admin.html` son las dos entradas. Las dos solo tienen un `<div id="root">` y React dibuja todo lo demás.
- `src/App.jsx` es el componente principal. Ahí está el estado del carrito, la categoría elegida, el aviso (toast) y qué página se muestra.
- `src/components/` tiene todos los componentes de la tienda (Header, Footer, Portada, Catalogo, Producto, Carrito, Login, etc).
- `src/admin/` tiene el panel de administración (dashboard y las tablas de productos, órdenes, categorías y usuarios).
- `src/data/` tiene los blogs y las regiones/comunas, que no están en el backend. Los JSON de productos, categorías y usuarios quedan solo para las pruebas.
- `src/test/` tiene las pruebas.
- `validaciones.js`, `formato.js` y `useFormulario.js` son funciones que uso en varios lados (validar correos, formatear precios en pesos, manejar los errores de los formularios).

Para navegar entre páginas usé React Router con `BrowserRouter`, que es lo que habíamos usado antes. En `main.jsx` la app está envuelta en `<BrowserRouter>` y en `App.jsx` cada página tiene su `<Route>` (`/productos`, `/nosotros`, `/carrito`, etc). Para el detalle de un producto la ruta es `/producto/:codigo`, y el código se saca de la URL con `useParams()`. Los enlaces son `<Link>` para que no se recargue la página, y después del login y del registro uso `useNavigate()` para mandar al usuario a otra página. Si alguien escribe una ruta que no existe, lo devuelve al inicio.

## Props y estado

Lo que más me costó fue decidir dónde poner cada estado. Al final el carrito quedó en `App` porque lo necesitan varios componentes: el Header para el número del badge, las tarjetas de producto para el botón Añadir y la página del carrito. App le pasa a los hijos funciones como `onAgregar` o `onCambiar` por props, y ellos las llaman cuando hacen clic. El carrito además se guarda en localStorage para que no se pierda al recargar.

Otros ejemplos de estado:

- `Catalogo` guarda la página actual, lo que se escribe en el buscador, el orden y el precio máximo del filtro.
- `Portada` guarda qué diapositiva del carrusel se ve y cambia sola cada 5 segundos con un `setInterval` dentro de un `useEffect`.
- `Header` guarda si el menú del celular está abierto o cerrado.
- `DetalleProducto` guarda la cantidad elegida y la pestaña que está abierta.
- `Imagen` guarda si la imagen falló al cargar, para mostrar un ícono en su lugar.

También hice algunos componentes para no repetir código, como `Banner` (el encabezado de cada página), `ListaProductos` (la grilla de tarjetas), `Campo` (input con su label y su mensaje de error) y `PanelAuth` (el diseño del login y el registro).

## Formularios

Los formularios (contacto, login y registro) validan con un hook que hice, `useFormulario`. Cada formulario tiene su función `validar`, y los errores se muestran cuando sales del campo y cuando intentas enviar. Para mostrarlos uso las clases de Bootstrap `is-invalid` e `invalid-feedback`.

Las reglas son:

- en el registro y el contacto el correo solo puede ser @duoc.cl, @profesor.duoc.cl o @gmail.com (en el login se acepta cualquier correo válido, porque el admin puede crear cuentas internas como la del vendedor @luminahome.cl)
- al crear una contraseña debe tener entre 4 y 10 caracteres (en el login solo es obligatoria; el backend decide si es correcta)
- en el registro las contraseñas tienen que coincidir, la comuna depende de la región y hay que aceptar los términos

## Pruebas

Las pruebas están hechas con Jasmine, corren con Karma y para renderizar los componentes uso React Testing Library. Como Karma no entiende JSX, en `karma.conf.cjs` configuré webpack con babel para transformar los archivos, y babel-plugin-istanbul para la cobertura.

Tuve algunos problemas con la configuración:
1. Webpack fallaba con los `.css` que importan los componentes. Lo arreglé con una regla `asset/source`.
2. Como el package.json tiene `"type": "module"`, webpack pedía poner la extensión en los imports. Lo arreglé con `fullySpecified: false`.
3. Cuando cambié a React Router, las pruebas empezaron a fallar porque los `<Link>` necesitan estar dentro de un router. Hice una función `renderConRouter` en `src/test/utils.jsx` que envuelve el componente en un `MemoryRouter` (el router que se usa para pruebas).

Son 96 pruebas en 12 archivos. Se prueban sobre todo cosas como:
- que la tarjeta de producto muestre el nombre y el precio bien formateado, y que el botón Añadir llame a `onAgregar` con el código correcto
- que el catálogo filtre por categoría, busque por texto, ordene por precio y pagine
- que el carrito calcule bien el subtotal y no deje sumar más que el stock
- que los formularios muestren los errores y acepten los datos correctos
- que el carrusel avance solo
- que el admin no deje entrar a un cliente
- que el vendedor solo vea Productos y Órdenes y no tenga botones de crear, editar ni eliminar
- que el cliente de la API renueve el token con el refresh, reintente después de un 401 y cierre la sesión si el refresh ya no sirve
- que la sesión se recupere al recargar la página
- que pagar mande `POST /ordenes` y muestre el error de stock del backend

Para los mocks usé:
- `jasmine.createSpy()` para las funciones que llegan por props, y así ver si el componente las llamó y con qué datos
- `spyOn(Storage.prototype, ...)` para simular localStorage y sessionStorage (por ejemplo, para que la app parta con productos ya guardados en el carrito)
- `spyOn(window, 'fetch')` para simular el backend. En `src/test/utils.jsx` está `simularApi`, que recibe las rutas (`'POST /auth/login'`, `'GET /ordenes'`, etc.) y lo que debe responder cada una
- `jasmine.clock()` para adelantar el tiempo en el carrusel, el toast y la redirección del registro, y no tener que esperar de verdad

Resultado de la última vez que lo corrí:

```
TOTAL: 96 SUCCESS

Statements   : 92.25%
Branches     : 84.82%
Functions    : 90.25%
Lines        : 92.64%
```

Lo que tiene menos cobertura es `Catalogo.jsx` (80%), porque me faltó probar el botón de limpiar filtros y la flecha de página anterior. En `App.jsx` (93%) lo único que no probé es cuando el admin inicia sesión y lo manda a `/admin.html`, porque eso cambia `window.location.href` y en la prueba sacaría a Karma de la página.

## Cosas que no funcionan de verdad

El formulario de contacto y el cupón de descuento siguen siendo de mentira: validan los datos pero no los mandan a ningún lado. El pago no cobra nada, pero sí crea la orden en el backend y descuenta el stock. El mapa de contacto es de OpenStreetMap, así que necesita internet.
