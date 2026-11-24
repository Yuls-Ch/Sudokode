from core.constraints import compute_domains, propagate, select_mrv_cell


def make_empty_board():
    return [[0 for _ in range(9)] for _ in range(9)]


def test_mrv_picks_cell_with_fewest_candidates():
    board = make_empty_board()
    for col in range(8):
        board[0][col] = col + 1

    domains = compute_domains(board)
    assert domains is not None
    chosen = select_mrv_cell(domains)
    assert chosen == (0, 8)
    assert domains[(0, 8)] == {9}


def test_propagate_detects_contradiction():
    board = make_empty_board()
    for col in range(8):
        board[0][col] = col + 1
    board[1][8] = 9  # Bloquea el 9 en la columna 8, dejando (0, 8) sin candidatos

    ok, _, _ = propagate(board)
    assert not ok
