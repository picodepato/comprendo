# La expedición de las formas

Desde la copia de Game-Anything: `node harness/cli/ga.mjs serve <carpeta-del-juego>` y abre la URL.
Necesita un navegador con WebGL 2. Idiomas: `?lang=es|en|ca`. Otra partida: `?seed=23`.
Dentro de COMPRENDO: `?hasta=2` deja empezar en el nivel 2 y `?salir=<ruta>` muestra el botón ✕ en el móvil.

Tres niveles de 6 salas: la llanura (2D: ángulos, triángulos, cuadriláteros y polígonos), las terrazas
(áreas) y el templo (volúmenes y elementos de los cuerpos, en 3D). Entre sala y sala eliges puerta
(reto, élite, tesoro u hoguera); al final de cada nivel, un guardián con tres retos seguidos.

| Entrada | Acción |
| --- | --- |
| Clic o toque | Elegir opción, tecla, puerta o herramienta |
| 0–9, Retroceso, Intro | Escribir el número, borrar, Comprobar |
| ← → ↑ ↓ (y RePág/AvPág para el alto) | Construir: mover el vértice o cambiar las medidas |
| 1 / 2 / 3 | Elegir puerta o herramienta |
| ↶ ↷ o arrastrar | Girar el cuerpo en el templo |
| Esc | Pausa |

Los modelos se generan con Sculta: `sculta/*.sculta` → `sculta/out/*.glb` → `game/assets/models/*.json` (`tools/glb2json.mjs`).
