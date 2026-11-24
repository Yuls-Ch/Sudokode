"""
Representación del tablero.

Convención del proyecto (TODOS la respetan):
    grid = list[list[int]]  de 9x9.   0 = casilla vacía, 1..9 = valor.
"""


def crear_vacio(): 
    return [[0] * 9 for _ in range(9)]


def copiar(grid): 
    return [fila[:] for fila in grid]


def desde_texto(texto): 
    if len(texto) != 81:
        raise ValueError("El tablero debe tener 81 caracteres.")
    grid = crear_vacio()
    for i, caracter in enumerate(texto):
        if caracter not in ".0123456789":
            raise ValueError("Solo se admiten puntos y dígitos del 0 al 9.")
        if caracter != ".":
            grid[i // 9][i % 9] = int(caracter)
    return grid


def a_texto(grid): 
    return "".join(str(valor) for fila in grid for valor in fila)


def mostrar(grid): 
    for i, fila in enumerate(grid):
        if i in (3, 6):
            print("------+-------+------")
        celdas = [str(valor) if valor else "." for valor in fila]
        grupos = [" ".join(celdas[j:j + 3]) for j in (0, 3, 6)]
        print(" | ".join(grupos))
