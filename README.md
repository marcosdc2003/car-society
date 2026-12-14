# CAR SOCIETY — Catálogo digital

> *More Than Car Care* · Productos de detailing Vonixx y accesorios · Uruguay

Catálogo web (sin carrito ni pagos): cada producto tiene un botón **“Consultar por WhatsApp”** que abre el chat con un mensaje ya escrito:

```
Hola CAR SOCIETY! Me interesa consultar por: V-PAINT PRO (50 ml) - $ 2.100
```

**Stack:** React 19 + Vite + Tailwind CSS v4 + React Router. Es un sitio 100 % estático: se publica gratis en Vercel, sin servidor ni base de datos.

---

## 1. Arquitectura

```
car-society/
├── public/                     # Archivos servidos tal cual
│   ├── logo.webp               # Logo circular (reemplazalo por tu versión final si querés)
│   ├── favicon.ico / .png, apple-touch-icon.png, logo-192/512.png, og-image.jpg
│   ├── products/               # ← Acá van las FOTOS de los productos
│   ├── robots.txt              # Evita que Google indexe /admin
│   └── site.webmanifest
├── src/
│   ├── config/
│   │   ├── site.js             # ← Marca, WhatsApp, Instagram
│   │   └── categories.js       # Categorías del catálogo
│   ├── data/
│   │   └── products.json       # ← CATÁLOGO OFICIAL (106 productos con precios, descripción y uso)
│   ├── context/ProductsContext.jsx   # Carga productos + cambios locales del panel
│   ├── lib/                    # Formato $ UYU, links de WhatsApp, PIN, imágenes, agrupado
│   ├── components/             # Header, Hero, Toolbar, ProductCard, ProductModal, Footer…
│   │   └── admin/ProductForm.jsx
│   ├── pages/
│   │   ├── Catalog.jsx         # Ruta /
│   │   └── Admin.jsx           # Ruta /admin (se descarga solo si entrás ahí)
│   ├── App.jsx, main.jsx, index.css
├── api/admin.js                # Función de Vercel: publica productos y fotos en GitHub
├── scripts/hash-pin.mjs        # Genera el hash del PIN del modo local
├── vercel.json                 # Hace que /admin funcione al recargar
└── .env.example                # Variables de entorno de ejemplo
```

**Cómo funciona:**

- Las presentaciones de un mismo producto (ej. V-FLOC 500 ml / 1,5 L / 3 L / 5 L) se muestran en **una sola tarjeta** con selector de tamaño; el precio y el mensaje de WhatsApp cambian según la presentación que elijas.
- Buscador instantáneo (ignora tildes y entiende palabras como *vitrificado*, *shampoo*, *cuero*), filtro por categoría y orden por precio/nombre.
- Cada producto tiene su enlace propio (`/?p=v-paint-pro-50-ml`) para compartir por Instagram o WhatsApp.
- `/admin`: panel con PIN para crear, editar, ocultar y eliminar productos, cargar fotos en lote y **publicar con un botón** (ver sección 2).

---

## 2. Panel de administración (`/admin`)

El panel publica los cambios **directo en tu repositorio de GitHub** (productos y fotos) usando una función gratuita de Vercel (`api/admin.js`). Vercel detecta el cambio y actualiza el sitio solo en 1 o 2 minutos. No hace falta bajar ni subir archivos a mano.

**Qué podés hacer:**

- **Fotos en lote:** arrastrás todas las fotos juntas y se asignan solas por el nombre del archivo. `v-floc.jpg` va a todas las presentaciones de V-FLOC y `v-floc-5-l.jpg` solo a la de 5 L. Las que no reconoce las elegís de una lista. Se achican y comprimen solas, no hace falta prepararlas.
- **Precios:** se editan directo en la tabla. Escribís el número y das Enter.
- **Nuevo producto**, **Agregar otra presentación** (copia un producto existente para cargar otro tamaño) y **Editar** (foto, descripción, modo de uso, etc.).
- **Selección múltiple:** marcás varios y los mostrás, ocultás o eliminás de una vez.
- **Filtros rápidos:** sin foto, fichas a verificar, ocultos.
- **Publicar cambios:** sube las fotos nuevas a `public/products/` y actualiza `src/data/products.json` en **un solo commit**.

Mientras no publiques, los cambios quedan como **borrador en tu navegador**: los ves en el catálogo con un aviso naranja de "vista previa", pero tus clientes no. **Descartar cambios** vuelve a lo publicado.

Si editás desde dos dispositivos a la vez, el panel avisa antes de pisar una versión más nueva.

### Configurar la publicación automática (una sola vez, ~5 minutos)

**1. Crear un token de GitHub** (es la llave que usa el panel para guardar en tu repo):

1. Entrá a https://github.com/settings/personal-access-tokens/new (*Fine-grained token*).
2. **Token name:** `car-society-panel`. **Expiration:** la más larga que te permita (o *No expiration*).
3. **Repository access:** *Only select repositories* → `car-society`.
4. **Permissions → Repository permissions → Contents:** *Read and write*. No hace falta ningún otro.
5. **Generate token** y copiá el valor (empieza con `github_pat_…`). Se ve una sola vez.

**2. Cargar las variables en Vercel** (*Project → Settings → Environment Variables*):

| Variable | Valor |
|---|---|
| `ADMIN_PIN` | Tu contraseña del panel (usá una larga) |
| `GITHUB_TOKEN` | El token del paso anterior |
| `GITHUB_REPO` | `marcosdc2003/car-society` |
| `GITHUB_BRANCH` | `main` (la rama que publica Vercel) |

**3. Redeployar:** *Deployments → ⋯ → Redeploy*. Al entrar a `/admin` vas a ver "Modo publicación" debajo del botón Entrar.

> **Seguridad:** el PIN y el token viven solo en el servidor de Vercel. Van sin el prefijo `VITE_` justamente para que nunca lleguen al navegador. El PIN se verifica en la función y cada intento fallido tiene una demora. El token solo puede tocar este repositorio. Si alguna vez sospechás que se filtró, revocalo en GitHub y generá otro.

### Modo local (sin configurar nada)

Si las variables de arriba no están cargadas (o usás `npm run preview`), el panel funciona en **modo local**: editás, ves la vista previa y tocás **Exportar JSON** para reemplazar `src/data/products.json` en GitHub a mano. El PIN de este modo es `carsociety` (cambialo con `VITE_ADMIN_PIN_HASH`, ver más abajo).

---

## 3. Configuración

### WhatsApp

Formato: **solo dígitos**, con código de país, sin `+` ni el `0` inicial.
Uruguay: `598` + celular sin el 0 → `099 123 456` = **`59899123456`**.

- En Vercel: variable `VITE_WHATSAPP_NUMBER` (recomendado), **o**
- en `src/config/site.js`, cambiá el valor de respaldo `'59899123456'`.

### Variables de entorno (resumen)

| Variable | Para qué | Ejemplo |
|---|---|---|
| `VITE_WHATSAPP_NUMBER` | Botones de WhatsApp | `59899123456` |
| `ADMIN_PIN` | Contraseña del panel (servidor) | `una-clave-larga` |
| `GITHUB_TOKEN` | Publicar desde el panel (servidor) | `github_pat_…` |
| `GITHUB_REPO` | Repo donde publicar | `marcosdc2003/car-society` |
| `GITHUB_BRANCH` | Rama que publica Vercel | `main` |
| `VITE_INSTAGRAM_URL` | Link en el pie (opcional) | `https://instagram.com/…` |
| `VITE_ADMIN_PIN_HASH` | PIN del modo local (`npm run hash-pin -- TU_PIN`) | hash SHA-256 |
| `VITE_PRODUCTS_URL` | Cargar el catálogo desde otra URL (opcional) | URL de un JSON |

Para desarrollo local: copiá `.env.example` como `.env.local`. Con `npm run dev` la función `/api/admin` también corre localmente, así podés probar la publicación. **Después de cambiar variables en Vercel hay que redeployar**, porque se aplican al compilar.

---

## 4. Fotos de los productos

La forma fácil es el panel: **Fotos en lote**, arrastrar, revisar las asignaciones, **Asignar** y después **Publicar cambios**.

Consejos para que se asignen solas:
- Nombrá cada archivo como el producto: `restaurax.jpg`, `v-paint-pro.png`, `blend-paste-wax.webp` (mayúsculas, espacios y guiones dan igual).
- Para una sola presentación, agregá el tamaño: `restaurax-1-5-l.jpg` o directamente el id que figura en el panel (`restaurax-1-5-l`).
- Con **No reemplazar fotos existentes** marcado, solo completa los productos que todavía no tienen foto.

También podés pegar en **Imagen** (al editar) una ruta `/products/archivo.webp` o una URL `https://…`. Si un producto no tiene foto, se muestra una tarjeta con el ícono de su categoría.

---

## 5. Publicar gratis: GitHub + Vercel, paso a paso

### Requisitos
- [Node.js 20 o superior](https://nodejs.org) (solo para probar en tu PC).
- Cuenta en [GitHub](https://github.com) y en [Vercel](https://vercel.com) (entrá con tu cuenta de GitHub).

### A. Probar en tu computadora

```bash
npm install
```

```bash
npm run dev
```

Abrí http://localhost:5173 (catálogo) y http://localhost:5173/admin (panel).

### B. Subir a GitHub

Si el repo todavía no existe, crealo en GitHub (*New repository*, puede ser privado) y después:

```bash
git add .
```

```bash
git commit -m "Catálogo CAR SOCIETY"
```

```bash
git branch -M main
```

```bash
git remote add origin https://github.com/TU_USUARIO/car-society.git
```

```bash
git push -u origin main
```

### C. Publicar en Vercel

1. En [vercel.com/new](https://vercel.com/new) elegí **Import Git Repository** → tu repo `car-society`.
2. Vercel detecta **Vite** solo (Build: `npm run build`, Output: `dist`). No cambies nada.
3. Desplegá **Environment Variables** y agregá `VITE_WHATSAPP_NUMBER`, `ADMIN_PIN`, `GITHUB_TOKEN`, `GITHUB_REPO` y `GITHUB_BRANCH` (ver sección 2).
4. **Deploy**. En ~1 minuto tenés `https://car-society.vercel.app`.
5. (Opcional) *Settings → Domains* para conectar un dominio propio (ej. `carsociety.uy`).

A partir de ahí, **cada commit a `main` se publica automáticamente**.

---

## 6. Información de productos

Las descripciones e indicaciones se redactaron a partir de la función conocida de cada línea Vonixx y de buenas prácticas de detailing. **No se incluyeron diluciones numéricas** que no se pudieron confirmar: en esos casos el campo dice “diluir según etiqueta”.

Los productos cuya función específica **no se pudo verificar** quedaron marcados como **“Ficha a verificar”** (54 de 106). En el panel los filtrás tocando el indicador *Fichas a verificar*, completar descripción, uso y dilución con la etiqueta o la ficha técnica oficial de Vonixx, y desmarcar la casilla. Mientras sigan marcados, el cliente ve una descripción general y una invitación a consultar por WhatsApp la ficha completa.

---

## 7. Personalización rápida

- **Colores:** `src/index.css` → bloque `@theme` (`--color-brand-500` es el naranja).
- **Textos del hero:** `src/components/Hero.jsx`.
- **Categorías:** `src/config/categories.js` (si cambiás un `id`, actualizá también los productos).
- **Mensaje de WhatsApp:** `src/lib/whatsapp.js`.
