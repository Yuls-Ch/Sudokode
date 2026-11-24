from core.board import crear_vacio
from core.rules import conflictos, es_solucion_valida
from core.generator import generar_puzzle


def test_board_crea_tablero_vacio():
    tablero = crear_vacio()
    assert tablero == [[0] * 9 for _ in range(9)]


def test_rules_detecta_repetidos():
    tablero = crear_vacio()
    tablero[0][0] = 7
    tablero[0][5] = 7
    assert conflictos(tablero) == {(0, 0), (0, 5)}


def test_generator_crea_puzzle_facil():
    puzzle, solucion = generar_puzzle("Fácil")
    assert es_solucion_valida(solucion)
    assert sum(celda != 0 for fila in puzzle for celda in fila) == 40