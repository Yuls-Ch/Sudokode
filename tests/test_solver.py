import unittest

from core.board import desde_texto, copiar, crear_vacio
from core.rules import es_solucion_valida
from core.solver import resolver, contar_soluciones


class TestSolver(unittest.TestCase):

    def setUp(self):
        self.grid = desde_texto(
            "530070000"
            "600195000"
            "098000060"
            "800060003"
            "400803001"
            "700020006"
            "060000280"
            "000419005"
            "000080079"
        )

    def test_backtracking(self):
        solucion = resolver(self.grid)
        self.assertIsNotNone(solucion)
        self.assertTrue(es_solucion_valida(solucion))

    def test_mrv(self):
        solucion = resolver(self.grid, estrategia="mrv")
        self.assertIsNotNone(solucion)
        self.assertTrue(es_solucion_valida(solucion))

    def test_propagacion(self):
        solucion = resolver(self.grid, estrategia="propagacion")
        self.assertIsNotNone(solucion)
        self.assertTrue(es_solucion_valida(solucion))

    def test_estrategia_desconocida(self):
        with self.assertRaises(ValueError):
            resolver(self.grid, estrategia="aleatoria")

    def test_solucion_unica(self):
        self.assertEqual(contar_soluciones(self.grid), 1)

    def test_multiples_soluciones(self):
        grid = crear_vacio()
        self.assertEqual(contar_soluciones(grid, limite=2), 2)

    def test_tablero_invalido(self):
        grid = copiar(self.grid)
        grid[0][1] = 5
        self.assertIsNone(resolver(grid))
        self.assertEqual(contar_soluciones(grid), 0)

    def test_no_modificar_original(self):
        original = copiar(self.grid)
        resolver(self.grid)
        contar_soluciones(self.grid)
        self.assertEqual(self.grid, original)

    def test_respetar_pistas(self):
        solucion = resolver(self.grid)
        self.assertIsNotNone(solucion)

        for fila in range(9):
            for col in range(9):
                if self.grid[fila][col] != 0:
                    self.assertEqual(
                        solucion[fila][col],
                        self.grid[fila][col]
                    )


if __name__ == "__main__":
    unittest.main()
