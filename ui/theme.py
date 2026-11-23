LIME = "#C3F913"
WHITE = "#FFFFFF"
BLACK = "#0B0B0C"

def mix(c1: str, c2: str, t: float) -> str:
    a = [int(c1[i:i + 2], 16) for i in (1, 3, 5)]
    b = [int(c2[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x) * t):02X}" for x, y in zip(a, b))

# Neutros derivados de BLACK / WHITE
SURFACE = mix(BLACK, WHITE, 0.07)     # tarjetas
SURFACE_2 = mix(BLACK, WHITE, 0.12)   # barra superior, botones
BORDER = mix(BLACK, WHITE, 0.20)
MUTED = mix(BLACK, WHITE, 0.55)       # texto secundario
CELL_A = mix(BLACK, WHITE, 0.05)      # bloques alternos del tablero
CELL_B = mix(BLACK, WHITE, 0.11)

# Color funcional
DANGER = "#FF5C5C"
DANGER_DARK = "#B00020"
