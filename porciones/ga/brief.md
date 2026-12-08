# Justo la porción — brief

## Palabras del dueño (literal)

> Me gustaría que hiciésemos una prueba para crear un juego de esta misma manera, utilizando estas reglas. Así que bueno, descárgalo, prepáralo y vamos a hacer una prueba aquí para crear un juego cortito para aprender las fracciones que sea roguelike.

[clarify reply]

> Mecánica: Pizza-defensa por oleadas · Edad: 1.º-2.º ESO (Recomendado) · Estilo: Chunky 8-bit (Recomendado) · Destino: Dentro de COMPRENDO (Recomendado)

[options chosen]

- Mecánica — «Pizza-defensa por oleadas»: Cortas pizzas o barras en partes para dar a cada monstruo la porción exacta que pide; oleadas cada vez más difíciles con mejoras entre ellas.
- Edad — «1.º-2.º ESO»: Suma y resta con distinto denominador, equivalentes y comparar. Encaja con mates/ y Dragones de COMPRENDO.
- Estilo — «Chunky 8-bit»: Píxel grande, colores vivos, aspecto de roguelike clásico.
- Destino — «Dentro de COMPRENDO»: Carpeta nueva en la rama de trabajo, con XP de la web y botón en Practicar. Sin PR.

## Defaults anunciados (sin respuesta, `assumed`)

- Default: dominio = sumar y comparar fracciones con denominadores 2–12 y fracciones equivalentes. Fuera: decimales, porcentajes, multiplicar y dividir fracciones.
- Default: juego pequeño y completo, una partida de 5–8 minutos (5 oleadas).
- Default: español primero, también inglés y catalán (`?lang=`); móvil y ordenador, táctil y ratón.
- Default: arte hecho con código, sin imágenes generadas por IA.

## Pitch

Eres la pizzera de un local asediado por monstruos hambrientos. Cada monstruo pide **justo** una porción (por ejemplo 5/6 de pizza). Cortas pizzas con los cortadores que tienes (mitades, cuartos…) y juntas porciones en el plato. Si le das de menos, muerde la puerta; si le das de más, también se enfada y has tirado pizza. Entre oleadas eliges una mejora (un cortador nuevo, un cuchillo que parte cada porción en dos, otra mesa…). Las pizzas son limitadas.

**Regla sorprendente (hook):** el monstruo que pide 1/2 se come encantado 2/4 o 3/6 — y si no tienes cortador de sextos, 1/2 + 1/3 también son 5/6.
**Gran momento:** el Glotón final pide más de una pizza (p. ej. 7/6) y hay que juntar trozos de dos pizzas cortadas distinto.

## Referencia (protocolo de aceptación)

- Género: roguelite por oleadas con draft de mejoras entre rondas (teardown `ga-game-design/teardowns` de card-roguelite / tower-defense).
- Mecanismo: recurso escaso (pizza) + composición exacta + elegir 1 de 3 mejoras.
- Momento de comparación: la primera elección de mejora tras la oleada 1, y la oleada del Glotón.
- Plantilla Game-Anything: `card-roguelite`, pack `chunky-8bit` (preview).
