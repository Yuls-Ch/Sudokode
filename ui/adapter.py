import random

PISTAS = {"Fácil": 40, "Medio": 32, "Difícil": 26}


def nueva_partida(nivel: str):
    solucion = [[0] * 9 for _ in range(9)]
    _llenar(solucion)
    puzzle = [fila[:] for fila in solucion]
    celdas = [(r, c) for r in range(9) for c in range(9)]
    random.shuffle(celdas)
    for r, c in celdas[: 81 - PISTAS.get(nivel, 32)]:
        puzzle[r][c] = 0
    return puzzle, solucion


def conflictos(grid):
    malas = set()
    for r in range(9):
        for c in range(9):
            v = grid[r][c]
            if not v:
                continue
            for rr in range(9):
                for cc in range(9):
                    if (rr, cc) != (r, c) and grid[rr][cc] == v and (
                        rr == r or cc == c or (rr // 3 == r // 3 and cc // 3 == c // 3)
                    ):
                        malas.add((r, c))
    return malas


# ---- Provisional: generador aleatorio SIN garantía de solución única ----
def _permitido(g, r, c, n):
    if n in g[r] or any(g[i][c] == n for i in range(9)):
        return False
    br, bc = r // 3 * 3, c // 3 * 3
    return all(g[br + i][bc + j] != n for i in range(3) for j in range(3))


def _llenar(g):
    for i in range(81):
        r, c = divmod(i, 9)
        if g[r][c] == 0:
            nums = list(range(1, 10))
            random.shuffle(nums)
            for n in nums:
                if _permitido(g, r, c, n):
                    g[r][c] = n
                    if _llenar(g):
                        return True
                    g[r][c] = 0
            return False
    return True