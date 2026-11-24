"""
Generador de tableros válidos. - después de rules-board
"""

import random

from .board import copiar, crear_vacio
from .rules import es_valido_movimiento


PISTAS = {"Fácil": 40, "Medio": 32, "Difícil": 26}


def _buscar(grid, vacias, indice, numeros, limite, guardar): 
    if indice == len(vacias):
        return 1

    fila, col = vacias[indice]
    total = 0
    for n in numeros:
        if es_valido_movimiento(grid, fila, col, n):
            grid[fila][col] = n
            total += _buscar(grid, vacias, indice + 1, numeros, limite - total, guardar)
            if guardar and total:
                return total
            grid[fila][col] = 0
            if total == limite:
                break
    return total


def generar_completo(): 
    grid = crear_vacio()
    numeros = list(range(1, 10))
    random.shuffle(numeros)
    vacias = [(f, c) for f in range(9) for c in range(9)] 
    primera = numeros[:]
    random.shuffle(primera)
    grid[0] = primera
    _buscar(grid, vacias[9:], 0, numeros, 1, True)
    return grid


def generar_puzzle(nivel): 
    objetivo = PISTAS.get(nivel, 32)
    solucion = generar_completo()
    celdas = [(f, c) for f in range(9) for c in range(9)]
    while True:
        puzzle = copiar(solucion)
        vacias = []
        random.shuffle(celdas)
        for fila, col in celdas:
            puzzle[fila][col] = 0
            vacias.append((fila, col)) 
            orden = sorted(vacias)
            if _buscar(puzzle, orden, 0, range(1, 10), 2, False) == 1:
                if 81 - len(vacias) == objetivo:
                    return puzzle, solucion
            else:
                puzzle[fila][col] = solucion[fila][col]
                vacias.pop()
 