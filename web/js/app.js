/* SUDOKODE · Interfaz web (sin frameworks) */
(function () {
  "use strict";

  const E = window.SudokuEngine;
  const STORAGE_KEY = "sudokode:game:v1";

  const $ = (selector) => document.querySelector(selector);

  const CONFLICTOS = new Set();
  const celdas = [];

  const state = {
    puzzle: null,
    solution: null,
    board: null,
    level: "Medio",
    gameNo: 0,
    selected: null,
    moves: 0,
    elapsed: 0,
    running: true,
    revealed: false,
    finished: false,
    history: [],
    meta: { pistas: 0, soluciones: 1, unica: true },
  };

  let temporizador = null;
  let ocupado = false;
  let toastTimeout = null;

  const NOMBRES_ESTRATEGIA = {
    backtracking: "Backtracking clásico",
    mrv: "Backtracking + MRV",
    propagacion: "Propagación + MRV",
  };
  // La interfaz usa siempre el enfoque más eficiente.
  const ESTRATEGIA_RESOLUCION = "propagacion";

  /* ------------------------------------------------------------------ */
  /* Construcción del tablero                                            */
  /* ------------------------------------------------------------------ */

  function construirTablero() {
    const board = $("#board");
    board.innerHTML = "";

    for (let pos = 0; pos < 81; pos++) {
      const fila = Math.floor(pos / 9);
      const col = pos % 9;
      const boton = document.createElement("button");
      boton.type = "button";
      boton.className = "cell";
      boton.dataset.pos = String(pos);
      if (col === 2 || col === 5) boton.classList.add("box-right");
      if (fila === 2 || fila === 5) boton.classList.add("box-bottom");
      board.appendChild(boton);
      celdas.push(boton);
    }

    board.addEventListener("click", (evento) => {
      const celda = evento.target.closest(".cell");
      if (!celda) return;
      seleccionar(Number(celda.dataset.pos));
    });
  }

  /* ------------------------------------------------------------------ */
  /* Render                                                              */
  /* ------------------------------------------------------------------ */

  function render() {
    if (!state.board) return;

    CONFLICTOS.clear();
    for (const pos of E.conflictos(state.board)) CONFLICTOS.add(pos);

    const seleccionada = state.selected;
    const valorSeleccionado =
      seleccionada !== null ? state.board[seleccionada] : 0;
    const vecinos =
      seleccionada !== null ? new Set(E.PEERS[seleccionada]) : new Set();

    for (let pos = 0; pos < 81; pos++) {
      const celda = celdas[pos];
      const valor = state.board[pos];
      const esPista = state.puzzle[pos] !== 0;
      const fila = Math.floor(pos / 9) + 1;
      const col = (pos % 9) + 1;

      celda.textContent = valor ? String(valor) : "";
      celda.classList.toggle("given", esPista);
      celda.classList.toggle("user", !esPista && valor !== 0 && !state.revealed);
      celda.classList.toggle(
        "reveal",
        state.revealed && !esPista && valor !== 0
      );
      celda.classList.toggle("conflict", CONFLICTOS.has(pos));
      celda.classList.toggle("selected", pos === seleccionada);
      celda.classList.toggle("peer", vecinos.has(pos));
      celda.classList.toggle(
        "same",
        Boolean(valorSeleccionado) &&
          valor === valorSeleccionado &&
          pos !== seleccionada
      );

      celda.setAttribute(
        "aria-label",
        `Fila ${fila}, columna ${col}: ${
          valor ? "valor " + valor : "vacía"
        }${esPista ? " (pista)" : ""}`
      );
    }
  }

  function renderEstadisticas() {
    $("#moves").textContent = String(state.moves);
    $("#clues").textContent = String(state.meta.pistas);
    $("#empties").textContent = String(
      state.board ? state.board.filter((v) => v === 0).length : 0
    );

    const soluciones = state.meta.soluciones;
    const etiqueta = $("#solutions");
    etiqueta.textContent =
      soluciones === 1 ? "1" : soluciones >= 2 ? "2+" : "—";
    etiqueta.classList.toggle("unique", soluciones === 1);
    etiqueta.classList.toggle("multiple", soluciones >= 2);
  }

  function actualizarEtiquetaJuego() {
    $("#game-label").textContent = `Partida #${String(state.gameNo).padStart(
      3,
      "0"
    )}`;
  }

  function actualizarPildoraUnicidad() {
    const pill = $("#unique-pill");
    const unica = state.meta.unica;
    pill.classList.toggle("warn", !unica);
    pill.innerHTML =
      '<span class="dot" aria-hidden="true"></span> ' +
      (unica ? "Solución única" : "Múltiples soluciones");
    pill.title = unica
      ? "El puzzle generado tiene exactamente una solución."
      : "El tablero actual admite más de una solución.";
  }

  function fijarEstado(texto, tono = "neutral") {
    const el = $("#status");
    el.textContent = texto;
    el.className = `status ${tono}`;
  }

  function toast(mensaje, esError = false) {
    const el = $("#toast");
    el.textContent = mensaje;
    el.hidden = false;
    el.classList.toggle("error", esError);
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      el.hidden = true;
    }, 4200);
  }

  /* ------------------------------------------------------------------ */
  /* Cronómetro                                                          */
  /* ------------------------------------------------------------------ */

  function formatearTiempo(segundos) {
    const h = Math.floor(segundos / 3600);
    const m = Math.floor((segundos % 3600) / 60);
    const s = segundos % 60;
    return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
  }

  function actualizarCronometro() {
    $("#timer").textContent = formatearTiempo(state.elapsed);
    $("#timer").classList.toggle("paused", !state.running);
    const boton = $("#toggle-timer");
    boton.textContent = state.running ? "❚❚" : "▶";
    boton.setAttribute(
      "aria-label",
      state.running ? "❚❚ Pausar contador" : "▶ Reanudar contador"
    );
    boton.title = state.running ? "Pausar" : "Reanudar";
  }

  function alternarCronometro() {
    state.running = !state.running;
    actualizarCronometro();
    fijarEstado(
      state.running ? "Contador en marcha." : "Contador en pausa.",
      "neutral"
    );
  }

  function iniciarCronometro() {
    clearInterval(temporizador);
    temporizador = setInterval(() => {
      if (state.running && !state.finished) {
        state.elapsed++;
        actualizarCronometro();
        if (state.elapsed % 5 === 0) guardar();
      }
    }, 1000);
  }

  /* ------------------------------------------------------------------ */
  /* Selección e ingreso de valores                                      */
  /* ------------------------------------------------------------------ */

  function seleccionar(pos) {
    state.selected = pos;
    render();
    if (celdas[pos]) celdas[pos].focus({ preventScroll: true });
  }

  function moverSeleccion(filaDelta, colDelta) {
    if (state.selected === null) {
      seleccionar(40);
      return;
    }
    const fila = Math.floor(state.selected / 9);
    const col = state.selected % 9;
    const nuevaFila = Math.min(8, Math.max(0, fila + filaDelta));
    const nuevaCol = Math.min(8, Math.max(0, col + colDelta));
    seleccionar(nuevaFila * 9 + nuevaCol);
  }

  function guardarHistorial() {
    state.history.push({ board: state.board.slice(), moves: state.moves });
    if (state.history.length > 120) state.history.shift();
  }

  function ponerValor(valor) {
    if (state.revealed) {
      fijarEstado(
        "Estás viendo la solución. Generá una nueva partida para jugar.",
        "warn"
      );
      return;
    }
    if (state.selected === null) {
      toast("Elegí una casilla del tablero primero.");
      return;
    }
    const pos = state.selected;

    if (state.puzzle[pos] !== 0) {
      fijarEstado("Esa casilla es una pista y no se puede modificar.", "warn");
      return;
    }

    if (state.board[pos] === valor) {
      borrarValor();
      return;
    }

    if (state.finished) {
      state.finished = false;
      state.running = true;
      $("#board").classList.remove("solved");
      actualizarCronometro();
    }

    guardarHistorial();
    state.board[pos] = valor;
    state.moves++;
    render();
    renderEstadisticas();
    guardar();

    if (CONFLICTOS.has(pos)) {
      fijarEstado(
        "Conflicto: ese número ya aparece en la fila, columna o caja.",
        "warn"
      );
      return;
    }

    if (!comprobarVictoria()) {
      fijarEstado(
        `Colocaste ${valor} en la fila ${Math.floor(pos / 9) + 1}, columna ${
          (pos % 9) + 1
        }.`,
        "neutral"
      );
    }
  }

  function borrarValor() {
    if (state.revealed) return;
    if (state.selected === null) {
      toast("Elegí una casilla del tablero primero.");
      return;
    }
    const pos = state.selected;
    if (state.puzzle[pos] !== 0) {
      fijarEstado("Esa casilla es una pista y no se puede borrar.", "warn");
      return;
    }
    if (state.board[pos] === 0) return;

    guardarHistorial();
    state.board[pos] = 0;
    state.moves++;
    state.finished = false;
    state.running = true;
    $("#board").classList.remove("solved");
    render();
    renderEstadisticas();
    actualizarCronometro();
    guardar();
    fijarEstado("Casilla borrada.", "neutral");
  }

  function deshacer() {
    if (state.revealed) {
      toast("No se puede deshacer mientras se muestra la solución.");
      return;
    }
    const anterior = state.history.pop();
    if (!anterior) {
      fijarEstado("No hay movimientos para deshacer.", "neutral");
      return;
    }
    state.board = anterior.board;
    state.moves = anterior.moves;
    state.finished = false;
    $("#board").classList.remove("solved");
    render();
    renderEstadisticas();
    guardar();
    fijarEstado("Movimiento deshecho.", "neutral");
  }

  function comprobarVictoria() {
    if (state.board.includes(0)) return false;
    if (!E.validar(state.board).valido) return false;

    state.finished = true;
    state.running = false;
    $("#board").classList.add("solved");
    actualizarCronometro();
    fijarEstado(
      `¡Sudoku resuelto! Tiempo: ${formatearTiempo(
        state.elapsed
      )} · Movimientos: ${state.moves}.`,
      "ok"
    );
    toast("¡Tablero completado correctamente! 🎉");
    guardar();
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* Partida                                                             */
  /* ------------------------------------------------------------------ */

  function nuevaPartida() {
    if (ocupado) return;
    const nivel = $("#nivel").value;
    ocupado = true;
    deshabilitarControles(true);
    fijarEstado("Generando tablero y verificando solución única…", "info");

    setTimeout(() => {
      try {
        const resultado = E.generarPuzzle(nivel);

        state.puzzle = resultado.puzzle.slice();
        state.solution = resultado.solucion.slice();
        state.board = resultado.puzzle.slice();
        state.level = nivel;
        state.gameNo++;
        state.moves = 0;
        state.elapsed = 0;
        state.running = true;
        state.selected = null;
        state.revealed = false;
        state.finished = false;
        state.history = [];
        state.meta = {
          pistas: resultado.pistas,
          soluciones: resultado.soluciones,
          unica: resultado.unica,
        };

        $("#board").classList.remove("solved");
        actualizarEtiquetaJuego();
        actualizarPildoraUnicidad();
        render();
        renderEstadisticas();
        actualizarCronometro();
        guardar();
        fijarEstado(
          `Nivel ${nivel}: ${resultado.pistas} pistas, solución única verificada en ${Math.round(
            resultado.ms
          )} ms.`,
          "ok"
        );
      } catch (error) {
        console.error(error);
        fijarEstado("No se pudo generar la partida: " + error.message, "warn");
        toast("Error al generar la partida.", true);
      } finally {
        ocupado = false;
        deshabilitarControles(false);
      }
    }, 40);
  }

  function deshabilitarControles(deshabilitar) {
    for (const id of ["new-game", "solve", "check-unique", "show-solution"]) {
      const el = document.getElementById(id);
      if (el) el.disabled = deshabilitar;
    }
    const botonNueva = $("#new-game");
    botonNueva.textContent = deshabilitar ? "Generando…" : "Nueva partida";
  }

  function guardar() {
    if (!state.board) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          puzzle: state.puzzle,
          solution: state.solution,
          board: state.board,
          level: state.level,
          gameNo: state.gameNo,
          moves: state.moves,
          elapsed: state.elapsed,
          meta: state.meta,
        })
      );
    } catch (_) {
      /* almacenamiento no disponible */
    }
  }

  function restaurarPartida() {
    try {
      const crudo = localStorage.getItem(STORAGE_KEY);
      if (!crudo) return false;
      const datos = JSON.parse(crudo);

      const vectores = ["puzzle", "solution", "board"];
      for (const clave of vectores) {
        const valor = datos[clave];
        if (
          !Array.isArray(valor) ||
          valor.length !== 81 ||
          !valor.every((v) => Number.isInteger(v) && v >= 0 && v <= 9)
        ) {
          return false;
        }
      }

      state.puzzle = datos.puzzle.slice();
      state.solution = datos.solution.slice();
      state.board = datos.board.slice();
      state.level = datos.level || "Medio";
      state.gameNo = Number(datos.gameNo) || 1;
      state.moves = Number(datos.moves) || 0;
      state.elapsed = Number(datos.elapsed) || 0;
      state.meta = datos.meta || {
        pistas: E.contarPistas(state.puzzle),
        soluciones: 1,
        unica: true,
      };
      state.running = true;
      state.revealed = false;
      state.finished = false;
      state.history = [];
      state.selected = null;

      if ($("#nivel").querySelector(`option[value="${state.level}"]`)) {
        $("#nivel").value = state.level;
      }

      actualizarEtiquetaJuego();
      actualizarPildoraUnicidad();
      render();
      renderEstadisticas();
      actualizarCronometro();
      fijarEstado("Partida restaurada. Continuá donde la dejaste.", "info");
      return true;
    } catch (_) {
      return false;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Validación, resolución y análisis                                   */
  /* ------------------------------------------------------------------ */

  function validarTablero() {
    const resultado = E.validar(state.board);
    const { reglas } = resultado;

    if (resultado.conflictos.length) {
      const filas = reglas.filasRotas.length;
      const columnas = reglas.columnasRotas.length;
      const cajas = reglas.cajasRotas.length;
      const detalle = [
        filas ? `${filas} fila(s)` : null,
        columnas ? `${columnas} columna(s)` : null,
        cajas ? `${cajas} caja(s)` : null,
      ]
        .filter(Boolean)
        .join(", ");
      fijarEstado(
        `Reglas incumplidas en ${detalle}. Las casillas en rojo deben corregirse.`,
        "warn"
      );
      toast("Hay conflictos de fila, columna o subcuadrícula.", true);
      return;
    }

    if (resultado.completo) {
      fijarEstado(
        "Tablero completo y válido: filas, columnas y subcuadrículas cumplen las reglas.",
        "ok"
      );
      toast("Validación correcta: el tablero respeta todas las reglas.");
    } else {
      fijarEstado(
        `Sin conflictos. Quedan ${resultado.vacias} casillas vacías. Filas, columnas y cajas están limpias hasta ahora.`,
        "info"
      );
      toast(`Todo correcto. Faltan ${resultado.vacias} casillas.`);
    }
  }

  function resolverTablero() {
    if (ocupado) return;
    const estrategia = ESTRATEGIA_RESOLUCION;
    fijarEstado(
      `Resolviendo con ${NOMBRES_ESTRATEGIA[estrategia]}…`,
      "info"
    );

    setTimeout(() => {
      const resultado = E.resolver(state.board.slice(), estrategia);
      if (!resultado.ok) {
        fijarEstado(resultado.motivo || "No se encontró solución.", "warn");
        toast(resultado.motivo || "No se encontró solución.", true);
        return;
      }

      state.board = resultado.solucion.slice();
      state.revealed = true;
      state.finished = true;
      state.running = false;
      render();
      renderEstadisticas();
      actualizarCronometro();
      guardar();
      $("#board").classList.add("solved");

      fijarEstado(
        `Resuelto con ${NOMBRES_ESTRATEGIA[estrategia]} en ${resultado.ms.toFixed(
          2
        )} ms · ${resultado.nodos} nodos · ${resultado.retrocesos} retrocesos.`,
        "ok"
      );
    }, 30);
  }

  function verSolucion() {
    if (!state.solution) {
      fijarEstado("Todavía no hay una solución calculada.", "warn");
      return;
    }
    state.board = state.solution.slice();
    state.revealed = true;
    state.finished = true;
    state.running = false;
    render();
    renderEstadisticas();
    actualizarCronometro();
    guardar();
    $("#board").classList.add("solved");
    fijarEstado(
      "Solución generada mostrada en color verde. Generá otra partida para seguir jugando.",
      "ok"
    );
    toast("Solución mostrada. El tablero queda bloqueado.");
  }

  function verificarUnicidad() {
    if (ocupado) return;
    ocupado = true;
    fijarEstado("Contando soluciones (corte al llegar a 2)…", "info");

    setTimeout(() => {
      try {
        const resultado = E.contarSoluciones(state.board.slice(), 2, "propagacion");
        state.meta.soluciones = resultado.total;
        if (resultado.total > 0) {
          state.meta.unica = resultado.total === 1;
          actualizarPildoraUnicidad();
        }
        renderEstadisticas();

        if (resultado.total === 0) {
          fijarEstado(
            "Con los valores actuales el tablero no tiene solución. Revisá los números ingresados.",
            "warn"
          );
          toast("El tablero actual no tiene solución.", true);
        } else if (resultado.total === 1) {
          fijarEstado(
            `Solución única confirmada en ${resultado.ms.toFixed(
              2
            )} ms. El conteo se detuvo al comprobar que no hay una segunda solución.`,
            "ok"
          );
          toast("Solución única: no existe otra forma de completar el tablero.");
        } else {
          fijarEstado(
            `Multiplicidad detectada: el tablero admite al menos 2 soluciones (${resultado.ms.toFixed(
              2
            )} ms). No se puede presentar una como única.`,
            "warn"
          );
          toast("Hay al menos 2 soluciones: el puzzle es ambiguo.", true);
        }
        guardar();
      } finally {
        ocupado = false;
      }
    }, 30);
  }

  /* ------------------------------------------------------------------ */
  /* Eventos                                                             */
  /* ------------------------------------------------------------------ */

  function conectarEventos() {
    $("#new-game").addEventListener("click", nuevaPartida);
    $("#nivel").addEventListener("change", nuevaPartida);
    $("#toggle-timer").addEventListener("click", alternarCronometro);

    $("#reset-timer").addEventListener("click", () => {
      state.elapsed = 0;
      state.running = true;
      actualizarCronometro();
      guardar();
      fijarEstado("Contador reiniciado.", "neutral");
    });

    $("#numpad").addEventListener("click", (evento) => {
      const boton = evento.target.closest(".num");
      if (boton) ponerValor(Number(boton.dataset.n));
    });

    $("#undo").addEventListener("click", deshacer);
    $("#erase").addEventListener("click", borrarValor);
    $("#validate").addEventListener("click", validarTablero);
    $("#solve").addEventListener("click", resolverTablero);
    $("#show-solution").addEventListener("click", verSolucion);
    $("#check-unique").addEventListener("click", verificarUnicidad);

    document.addEventListener("keydown", (evento) => {
      const etiqueta = evento.target.tagName;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(etiqueta)) return;

      if (/^[1-9]$/.test(evento.key)) {
        ponerValor(Number(evento.key));
        evento.preventDefault();
        return;
      }

      if (evento.key === "Backspace" || evento.key === "Delete" || evento.key === "0") {
        borrarValor();
        evento.preventDefault();
        return;
      }

      const movimientos = {
        ArrowUp: [-1, 0],
        ArrowDown: [1, 0],
        ArrowLeft: [0, -1],
        ArrowRight: [0, 1],
      };
      if (movimientos[evento.key]) {
        moverSeleccion(...movimientos[evento.key]);
        evento.preventDefault();
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Inicio                                                              */
  /* ------------------------------------------------------------------ */

  function iniciar() {
    construirTablero();
    conectarEventos();
    actualizarCronometro();
    iniciarCronometro();

    if (!restaurarPartida()) {
      nuevaPartida();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
