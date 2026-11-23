"""
Representación del tablero.

Convención del proyecto (TODOS la respetan):
    grid = list[list[int]]  de 9x9.   0 = casilla vacía, 1..9 = valor.
"""


def crear_vacio():
    """Devuelve un grid 9x9 lleno de ceros."""
    raise NotImplementedError


def copiar(grid):
    """Copia profunda del grid (no compartir filas entre copias)."""
    raise NotImplementedError


def desde_texto(texto):
    """Convierte 81 caracteres ('.' o '0' = vacío) en grid. Útil para casos de prueba."""
    raise NotImplementedError


def a_texto(grid):
    """Inverso de desde_texto: 81 caracteres."""
    raise NotImplementedError


def mostrar(grid):
    """Imprime el tablero en consola con separadores de subcuadrícula (para la demostración)."""
    raise NotImplementedError