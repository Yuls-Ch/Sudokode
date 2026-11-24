"""
solver.py - Resolución de Sudoku mediante backtracking.
"""

from core.board import copiar
from core.rules import candidatos, conflictos


def _tablero_valido(grid):
    return (
        len(grid) == 9
        and all(len(fila) == 9 for fila in grid)
        and all(
            type(n) is int and 0 <= n <= 9
            for fila in grid for n in fila
        )
        and not conflictos(grid)
    )


def _elegir_celda(grid, estrategia):
    mejor = None

    for fila in range(9):
        for col in range(9):
            if grid[fila][col] == 0:
                opciones = sorted(candidatos(grid, fila, col))

                if estrategia == "backtracking":
                    return fila, col, opciones

                if mejor is None or len(opciones) < len(mejor[2]):
                    mejor = (fila, col, opciones)

                if not opciones:
                    return mejor

    return mejor


def resolver(grid, estrategia="backtracking"):
    """Devuelve un tablero resuelto o None si no tiene solución."""

    if estrategia not in ("backtracking", "mrv", "propagacion"):
        raise ValueError("Estrategia no reconocida.")

    if not _tablero_valido(grid):
        return None

    tablero = copiar(grid)

    if estrategia == "propagacion":
        from core.constraints import resolver_propagacion
        return resolver_propagacion(tablero)

    def backtracking():
        celda = _elegir_celda(tablero, estrategia)

        if celda is None:
            return True

        fila, col, opciones = celda

        for n in opciones:
            tablero[fila][col] = n

            if backtracking():
                return True

            tablero[fila][col] = 0

        return False

    if backtracking():
        return tablero

    return None


def contar_soluciones(grid, limite=2, estrategia="mrv"):
    """Cuenta las soluciones hasta alcanzar el límite indicado."""

    if estrategia not in ("backtracking", "mrv"):
        raise ValueError("Estrategia no reconocida.")

    if limite <= 0 or not _tablero_valido(grid):
        return 0

    tablero = copiar(grid)
    total = 0

    def buscar():
        nonlocal total

        if total >= limite:
            return

        celda = _elegir_celda(tablero, estrategia)

        if celda is None:
            total += 1
            return

        fila, col, opciones = celda

        for n in opciones:
            tablero[fila][col] = n
            buscar()
            tablero[fila][col] = 0

            if total >= limite:
                break

    buscar()

    return total
