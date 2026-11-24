"""
Reglas del Sudoku (filas, columnas, subcuadrículas).

Estas funciones las usan el solver, el generador y la UI.
"""


def candidatos(grid, fila, col): 
    if grid[fila][col] != 0:
        return set()
    return {n for n in range(1, 10) if es_valido_movimiento(grid, fila, col, n)}


def es_valido_movimiento(grid, fila, col, n): 
    if type(n) is not int or not 1 <= n <= 9:
        return False
    for i in range(9):
        if i != col and grid[fila][i] == n:
            return False
        if i != fila and grid[i][col] == n:
            return False
    inicio_fila = fila // 3 * 3
    inicio_col = col // 3 * 3
    for f in range(inicio_fila, inicio_fila + 3):
        for c in range(inicio_col, inicio_col + 3):
            if (f, c) != (fila, col) and grid[f][c] == n:
                return False
    return True


def conflictos(grid): 
    errores = set()
    for fila in range(9):
        for col in range(9):
            n = grid[fila][col]
            if n != 0 and not es_valido_movimiento(grid, fila, col, n):
                errores.add((fila, col))
    return errores


def esta_completo(grid): 
    return all(0 not in fila for fila in grid)


def es_solucion_valida(grid): 
    return (len(grid) == 9 and all(len(fila) == 9 for fila in grid)
            and esta_completo(grid) and not conflictos(grid))
