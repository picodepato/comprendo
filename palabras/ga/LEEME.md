# Contrato Game-Anything de «La forja de palabras»

Estos archivos son el «contrato» con el que se hizo el juego siguiendo el método de
[Game-Anything](https://github.com/HKUDS/Game-Anything) (no lleva IA dentro: son reglas, plantillas y pruebas).
La web no los usa; están aquí para poder seguir mejorando el juego con el mismo método.

- `ga.json`: ficha del juego (solo español, plataformas, primer paso, casos de animación, espacios de observación y acciones).
- `requirements.json`: lo que se pidió, con tus palabras (formación de palabras de 1.º ESO, roguelite de cartas, pixel art, solo en español).
- `design/knowledge.json`: las 7 reglas (K1 lexema y morfemas, K2 derivación, K3 composición, K4 parasíntesis,
  K5 familia léxica, K6 apreciativos, K7 siglas, acrónimos y acortamientos) con sus errores típicos.
- `design/levels.json`: los tramos (práctica, taller, mina, horno, cumbre) y recorridos de prueba que llegan a cada zona.
- `agents/`: el jugador «informado» que resuelve cada reto mirando solo lo que se ve en pantalla y un léxico.

Para volver a verificar: monta un paquete con estos archivos y el juego en `game/`
(`cp -r palabras/ga paquete && cp -r palabras/juego paquete/game`) y ejecuta `ga verify paquete` con el CLI de Game-Anything.

## Estado de la verificación (8-dic-2026)

Verificación ligera (acordada para ir más rápido). Pasan: reinicio, primer paso, legibilidad, textos y
usabilidad (botones de 44 px como mínimo, nada fuera de la pantalla en el móvil). El jugador informado
gana 200 de 200 partidas en cada dificultad y el azar ninguna. Partidas completas en el navegador
(escritorio y móvil) sin errores.

Decisiones:
- Sin modo de «movimiento reducido»: la escena se anima siempre (lo pidió la persona que encarga el juego).
- No se pasaron las pruebas que necesitan a una persona (`firstlook`, `blind`, `spec`, `ga trust`) ni la de animación.
