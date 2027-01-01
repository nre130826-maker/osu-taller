# Esencial · Taller

Fotos de esqueletos, productos en proceso y productos terminados.

| Capa | Dónde | Qué hace |
|---|---|---|
| Memoria | Google Sheet + Drive | Fichas, estilos y fotos |
| Cerebro | `apps-script/Code.gs` | Guarda, consulta y organiza las fotos en carpetas |
| Vista | GitHub Pages (`index.html`) | Tomar fotos, armar productos y verlos en 3D |

## Instalación

### 1. Apps Script
1. En https://script.google.com crea un **proyecto nuevo** y pega `apps-script/Code.gs`.
2. Elige la función **`setup`** y toca **Ejecutar**. Acepta los permisos. Crea la carpeta `Esencial Taller` en Drive con el Sheet.
3. En el **registro de ejecución** aparecen los enlaces al Sheet y a las fotos.
4. **Implementar › Nueva implementación › Aplicación web**: ejecutar como *yo*, acceso *cualquier usuario*. Copia la dirección que termina en `/exec`.

Cada cambio al código necesita *Gestionar implementaciones › Editar › Nueva versión*.

### 2. Página
1. En el repositorio: **Settings › Pages** › rama `main`, carpeta `/ (root)`.
2. La dirección del Apps Script está en `config.js`. Con **Conexión** cada persona pone su nombre. Con `?demo` al final de la dirección se abre un modo de prueba que no guarda nada.
3. Para otro celular, usa **Conexión › Copiar enlace para otro celular**. Quien tenga ese enlace puede ver y cambiar todo.

**Por ahora no hay clave:** quien tenga la dirección puede ver, cambiar y borrar. Para activarla, pon `PEDIR_CLAVE = true` en `Code.gs`, ejecuta `verClave` y publica una versión nueva. La clave no debe ir en este repositorio, que es público.

## Hojas

| Hoja | Contenido |
|---|---|
| Esqueletos | Tipo, espaldar fijo o reclinable, brazo, puestos y medidas |
| Productos | Esqueleto que usa (`IDEsqueleto`), asiento, estilo del espaldar, tela, color, pedido y etapa |
| Fotos | Ficha a la que pertenece, etapa y enlace al archivo de Drive |
| Opciones | Listas de tipos y estilos. Se pueden agregar desde la página o aquí |

La columna `Modelo3D` de Opciones le dice al visor cómo dibujar cada estilo:
`textura=cuadros`, `capitone`, `canales` o `liso`; `cojines=si`; `entera=si` (colchoneta de una sola pieza);
`brazo=recto`, `curvo` o `ninguno`; `espaldar=fijo` o `reclinable`. Vacía, el estilo se guarda pero no cambia el 3D.

## Despiece

Todo empieza en la pestaña **Despiece**: se elige cómo es el mueble, se corrige y se guarda en **Esqueletos** o en **Productos**.
Al guardar un producto se guarda también su esqueleto, o se le asigna uno que ya exista.

### Despiece desde una foto

En la página de Claude se sube la foto, se revisa el despiece y se toca **Descargar para el taller**. El archivo `.json` trae el despiece y la foto.
En la pestaña Despiece se sube con **Subir archivo** y se guarda en Esqueletos o en Productos. Funciona con cualquier mueble y no tiene costo aparte.
En el Sheet queda en la columna `Despiece`, como primer elemento con `id: "modelo"`.

### Mallas moldeadas

Una pieza puede llevar `malla: "archivo/número"`: el visor carga `mallas/archivo.bin` (modelado en Blender con simulación de tela) y usa esa forma en lugar de la sencilla.
Con una `e` al final (`"alemana-poltrona/0e"`) la pieza va en espejo. Si el archivo no carga, se ve la forma sencilla. Al volver a generar un archivo, sube el número `?v=` de `pideMalla` en `despiece.html`.

Los moldes de Blender están en `moldes/` (Python con el paquete `bpy`).

### Salas por partes

Los esqueletos llamados `Sala Londres · Parte A · Sofá cama`, `Sala Londres · Parte B · ...` o `Sala Ferrari · Completa` se agrupan en una sola tarjeta y se enlazan entre sí.
El nombre de la sala debe ser igual en todas sus partes. El producto se enlaza por el esqueleto que usa.

La pestaña muestra el mueble por etapas: esqueleto, suspensión, espumado y tapizado. Al tocar una pieza se puede agregar
madera o espuma en ese punto, unirla, duplicarla, quitarla o cambiar sus medidas. Los cambios se guardan en la columna `Despiece`
de la ficha. Los de un esqueleto pasan a todos sus productos.

Las fotos quedan en `Esencial Taller/Esqueletos/<nombre>` y `Esencial Taller/Productos/<nombre>`. Borrar una foto la manda a la papelera de Drive.
