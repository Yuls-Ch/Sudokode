import random

from .board import copiar, crear_vacio
from .rules import es_valido_movimiento
from .solver import contar_soluciones

PISTAS = {"Fácil": 40, "Medio": 32, "Difícil": 26}

def generar_completo():
    grid = crear_vacio()

    def llenar():
        mejor = None

        for fila in range(9):
            for col in range(9):
                if grid[fila][col] != 0:
                    continue
                opciones = [
                    n for n in range(1, 10)
                    if es_valido_movimiento(grid, fila, col, n)
                ]
                if mejor is None or len(opciones) < len(mejor[0]):
                    mejor = (opciones, fila, col)
                if not opciones:
                    return False
                if len(opciones) == 1:
                    break
            if mejor is not None and len(mejor[0]) == 1:
                break

        if mejor is None:
            return True

        opciones, fila, col = mejor
        random.shuffle(opciones)
        for n in opciones:
            grid[fila][col] = n
            if llenar():
                return True
            grid[fila][col] = 0

        return False

    llenar()
    return grid


def generar_puzzle(nivel):
    objetivo = PISTAS.get(nivel, 32)
    mejor = None

    for _ in range(4):
        solucion = generar_completo()
        puzzle = copiar(solucion)
        posiciones = list(range(81))
        random.shuffle(posiciones)
        pistas = 81

        for indice in posiciones:
            if pistas <= objetivo:
                break

            fila, col = divmod(indice, 9)
            respaldo = puzzle[fila][col]
            puzzle[fila][col] = 0

            if contar_soluciones(puzzle, limite=2) == 1:
                pistas -= 1
            else:
                puzzle[fila][col] = respaldo

        if mejor is None or pistas < mejor[0]:
            mejor = (pistas, puzzle, solucion)

        if pistas == objetivo:
            break

    _, puzzle, solucion = mejor
    return puzzle, solucion
