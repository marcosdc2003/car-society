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
├── scripts/hash-pin.mjs        # Genera el hash del PIN del panel
├── vercel.json                 # Hace que /admin funcione al recargar
└── .env.example                # Variables de entorno de ejemplo
```

**Cómo funciona:**

- Las presentaciones de un mismo producto (ej. V-FLOC 500 ml / 1,5 L / 3 L / 5 L) se muestran en **una sola tarjeta** con selector de tamaño; el precio y el mensaje de WhatsApp cambian según la presentación que elijas.
- Buscador instantáneo (ignora tildes y entiende palabras como *vitrificado*, *shampoo*, *cuero*), filtro por categoría y orden por precio/nombre.
- Cada producto tiene su enlace propio (`/?p=v-paint-pro-50-ml`) para compartir por Instagram o WhatsApp.
- `/admin`: panel con PIN para crear, editar, ocultar y eliminar productos, y exportar/importar el JSON.

---

## 2. Persistencia: leé esto antes de publicar

Vercel (plan gratuito) publica archivos estáticos: **no hay base de datos**. Por eso:

| Qué | Dónde se guarda | ¿Quién lo ve? |
|---|---|---|
| Catálogo oficial | `src/data/products.json` en tu repo de GitHub | Todos los clientes |
| Cambios hechos en `/admin` | `localStorage` de **tu** navegador | Solo vos (vista previa) |

**Flujo para actualizar precios o productos:**

1. Entrá a `tu-sitio.vercel.app/admin` y hacé los cambios (se ven al instante en ese navegador, con un aviso naranja de “vista previa”).
2. Tocá **Exportar JSON**: se descarga `products.json`.
3. En GitHub, abrí `src/data/products.json` → ícono del lápiz (o *Add file → Upload files*) → reemplazalo por el archivo descargado → **Commit changes**.
4. Vercel detecta el commit y vuelve a publicar en ~1 minuto. Listo: lo ven todos.
5. (Opcional) En el panel, tocá **Descartar** para limpiar la vista previa local.

> **Importar JSON** sirve para recuperar un respaldo o pasar los cambios de una computadora a otra.
> **Imágenes subidas desde el panel** se guardan comprimidas dentro del JSON. Sirve para probar, pero el `localStorage` tiene un límite de ~5 MB: para el catálogo definitivo usá archivos en `public/products/`.

### Opción avanzada: editar sin hacer commit (Supabase, gratis)

Si más adelante querés que los cambios del panel se publiquen solos:

- **Rápido:** subí `products.json` a un *bucket* público de Supabase Storage (o cualquier URL pública) y poné esa URL en la variable `VITE_PRODUCTS_URL`. El catálogo la carga en vivo (y usa el JSON del repo como respaldo). Para actualizar, reemplazás ese archivo desde el dashboard de Supabase, sin redeploy.
- **Completo:** una tabla `products` en Supabase con *Row Level Security* (lectura pública, escritura solo para tu usuario con Supabase Auth) y cambiar `ProductsContext.jsx` para leer y escribir ahí. Así el panel queda protegido de verdad (el PIN actual es solo una puerta en el navegador).

---

## 3. Configuración

### WhatsApp

Formato: **solo dígitos**, con código de país, sin `+` ni el `0` inicial.
Uruguay: `598` + celular sin el 0 → `099 123 456` = **`59899123456`**.

- En Vercel: variable `VITE_WHATSAPP_NUMBER` (recomendado), **o**
- en `src/config/site.js`, cambiá el valor de respaldo `'59899123456'`.

### PIN del panel `/admin`

PIN por defecto en desarrollo: `carsociety`. **Cambialo antes de publicar:**

```bash
npm run hash-pin -- TU_PIN_SECRETO
```

Copiá la línea `VITE_ADMIN_PIN_HASH=...` que imprime y cargala en Vercel. Así el PIN no queda escrito en el código (solo su hash).

> **Seguridad, sin vueltas:** como el sitio es estático, la verificación ocurre en el navegador. Alcanza para que un cliente no entre por accidente, pero no es una protección fuerte. El riesgo es bajo porque **el panel no puede cambiar lo que ven tus clientes**: eso solo pasa con un commit en tu GitHub. Usá un PIN largo y, si conectás una base de datos, pasá a Supabase Auth.

### Variables de entorno (resumen)

| Variable | Obligatoria | Ejemplo |
|---|---|---|
| `VITE_WHATSAPP_NUMBER` | Sí | `59899123456` |
| `VITE_ADMIN_PIN_HASH` | Recomendada | salida de `npm run hash-pin` |
| `VITE_ADMIN_PIN` | Alternativa al hash | `mi-pin-largo` |
| `VITE_INSTAGRAM_URL` | No | `https://instagram.com/carsociety.uy` |
| `VITE_PRODUCTS_URL` | No | URL pública de un `products.json` |

Para desarrollo local: copiá `.env.example` como `.env.local`. **Después de cambiar variables en Vercel hay que redeployar** (Deployments → ⋯ → Redeploy), porque Vite las incorpora al compilar.

---

## 4. Fotos de los productos

1. Prepará fotos cuadradas (~800×800 px), fondo oscuro o transparente, en `.webp` o `.jpg` de menos de 150 KB.
2. Nombralas con el **id** del producto (lo ves en el panel, debajo del nombre). Ej.: `v-paint-pro-50-ml.webp`.
3. Subilas a `public/products/` (en GitHub: entrá a la carpeta → *Add file → Upload files*).
4. En el panel, editá el producto y en **Imagen** poné `/products/v-paint-pro-50-ml.webp`. Exportá el JSON y subilo (paso 2 de Persistencia).

También acepta una URL externa (`https://...`). Si un producto no tiene foto, se muestra una tarjeta con el ícono de su categoría.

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
3. Desplegá **Environment Variables** y agregá `VITE_WHATSAPP_NUMBER` y `VITE_ADMIN_PIN_HASH`.
4. **Deploy**. En ~1 minuto tenés `https://car-society.vercel.app`.
5. (Opcional) *Settings → Domains* para conectar un dominio propio (ej. `carsociety.uy`).

A partir de ahí, **cada commit a `main` se publica automáticamente**.

---

## 6. Información de productos

Las descripciones e indicaciones se redactaron a partir de la función conocida de cada línea Vonixx y de buenas prácticas de detailing. **No se incluyeron diluciones numéricas** que no se pudieron confirmar: en esos casos el campo dice “diluir según etiqueta”.

Los productos cuya función específica **no se pudo verificar** quedaron marcados como **“Ficha a verificar”** (54 de 106). En el panel podés filtrarlos con *Solo a verificar*, completar descripción, uso y dilución con la etiqueta o la ficha técnica oficial de Vonixx, y desmarcar la casilla. Mientras sigan marcados, el cliente ve una descripción general y una invitación a consultar por WhatsApp la ficha completa.

---

## 7. Personalización rápida

- **Colores:** `src/index.css` → bloque `@theme` (`--color-brand-500` es el naranja).
- **Textos del hero:** `src/components/Hero.jsx`.
- **Categorías:** `src/config/categories.js` (si cambiás un `id`, actualizá también los productos).
- **Mensaje de WhatsApp:** `src/lib/whatsapp.js`.
