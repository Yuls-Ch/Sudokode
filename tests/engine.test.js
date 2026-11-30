/* Pruebas del motor web. Ejecutar: node --test tests/engine.test.js */
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const E = require("../web/js/engine.js");

const EJEMPLO =
  "530070000600195000098000060800060003400803001700020006060000280000419005000080079";

test("parseBoard y boardToString son inversos", () => {
  const tablero = E.parseBoard(EJEMPLO);
  assert.equal(tablero.length, 81);
  assert.equal(E.boardToString(tablero).length, 81);
  assert.deepEqual(E.parseBoard(E.boardToString(tablero)), tablero);
  assert.throws(() => E.parseBoard("123"));
});

test("validar detecta conflictos en fila, columna y caja", () => {
  const tablero = E.parseBoard(EJEMPLO);
  assert.equal(E.validar(tablero).conflictos.length, 0);

  tablero[1] = 5; // repite el 5 de la fila 0
  const resultado = E.validar(tablero);
  assert.ok(resultado.conflictos.length >= 2);
  assert.equal(resultado.valido, false);
  assert.equal(resultado.reglas.filasOk, false);
});

test("las tres estrategias resuelven y respetan las pistas", () => {
  const puzzle = E.parseBoard(EJEMPLO);

  for (const estrategia of E.ESTRATEGIAS) {
    const resultado = E.resolver(puzzle, estrategia);
    assert.equal(resultado.ok, true, estrategia);
    assert.equal(E.validar(resultado.solucion).valido, true, estrategia);

    for (let i = 0; i < 81; i++) {
      if (puzzle[i] !== 0) {
        assert.equal(resultado.solucion[i], puzzle[i], estrategia);
      }
    }
  }
});

test("MRV y propagación usan menos nodos que backtracking", () => {
  const puzzle = E.parseBoard(EJEMPLO);
  const clasico = E.resolver(puzzle, "backtracking");
  const mrv = E.resolver(puzzle, "mrv");
  const propagacion = E.resolver(puzzle, "propagacion");

  assert.ok(mrv.nodos < clasico.nodos);
  assert.ok(propagacion.nodos <= mrv.nodos);
});

test("conteo de soluciones con corte en 2", () => {
  const unico = E.contarSoluciones(E.parseBoard(EJEMPLO), 2, "propagacion");
  assert.equal(unico.total, 1);

  const vacio = E.contarSoluciones(E.tableroVacio(), 2, "mrv");
  assert.equal(vacio.total, 2);

  const conConflicto = E.parseBoard(EJEMPLO);
  conConflicto[1] = 5;
  assert.equal(E.contarSoluciones(conConflicto, 2).total, 0);
});

test("conteo MRV y con propagación coinciden", () => {
  const puzzle = E.parseBoard(EJEMPLO);
  for (let i = 0; i < 81; i += 7) puzzle[i] = 0;
  const a = E.contarSoluciones(puzzle, 50, "mrv");
  const b = E.contarSoluciones(puzzle, 50, "propagacion");
  assert.equal(a.total, b.total);
});

test("el generador produce puzzles válidos, con pistas objetivo y solución única", () => {
  for (const nivel of Object.keys(E.PISTAS)) {
    const generado = E.generarPuzzle(nivel);

    assert.equal(E.validar(generado.solucion).valido, true, nivel);
    assert.equal(generado.pistas, E.PISTAS[nivel], nivel);
    assert.equal(generado.unica, true, nivel);
    assert.equal(E.contarSoluciones(generado.puzzle, 2, "propagacion").total, 1);

    const resuelto = E.resolver(generado.puzzle, "mrv");
    assert.equal(resuelto.ok, true, nivel);
    assert.deepEqual(resuelto.solucion, generado.solucion, nivel);
  }
});
