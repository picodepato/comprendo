# Justo la porción — env card

Capacidad: componer exactamente la fracción pedida sumando porciones de pizzas cortadas con distintos denominadores (K1–K4), reconocer equivalencias (1/2 = 2/4) y no malgastar pizza a lo largo de 5 oleadas.

Usa `ga env` o `ga arena`. Tres niveles cambian corazones y pizza de margen (4/+2, 3/+1, 3/+0). La observación incluye la cola visible, las pizzas, el plato y las ofertas; excluye el generador de oleadas futuras. El verificador por reglas da éxito si se aguantan las 5 oleadas con corazones > 0. Línea base informada: `agents/informed.mjs` (búsqueda de suma exacta). Aleatoria: gana 0/200 en simulación; informada: ~178/200 en nivel 1.
