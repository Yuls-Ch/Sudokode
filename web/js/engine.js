
(function (root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.SudokuEngine = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const CELLS = 81;

  // Máscaras de bits: el dígito n se representa con el bit n (2..512).
  const BIT = new Int16Array(10);
  for (let n = 1; n <= 9; n++) BIT[n] = 1 << n;
  const ALL_DIGITS = 0b1111111110; // bits 1..9 encendidos

  const VALUE_BY_BIT = new Int8Array(1024);
  for (let n = 1; n <= 9; n++) VALUE_BY_BIT[BIT[n]] = n;

  const ROW_OF = new Uint8Array(CELLS);
  const COL_OF = new Uint8Array(CELLS);
  const BOX_OF = new Uint8Array(CELLS);

  const UNITS = []; // 27 unidades: 9 filas, 9 columnas, 9 cajas
  for (let r = 0; r < 9; r++) {
    const fila = [];
    for (let c = 0; c < 9; c++) fila.push(r * 9 + c);
    UNITS.push(fila);
  }
  for (let c = 0; c < 9; c++) {
    const columna = [];
    for (let r = 0; r < 9; r++) columna.push(r * 9 + c);
    UNITS.push(columna);
  }
  for (let b = 0; b < 9; b++) {
    const caja = [];
    const r0 = Math.floor(b / 3) * 3;
    const c0 = (b % 3) * 3;
    for (let r = r0; r < r0 + 3; r++) {
      for (let c = c0; c < c0 + 3; c++) caja.push(r * 9 + c);
    }
    UNITS.push(caja);
  }

  const PEERS = [];
  for (let pos = 0; pos < CELLS; pos++) {
    const r = Math.floor(pos / 9);
    const c = pos % 9;
    const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
    ROW_OF[pos] = r;
    COL_OF[pos] = c;
    BOX_OF[pos] = b;

    const vistos = new Set();
    for (const vecino of UNITS[r]) if (vecino !== pos) vistos.add(vecino);
    for (const vecino of UNITS[9 + c]) if (vecino !== pos) vistos.add(vecino);
    for (const vecino of UNITS[18 + b]) if (vecino !== pos) vistos.add(vecino);
    PEERS.push(Array.from(vistos));
  }

  const PISTAS = { "Fácil": 40, "Medio": 32, "Difícil": 26 };
  const ESTRATEGIAS = ["backtracking", "mrv", "propagacion"];

  function ahora() {
    return typeof performance !== "undefined" && performance.now
      ? performance.now()
      : Date.now();
  }

  function popcount(mask) {
    let cuenta = 0;
    let m = mask;
    while (m) {
      m &= m - 1;
      cuenta++;
    }
    return cuenta;
  }

  function valoresDeMascara(mask) {
    const valores = [];
    let m = mask;
    while (m) {
      const bit = m & -m;
      valores.push(VALUE_BY_BIT[bit]);
      m ^= bit;
    }
    return valores;
  }

  function mezclar(lista) {
    for (let i = lista.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lista[i], lista[j]] = [lista[j], lista[i]];
    }
    return lista;
  }

  function tableroVacio() {
    return new Array(CELLS).fill(0);
  }

  function copiar(tablero) {
    return tablero.slice();
  }

  function contarPistas(tablero) {
    let total = 0;
    for (let i = 0; i < CELLS; i++) if (tablero[i]) total++;
    return total;
  }

  function esTablero(tablero) {
    return (
      Array.isArray(tablero) &&
      tablero.length === CELLS &&
      tablero.every((v) => Number.isInteger(v) && v >= 0 && v <= 9)
    );
  }

  function parseBoard(texto) {
    if (typeof texto !== "string") {
      throw new Error("El tablero debe ser texto.");
    }
    const limpio = texto
      .replace(/[.\s|+_\-]/g, (ch) => (ch === "." ? "0" : ""))
      .trim();

    if (limpio.length !== 81) {
      throw new Error(
        "Se esperaban 81 casillas y llegaron " + limpio.length + "."
      );
    }
    if (!/^[0-9]{81}$/.test(limpio)) {
      throw new Error("Solo se admiten dígitos 1-9 y 0/punto para las vacías.");
    }
    return Array.from(limpio, (ch) => ch.charCodeAt(0) - 48);
  }

  function boardToString(tablero) {
    return tablero.map((v) => (v ? String(v) : ".")).join("");
  }

  function boardToMatrix(tablero) {
    const filas = [];
    for (let r = 0; r < 9; r++) filas.push(tablero.slice(r * 9, r * 9 + 9));
    return filas;
  }

  function boardFromMatrix(matriz) {
    const tablero = [];
    for (let r = 0; r < 9; r++) {
      if (!Array.isArray(matriz[r]) || matriz[r].length !== 9) {
        throw new Error("La matriz debe ser de 9x9.");
      }
      for (let c = 0; c < 9; c++) {
        const v = Number(matriz[r][c]);
        if (!Number.isInteger(v) || v < 0 || v > 9) {
          throw new Error("Cada celda debe ser un entero entre 0 y 9.");
        }
        tablero.push(v);
      }
    }
    return tablero;
  }

  function esValidoMovimiento(tablero, pos, valor) {
    if (!Number.isInteger(valor) || valor < 1 || valor > 9) return false;
    const vecinos = PEERS[pos];
    for (let i = 0; i < vecinos.length; i++) {
      if (tablero[vecinos[i]] === valor) return false;
    }
    return true;
  }

  function mascaraCandidatos(tablero, pos) {
    let usados = 0;
    const vecinos = PEERS[pos];
    for (let i = 0; i < vecinos.length; i++) {
      usados |= BIT[tablero[vecinos[i]]];
    }
    return ALL_DIGITS & ~usados;
  }

  function conflictos(tablero) {
    const marcas = new Uint8Array(CELLS);
    for (const unidad of UNITS) {
      const vistos = new Map();
      for (const pos of unidad) {
        const valor = tablero[pos];
        if (!valor) continue;
        if (!vistos.has(valor)) vistos.set(valor, []);
        vistos.get(valor).push(pos);
      }
      for (const posiciones of vistos.values()) {
        if (posiciones.length > 1) {
          for (const pos of posiciones) marcas[pos] = 1;
        }
      }
    }
    const lista = [];
    for (let i = 0; i < CELLS; i++) if (marcas[i]) lista.push(i);
    return lista;
  }

  function validar(tablero) {
    if (!esTablero(tablero)) {
      throw new Error("Tablero inválido: se esperaba un arreglo de 81 enteros 0-9.");
    }

    const enConflicto = conflictos(tablero);
    const marcados = new Set(enConflicto);

    const filasRotas = [];
    const columnasRotas = [];
    const cajasRotas = [];

    for (let i = 0; i < 9; i++) {
      if (unidadConConflicto(tablero, UNITS[i], marcados)) filasRotas.push(i);
      if (unidadConConflicto(tablero, UNITS[9 + i], marcados)) columnasRotas.push(i);
      if (unidadConConflicto(tablero, UNITS[18 + i], marcados)) cajasRotas.push(i);
    }

    const vacias = tablero.filter((v) => v === 0).length;
    return {
      completo: vacias === 0,
      vacias,
      pistas: CELLS - vacias,
      conflictos: enConflicto,
      valido: vacias === 0 && enConflicto.length === 0,
      reglas: {
        filasOk: filasRotas.length === 0,
        columnasOk: columnasRotas.length === 0,
        cajasOk: cajasRotas.length === 0,
        filasRotas,
        columnasRotas,
        cajasRotas,
      },
    };
  }

  function unidadConConflicto(tablero, unidad, marcados) {
    const vistos = new Set();
    for (const pos of unidad) {
      const valor = tablero[pos];
      if (!valor) continue;
      if (vistos.has(valor) || marcados.has(pos)) return true;
      vistos.add(valor);
    }
    return false;
  }

  function inicializarCandidatos(tablero) {
    const candidatos = new Int16Array(CELLS);
    for (let pos = 0; pos < CELLS; pos++) {
      if (tablero[pos]) {
        candidatos[pos] = BIT[tablero[pos]];
      } else {
        const mascara = mascaraCandidatos(tablero, pos);
        if (mascara === 0) return null;
        candidatos[pos] = mascara;
      }
    }

    // Detecta pistas repetidas (tablero inicial inválido).
    for (const unidad of UNITS) {
      let vistos = 0;
      for (const pos of unidad) {
        const valor = tablero[pos];
        if (!valor) continue;
        if (vistos & BIT[valor]) return null;
        vistos |= BIT[valor];
      }
    }
    return candidatos;
  }

  function propagar(tablero, candidatos) {
    let cambio = true;

    while (cambio) {
      cambio = false;

      for (let pos = 0; pos < CELLS; pos++) {
        if (tablero[pos] !== 0) continue;
        const mascara = candidatos[pos];
        if (mascara === 0) return false;
        if ((mascara & (mascara - 1)) !== 0) continue; // aún hay >1 opción

        const valor = VALUE_BY_BIT[mascara];
        tablero[pos] = valor;
        cambio = true;

        if (!eliminarDeVecinos(tablero, candidatos, pos, valor)) return false;
      }

      for (const unidad of UNITS) {
        for (let valor = 1; valor <= 9; valor++) {
          const bit = BIT[valor];
          let colocada = false;
          let objetivo = -1;
          let posibles = 0;

          for (const pos of unidad) {
            if (tablero[pos] === valor) {
              colocada = true;
              break;
            }
            if (tablero[pos] === 0 && candidatos[pos] & bit) {
              posibles++;
              objetivo = pos;
            }
          }

          if (colocada) continue;
          if (posibles === 0) return false;
          if (posibles === 1) {
            tablero[objetivo] = valor;
            candidatos[objetivo] = bit;
            cambio = true;
            if (!eliminarDeVecinos(tablero, candidatos, objetivo, valor)) {
              return false;
            }
          }
        }
      }
    }

    return true;
  }

  function eliminarDeVecinos(tablero, candidatos, pos, valor) {
    const bit = BIT[valor];
    for (const vecino of PEERS[pos]) {
      if (tablero[vecino] !== 0) {
        if (tablero[vecino] === valor) return false;
        continue;
      }
      if (candidatos[vecino] & bit) {
        candidatos[vecino] &= ~bit;
        if (candidatos[vecino] === 0) return false;
      }
    }
    return true;
  }

  function resolverBacktracking(tablero) {
    const grid = copiar(tablero);
    let nodos = 0;
    let retrocesos = 0;

    function primeroVacio() {
      for (let i = 0; i < CELLS; i++) if (grid[i] === 0) return i;
      return -1;
    }

    function dfs() {
      const pos = primeroVacio();
      if (pos === -1) return true;
      nodos++;
      for (let valor = 1; valor <= 9; valor++) {
        if (!esValidoMovimiento(grid, pos, valor)) continue;
        grid[pos] = valor;
        if (dfs()) return true;
        grid[pos] = 0;
        retrocesos++;
      }
      return false;
    }

    const ok = dfs();
    return { ok, solucion: ok ? grid : null, nodos, retrocesos };
  }

  function elegirMRV(grid) {
    let pos = -1;
    let mascara = 0;
    let mejor = 10;

    for (let i = 0; i < CELLS; i++) {
      if (grid[i] !== 0) continue;
      const m = mascaraCandidatos(grid, i);
      const cantidad = popcount(m);
      if (cantidad < mejor) {
        mejor = cantidad;
        pos = i;
        mascara = m;
        if (cantidad === 1) break;
      }
    }
    return { pos, mascara, cantidad: mejor };
  }

  function resolverMRV(tablero) {
    const grid = copiar(tablero);
    let nodos = 0;
    let retrocesos = 0;

    function dfs() {
      const { pos, mascara, cantidad } = elegirMRV(grid);
      if (pos === -1) return true; // no quedan vacías
      if (cantidad === 0) return false; // callejón sin salida
      nodos++;

      const valores = mezclar(valoresDeMascara(mascara));
      for (const valor of valores) {
        grid[pos] = valor;
        if (dfs()) return true;
        grid[pos] = 0;
        retrocesos++;
      }
      return false;
    }

    const ok = dfs();
    return { ok, solucion: ok ? grid : null, nodos, retrocesos };
  }

  function resolverPropagacion(tablero) {
    let nodos = 0;
    let retrocesos = 0;

    function buscar(actual) {
      const grid = copiar(actual);
      const candidatos = inicializarCandidatos(grid);
      if (!candidatos) return null;
      if (!propagar(grid, candidatos)) return null;

      let pos = -1;
      let mascara = 0;
      let mejor = 10;
      for (let i = 0; i < CELLS; i++) {
        if (grid[i] !== 0) continue;
        const cantidad = popcount(candidatos[i]);
        if (cantidad < mejor) {
          mejor = cantidad;
          pos = i;
          mascara = candidatos[i];
          if (cantidad === 1) break;
        }
      }

      if (pos === -1) return grid; // resuelto por propagación

      nodos++;
      for (const valor of mezclar(valoresDeMascara(mascara))) {
        const siguiente = grid.slice();
        siguiente[pos] = valor;
        const resuelto = buscar(siguiente);
        if (resuelto) return resuelto;
        retrocesos++;
      }
      return null;
    }

    const solucion = buscar(tablero);
    return { ok: Boolean(solucion), solucion, nodos, retrocesos };
  }

  const RESOLVEDORES = {
    backtracking: resolverBacktracking,
    mrv: resolverMRV,
    propagacion: resolverPropagacion,
  };

  /**
   * Resuelve un tablero con la estrategia indicada.
   * @returns {{ok:boolean, solucion:number[]|null, nodos:number,
   *            retrocesos:number, ms:number, estrategia:string, motivo?:string}}
   */
  function resolver(tablero, estrategia = "mrv") {
    if (!esTablero(tablero)) throw new Error("Tablero inválido.");
    if (!RESOLVEDORES[estrategia]) throw new Error("Estrategia no reconocida.");

    const inicio = ahora();
    const choques = conflictos(tablero);
    if (choques.length) {
      return {
        ok: false,
        solucion: null,
        nodos: 0,
        retrocesos: 0,
        ms: ahora() - inicio,
        estrategia,
        motivo: "El tablero tiene conflictos de fila, columna o caja.",
      };
    }

    const resultado = RESOLVEDORES[estrategia](tablero);
    return {
      ...resultado,
      ms: ahora() - inicio,
      estrategia,
      motivo: resultado.ok ? null : "No existe solución para este tablero.",
    };
  }

  function contarSoluciones(tablero, limite = 2, estrategia = "mrv") {
    if (!esTablero(tablero)) throw new Error("Tablero inválido.");
    limite = Math.max(1, Math.floor(limite));
    const inicio = ahora();
    let total = 0;
    let nodos = 0;

    if (conflictos(tablero).length) {
      return { total: 0, nodos: 0, ms: ahora() - inicio, limite };
    }

    if (estrategia === "propagacion") {
      buscarConPropagacion(copiar(tablero));
    } else {
      buscarConMRV(copiar(tablero));
    }

    return { total, nodos, ms: ahora() - inicio, limite };

    function buscarConMRV(grid) {
      function dfs() {
        if (total >= limite) return;

        let pos = -1;
        let mascara = 0;
        let mejor = 10;
        for (let i = 0; i < CELLS; i++) {
          if (grid[i] !== 0) continue;
          const m = mascaraCandidatos(grid, i);
          const cantidad = popcount(m);
          if (cantidad < mejor) {
            mejor = cantidad;
            pos = i;
            mascara = m;
            if (cantidad === 1) break;
          }
        }

        if (pos === -1) {
          total++;
          return;
        }
        if (mejor === 0) return;

        nodos++;
        const valores = valoresDeMascara(mascara);
        for (const valor of valores) {
          grid[pos] = valor;
          dfs();
          grid[pos] = 0;
          if (total >= limite) return;
        }
      }
      dfs();
    }

    function buscarConPropagacion(grid) {
      function dfs(actual) {
        if (total >= limite) return;

        const copia = copiar(actual);
        const candidatos = inicializarCandidatos(copia);
        if (!candidatos) return;
        if (!propagar(copia, candidatos)) return;

        let pos = -1;
        let mascara = 0;
        let mejor = 10;
        for (let i = 0; i < CELLS; i++) {
          if (copia[i] !== 0) continue;
          const cantidad = popcount(candidatos[i]);
          if (cantidad < mejor) {
            mejor = cantidad;
            pos = i;
            mascara = candidatos[i];
            if (cantidad === 1) break;
          }
        }

        if (pos === -1) {
          total++;
          return;
        }

        nodos++;
        for (const valor of valoresDeMascara(mascara)) {
          const siguiente = copia.slice();
          siguiente[pos] = valor;
          dfs(siguiente);
          if (total >= limite) return;
        }
      }
      dfs(grid);
    }
  }

  function tieneSolucionUnica(tablero) {
    return contarSoluciones(tablero, 2, "propagacion").total === 1;
  }

  function generarCompleto() {
    const grid = tableroVacio();

    function llenar() {
      let pos = -1;
      let mascara = 0;
      let mejor = 10;

      for (let i = 0; i < CELLS; i++) {
        if (grid[i] !== 0) continue;
        const m = mascaraCandidatos(grid, i);
        const cantidad = popcount(m);
        if (cantidad < mejor) {
          mejor = cantidad;
          pos = i;
          mascara = m;
          if (cantidad === 1) break;
        }
      }

      if (pos === -1) return true;

      for (const valor of mezclar(valoresDeMascara(mascara))) {
        grid[pos] = valor;
        if (llenar()) return true;
        grid[pos] = 0;
      }
      return false;
    }

    llenar();
    return grid;
  }

  function generarPuzzle(nivel = "Medio") {
    const objetivo = PISTAS[nivel] || 32;
    const inicio = ahora();
    let mejorIntento = null;

    for (let intento = 0; intento < 4; intento++) {
      const solucion = generarCompleto();
      const puzzle = copiar(solucion);
      const orden = mezclar(
        Array.from({ length: CELLS }, (_, i) => i)
      );
      let pistas = CELLS;

      for (const pos of orden) {
        if (pistas <= objetivo) break;
        const respaldo = puzzle[pos];
        puzzle[pos] = 0;

        if (tieneSolucionUnica(puzzle)) {
          pistas--;
        } else {
          puzzle[pos] = respaldo; // quitarla rompería la unicidad
        }
      }

      if (!mejorIntento || pistas < mejorIntento.pistas) {
        mejorIntento = { puzzle, solucion, pistas };
      }
      if (pistas === objetivo) break;
    }

    const comprobacion = contarSoluciones(mejorIntento.puzzle, 2, "propagacion");

    return {
      nivel,
      puzzle: mejorIntento.puzzle,
      solucion: mejorIntento.solucion,
      pistas: mejorIntento.pistas,
      objetivo,
      soluciones: comprobacion.total,
      unica: comprobacion.total === 1,
      ms: ahora() - inicio,
    };
  }

  return {
    CELLS,
    PISTAS,
    ESTRATEGIAS,
    PEERS,
    tableroVacio,
    copiar,
    parseBoard,
    boardToString,
    boardToMatrix,
    boardFromMatrix,
    contarPistas,
    esValidoMovimiento,
    mascaraCandidatos,
    conflictos,
    validar,
    resolver,
    contarSoluciones,
    tieneSolucionUnica,
    generarCompleto,
    generarPuzzle,
    popcount,
  };
});
