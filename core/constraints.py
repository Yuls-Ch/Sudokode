from typing import Dict, List, Optional, Set, Tuple

Coord = Tuple[int, int]
Board = List[List[int]]
Domains = Dict[Coord, Set[int]]


def get_peers(row: int, col: int) -> Set[Coord]:
    peers: Set[Coord] = set()
    for i in range(9):
        if i != col:
            peers.add((row, i))
        if i != row:
            peers.add((i, col))

    box_row = (row // 3) * 3
    box_col = (col // 3) * 3
    for r in range(box_row, box_row + 3):
        for c in range(box_col, box_col + 3):
            if (r, c) != (row, col):
                peers.add((r, c))

    return peers


def compute_domains(board: Board) -> Optional[Domains]:
    domains: Domains = {}
    for r in range(9):
        for c in range(9):
            if board[r][c] == 0:
                used = {
                    board[pr][pc]
                    for pr, pc in get_peers(r, c)
                    if board[pr][pc] != 0
                }
                candidates = set(range(1, 10)) - used
                if not candidates:
                    return None
                domains[(r, c)] = candidates
    return domains


def propagate(board: Board, domains: Optional[Domains] = None) -> Tuple[bool, Board, Domains]:
    grid = [row[:] for row in board]
    current_domains = compute_domains(grid) if domains is None else {k: set(v) for k, v in domains.items()}
    if current_domains is None:
        return False, grid, {}

    changed = True
    while changed:
        changed = False
        singles = [cell for cell, vals in current_domains.items() if len(vals) == 1]

        for r, c in singles:
            if (r, c) not in current_domains or grid[r][c] != 0:
                continue
            val = next(iter(current_domains[(r, c)]))
            grid[r][c] = val
            del current_domains[(r, c)]
            changed = True

            for pr, pc in get_peers(r, c):
                if (pr, pc) in current_domains:
                    current_domains[(pr, pc)].discard(val)
                    if len(current_domains[(pr, pc)]) == 0:
                        return False, grid, current_domains

    return True, grid, current_domains


def select_mrv_cell(domains: Domains) -> Optional[Coord]:
    if not domains:
        return None
    return min(domains.keys(), key=lambda cell: len(domains[cell]))


def resolver_propagacion(board: Board) -> Optional[Board]:
    from .rules import conflictos

    if conflictos(board):
        return None

    def buscar(actual: Board) -> Optional[Board]:
        ok, parcial, dominios = propagate(actual)
        if not ok:
            return None

        if not dominios:
            return parcial

        celda = select_mrv_cell(dominios)
        if celda is None:
            return parcial

        for valor in sorted(dominios[celda]):
            copia = [fila[:] for fila in parcial]
            copia[celda[0]][celda[1]] = valor
            resuelto = buscar(copia)
            if resuelto is not None:
                return resuelto

        return None

    return buscar([fila[:] for fila in board])
