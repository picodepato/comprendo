# Contrato Game-Anything de «Justo la porción»

Estos archivos son el «contrato» con el que se hizo el juego siguiendo el método de
[Game-Anything](https://github.com/HKUDS/Game-Anything) (no lleva IA dentro: son reglas, plantillas y pruebas).
La web no los usa; están aquí para poder seguir mejorando el juego con el mismo método.

- `ga.json`: ficha del juego (idiomas es/en/ca, plataformas, casos de animación, espacios de observación y acciones).
- `requirements.json`: lo que se pidió (roguelite corto de fracciones, 1.º–2.º ESO, pixel art, dentro de COMPRENDO).
- `design/knowledge.json`: las 4 reglas de mates que enseña (K1 parte de un todo, K2 equivalentes, K3 sumar con distinto denominador, K4 comparar) con sus errores típicos.
- `design/levels.json`: los 3 tramos (práctica, oleadas 2–3, oleadas 4–5 con el Glotón) y la dificultad prevista.
- `agents/`: el jugador «informado» que usan las pruebas automáticas.
- `production/checkpoints.json`: los visto bueno del método (estilo aprobado; prueba del prototipo pendiente).

Para volver a verificar: monta un paquete con estos archivos y el juego en `game/`
(`cp -r porciones/ga paquete && cp -r porciones/juego paquete/game`), genera `game/data/rules.json` con la config de
`rules.js` y ejecuta `ga verify paquete` con el CLI de Game-Anything.
