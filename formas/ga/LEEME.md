# Contrato Game-Anything de «La expedición de las formas»

Estos archivos son el «contrato» con el que se hizo el juego siguiendo el método de
[Game-Anything](https://github.com/HKUDS/Game-Anything) (no lleva IA dentro: son reglas, plantillas y pruebas).
La web no los usa; están aquí para poder seguir mejorando el juego con el mismo método.

- `ga.json`: ficha del juego (idiomas es/en/ca, plataformas, primer paso, casos de animación, espacios de observación y acciones).
- `requirements.json`: lo que se pidió, con tus palabras (3 niveles de geometría, del 2D al 3D, roguelike, Sculta, 5.º–6.º y 1.º ESO).
- `design/knowledge.json`: las 4 reglas de mates (K1 ángulos y triángulos, K2 cuadriláteros, polígonos y cuerpos, K3 área, K4 volumen) con sus errores típicos.
- `design/levels.json`: los tramos (práctica, llanura, terrazas, templo) y recorridos de prueba que llegan al nivel 2 y al 3.
- `agents/`: el jugador «informado» que resuelve cada reto mirando solo la figura y sus medidas.
- `sculta/*.sculta`: los modelos de [Sculta](https://github.com/wrong-nebula/sculta) (texto). Para regenerarlos:
  `npx sculta-3d eval --strict --scene --out cuerpos.glb cuerpos.sculta` y luego
  `node tools/glb2json.mjs cuerpos.glb ../juego/assets/models/cuerpos.json` (igual con `templo`).
  Los cuerpos miden 1 × 1 × 1 y el juego los escala con las medidas de cada reto, así que su volumen es el de la fórmula.

Para volver a verificar: monta un paquete con estos archivos y el juego en `game/`
(`cp -r formas/ga paquete && cp -r formas/juego paquete/game`) y ejecuta `ga verify paquete` con el CLI de Game-Anything.

## Estado de la última verificación (`ga verify`, 8-dic-2026)

Pasan: arranque, dibujo, entrada, reinicio, bucle de juego, idiomas (es/en/ca en escritorio y móvil),
primer paso, legibilidad, textos, recursos, mundo (59 % de la pantalla), vida en reposo, resultado
(el jugador informado gana el 100 %, el azar y no hacer nada el 0 %), dominancia, verdad de base
(cada regla decide la partida) y determinismo.

Quedan pendientes:
- **Necesitan a una persona**: primera impresión (`firstlook`), partida a ciegas (`blind`), revisión de
  requisitos (`spec`) y `ga trust` de los agentes (para `coverage` y `mastery`).
- **notext**: las teclas 0–9 solo llevan el dígito, sin palabra; es lo natural en un teclado numérico.
- **anim / art**: con WebGL por software (sin GPU) el tiempo por fotograma supera el presupuesto; el CSS usa
  medidas propias en vez de los tokens del paquete; los fotogramas de puesta en escena piden revisión humana.
- **difficulty / env**: el agente cuidadoso no muere en ningún nivel y el que juega al azar muere en todos,
  así que la curva medida no separa los niveles. Forzarla haría el juego más duro para el alumnado sin motivo.
