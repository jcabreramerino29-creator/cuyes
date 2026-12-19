# Encuesta · Cuyes de autor (@caja_de_ideas)

Encuesta anónima, mobile-first, para elegir qué camisetas salen primero. Sitio estático para GitHub Pages; los votos llegan a un Google Sheet por Apps Script (gratis, sin servidor).

```
encuesta-cuyes/
├── index.html
├── styles.css
├── app.js                  ← lista de los 13 diseños (nombre, ubicación, color)
├── config.js               ← URL del Apps Script (único archivo a tocar)
├── assets/mockups/         ← 13 JPG optimizados (~800 KB en total)
├── scripts/optimizar_imagenes.sh
└── google_apps_script/Code.gs
```

## 0. Imágenes
Ya están copiadas. Si cambias algún mockup en `Final_03/02_Mockups/`, vuelve a correr:

```bash
zsh scripts/optimizar_imagenes.sh
```

(Usa `sips`, que ya viene en el Mac: máx. 900 px, JPG calidad 80.)

## 1. Google Sheet + Apps Script (5 min)
1. En Drive: **Nuevo → Hojas de cálculo**. Nómbrala p. ej. «Encuesta cuyes — respuestas».
2. **Extensiones → Apps Script**. Borra lo que haya en `Código.gs` y pega todo `google_apps_script/Code.gs`. Guarda (⌘S).
3. Arriba, elige la función **`configurar`** → **Ejecutar**. Autoriza con tu cuenta (Google avisa «app no verificada»: *Configuración avanzada → Ir a … (no seguro)*; es tu propio script).
   Se crean las pestañas **Respuestas**, **Preferencias** y **Resumen**.
4. (Opcional) Ejecuta **`probarConVotoFalso`** y mira que aparezca una fila. Bórrala después.
5. **Implementar → Nueva implementación** → tipo **Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier persona**
6. **Implementar** → copia la **URL de la aplicación web** (termina en `/exec`).

> Si después cambias `Code.gs`: **Implementar → Gestionar implementaciones → ✏️ → Versión: Nueva versión → Implementar**. Así la URL no cambia.

El Sheet sigue siendo privado: solo tú lo ves. El público solo puede *enviar* votos.

## 2. Conectar la página
En `config.js`:

```js
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/XXXX/exec";
```

Mientras diga `PEGAR_AQUI_URL_EXEC`, la página está en **modo prueba**: aparece una franja negra arriba, los votos se guardan solo en el navegador (`localStorage → cuyes_envios_prueba`) y se ven en la consola. También puedes forzar el modo prueba con `?prueba=1` al final de la URL.

Probar en local:

```bash
cd /Users/aaaa/Documents/David_001/005_Carnavales/encuesta-cuyes && python3 -m http.server 8080
```

y abrir http://localhost:8080

## 3. Publicar en GitHub Pages
1. En github.com: **New repository** → nombre p. ej. `cuyes` → Public → Create.
2. **Add file → Upload files** → arrastra todo el contenido de la carpeta `encuesta-cuyes` (no la carpeta en sí) → Commit.
3. **Settings → Pages** → Source: *Deploy from a branch* → Branch: `main` / `(root)` → Save.
4. En 1–2 minutos queda en `https://TU_USUARIO.github.io/cuyes/`. Ese es el enlace para historias y WhatsApp.

## Cómo leer los resultados (pestaña Resumen)
- **Ranking por diseño:** # votos, promedio ★ y # «sí la compraría», ordenado por promedio.
- **Personas que votaron** y **tallas** (una por persona).
- **¿Cuál prefieres?:** cuántas personas eligieron cada versión en Oficina en Llamas, La Creación del Cuy y Todo Está Bien (datos en la pestaña `Preferencias`).
- **Comentarios por diseño**, **comentarios generales** y **contactos de preventa**.

Todo se actualiza solo con cada voto.

## Detalles
- Cada celular recibe un `session_id` aleatorio en `localStorage`. Si la persona vuelve a entrar ve su resumen; si toca «Cambiar mi voto» y reenvía, el script **reemplaza** sus filas anteriores (nunca duplica).
- El envío usa `fetch` con `mode: "no-cors"` y `Content-Type: text/plain`, sin preflight: funciona en Safari iOS y Chrome Android.
- Ubicación (Frente / Espalda / Pecho + Espalda) y nombres se editan en la lista `DISENOS` al inicio de `app.js`. Si cambias el `id` de un diseño, cambia también en el Sheet (el ranking agrupa por `id`).
- Los grupos de versiones parecidas («¿Cuál prefieres?») están en `GRUPOS`, justo debajo de `DISENOS`.
- Mínimo para enviar: `MIN_CALIFICADOS` en `config.js` (ahora 1).
