"""
Reglas del Sudoku (filas, columnas, subcuadrículas).

Estas funciones las usan el solver, el generador y la UI.
"""


def candidatos(grid, fila, col):
    """set[int] de valores 1..9 que se pueden poner en (fila, col) sin romper reglas."""
    raise NotImplementedError


def es_valido_movimiento(grid, fila, col, n):
    """True si poner n en (fila, col) no repite n en su fila, columna ni subcuadrícula."""
    raise NotImplementedError


def conflictos(grid):
    """set[(fila, col)] de casillas que rompen alguna regla. La UI lo usa para pintar errores."""
    raise NotImplementedError


def esta_completo(grid):
    """True si no hay ceros."""
    raise NotImplementedError


def es_solucion_valida(grid):
    """True si el grid está completo y no tiene conflictos."""
    raise NotImplementedError