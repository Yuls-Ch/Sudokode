import tkinter as tk

from ui import adapter
from ui import theme as T

CELL = 54
M = 3
BOARD = CELL * 9
FONT = "Helvetica"

class FlatButton(tk.Label):

    def __init__(self, master, text, command=None, bg=T.SURFACE_2, fg=T.WHITE,
                 hover=T.BORDER, font=(FONT, 14, "bold"), disabled=False, **kw):
        super().__init__(master, text=text, bg=bg, fg=fg, font=font,
                         cursor="arrow" if disabled else "hand2", **kw)
        self._bg, self._hover = bg, hover
        if disabled:
            self.config(fg=T.MUTED)
            return
        self.bind("<Enter>", lambda e: self.config(bg=self._hover))
        self.bind("<Leave>", lambda e: self.config(bg=self._bg))
        self.bind("<Button-1>", lambda e: command())


class SudokodeApp(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("SUDOKODE")
        self.configure(bg=T.BLACK)
        self.resizable(False, False)

        self.nivel = tk.StringVar(value="Medio")
        self.game_no = 0
        self.seconds = 0
        self.running = False
        self._tick_job = None

        self._build()
        self._bind_keys()
        self.nueva_partida()

    # UI
    def _build(self):
        top = tk.Frame(self, bg=T.SURFACE_2, height=48)
        top.pack(fill="x")
        tk.Label(top, text="SUDOKODE", bg=T.SURFACE_2, fg=T.WHITE,
                 font=(FONT, 15, "bold")).pack(pady=11)
        tk.Frame(self, bg=T.LIME, height=2).pack(fill="x")

        body = tk.Frame(self, bg=T.BLACK)
        body.pack(padx=28, pady=22)

        # Fila de título + validaciones
        self.title_lbl = tk.Label(body, text="SUDOKODE   #001", bg=T.BLACK, fg=T.WHITE,
                                  font=(FONT, 15, "bold"))
        self.title_lbl.grid(row=0, column=0, sticky="w", pady=(0, 16))
        self.banner = tk.Label(body, text="", bg=T.SURFACE, fg=T.WHITE, anchor="e",
                               font=(FONT, 13, "bold"), padx=18, pady=10)
        self.banner.grid(row=0, column=1, columnspan=2, sticky="ew", pady=(0, 16), padx=(24, 0))

        # Panel izquierdo
        left = tk.Frame(body, bg=T.BLACK)
        left.grid(row=1, column=0, sticky="n", padx=(0, 24))

        card = tk.Frame(left, bg=T.SURFACE, padx=16, pady=14)
        card.pack(fill="x")
        tk.Label(card, text="Nivel:", bg=T.SURFACE, fg=T.MUTED, font=(FONT, 12)).grid(row=0, column=0, sticky="w")
        om = tk.OptionMenu(card, self.nivel, *adapter.PISTAS, command=lambda _: self.nueva_partida())
        om.config(bg=T.SURFACE_2, fg=T.WHITE, activebackground=T.BORDER, activeforeground=T.WHITE,
                  highlightthickness=0, bd=0, font=(FONT, 12), width=8)
        om["menu"].config(bg=T.SURFACE_2, fg=T.WHITE, activebackground=T.LIME, activeforeground=T.BLACK,
                          font=(FONT, 12))
        om.grid(row=0, column=1, padx=(10, 0))
        tk.Label(card, text="Movimientos:", bg=T.SURFACE, fg=T.MUTED, font=(FONT, 12)).grid(
            row=1, column=0, sticky="w", pady=(12, 0))
        self.moves_lbl = tk.Label(card, text="0", bg=T.SURFACE, fg=T.WHITE, font=(FONT, 12, "bold"))
        self.moves_lbl.grid(row=1, column=1, sticky="w", padx=(10, 0), pady=(12, 0))

        timer = tk.Frame(left, bg=T.SURFACE, padx=16, pady=14)
        timer.pack(fill="x", pady=(16, 0))
        tk.Label(timer, text="CONTADOR", bg=T.SURFACE, fg=T.MUTED, font=(FONT, 11, "bold")).pack(anchor="w")
        row = tk.Frame(timer, bg=T.SURFACE)
        row.pack(fill="x", pady=(8, 0))
        self.time_lbl = tk.Label(row, text="00:00:00", bg=T.SURFACE_2, fg=T.LIME,
                                 font=("Courier", 15, "bold"), padx=10, pady=4)
        self.time_lbl.pack(side="left")
        self.play_btn = FlatButton(row, "▶", self.toggle_timer, font=(FONT, 12), width=3)
        self.play_btn.pack(side="left", padx=(10, 4))
        FlatButton(row, "↺", self.reset_timer, font=(FONT, 12), width=3).pack(side="left")

        # Tablero
        self.canvas = tk.Canvas(body, width=BOARD + 2 * M, height=BOARD + 2 * M,
                                bg=T.BLACK, highlightthickness=0)
        self.canvas.grid(row=1, column=1, sticky="n")
        self.canvas.bind("<Button-1>", self._on_click)

        # Panel derecho
        right = tk.Frame(body, bg=T.BLACK)
        right.grid(row=1, column=2, sticky="n", padx=(24, 0))

        pad = tk.Frame(right, bg=T.SURFACE, padx=14, pady=14)
        pad.pack()
        for i in range(9):
            n = i + 1
            FlatButton(pad, str(n), lambda n=n: self.place(n), bg=T.SURFACE_2, hover=T.LIME,
                       font=(FONT, 22, "bold"), width=3, pady=10).grid(row=i // 3, column=i % 3, padx=5, pady=5)

        acts = tk.Frame(right, bg=T.BLACK)
        acts.pack(fill="x", pady=(14, 0))
        FlatButton(acts, "↶  DESHACER", self.undo, font=(FONT, 11, "bold"), pady=14).pack(
            side="left", expand=True, fill="x", padx=(0, 7))
        FlatButton(acts, "⌫  BORRAR", self.erase, font=(FONT, 11, "bold"), pady=14).pack(
            side="left", expand=True, fill="x", padx=(7, 0))
        FlatButton(right, "VER SOLUCIÓN", self.show_solution, bg=T.SURFACE_2, hover=T.LIME,
                   font=(FONT, 12, "bold"), pady=12).pack(fill="x", pady=(14, 0))
        FlatButton(right, "RESOLVER", bg=T.SURFACE_2, hover=T.SURFACE_2,
                   font=(FONT, 12, "bold"), pady=12, disabled=True).pack(fill="x", pady=(10, 0))
        FlatButton(right, "Nueva Partida", self.nueva_partida, bg=T.LIME, fg=T.BLACK,
                   hover=T.mix(T.LIME, T.WHITE, 0.35), font=(FONT, 14, "bold"), pady=12).pack(
            fill="x", pady=(10, 0))

    def _bind_keys(self):
        for n in range(1, 10):
            self.bind(str(n), lambda e, n=n: self.place(n))
        for k in ("<BackSpace>", "<Delete>", "0"):
            self.bind(k, lambda e: self.erase())
        self.bind("<Control-z>", lambda e: self.undo())
        for key, (dr, dc) in {"<Up>": (-1, 0), "<Down>": (1, 0), "<Left>": (0, -1), "<Right>": (0, 1)}.items():
            self.bind(key, lambda e, dr=dr, dc=dc: self._move_sel(dr, dc))

    # Partida
    def nueva_partida(self):
        self.puzzle, self.solucion = adapter.nueva_partida(self.nivel.get())
        self.grid = [f[:] for f in self.puzzle]
        self.given = [[v != 0 for v in f] for f in self.puzzle]
        self.sel = None
        self.history = []
        self.moves = 0
        self.bad = set()
        self.finished = False
        self.game_no += 1
        self.title_lbl.config(text=f"SUDOKODE   #{self.game_no:03d}")
        self.moves_lbl.config(text="0")
        self._stop_timer()
        self.seconds = 0
        self._paint_time()
        self._set_banner("Nueva partida", "neutral")
        self.redraw()

    def place(self, n):
        if self.sel is None or self.finished:
            return
        r, c = self.sel
        if self.given[r][c]:
            self._set_banner("Esa casilla es fija", "error")
            return
        self._set_cell(r, c, n)

    def erase(self):
        if self.sel is None or self.finished:
            return
        r, c = self.sel
        if self.given[r][c]:
            self._set_banner("Esa casilla es fija", "error")
            return
        self._set_cell(r, c, 0)

    def show_solution(self):
        if not self.solucion:
            return
        self.grid = [fila[:] for fila in self.solucion]
        self.bad = set()
        self.finished = True
        self._stop_timer()
        self._set_banner("Solución del generador (provisional)", "ok")
        self.redraw()

    def _set_cell(self, r, c, n):
        prev = self.grid[r][c]
        if prev == n:
            return
        self.grid[r][c] = n
        self.history.append((r, c, prev))
        self.moves += 1
        self.moves_lbl.config(text=str(self.moves))
        if not self.running:
            self._start_timer()
        self._validate()

    def undo(self):
        if not self.history:
            return
        r, c, prev = self.history.pop()
        self.grid[r][c] = prev
        self.sel = (r, c)
        self.moves = max(0, self.moves - 1)
        self.moves_lbl.config(text=str(self.moves))
        self.finished = False
        self._validate()

    def _validate(self):
        self.bad = adapter.conflictos(self.grid)
        llena = all(v for f in self.grid for v in f)
        if self.bad:
            self._set_banner(f"Conflicto en {len(self.bad)} casilla(s): fila, columna o bloque", "error")
        elif llena:
            self.finished = True
            self._stop_timer()
            t = self.time_lbl.cget("text")
            self._set_banner(f"¡Resuelto! {t} · {self.moves} movimientos", "ok")
        else:
            self._set_banner("Sin conflictos", "neutral")
        self.redraw()

    def _set_banner(self, text, kind):
        bg, fg = {"neutral": (T.SURFACE, T.WHITE),
                  "error": (T.DANGER, T.BLACK),
                  "ok": (T.LIME, T.BLACK)}[kind]
        self.banner.config(text="Validaciones:  " + text, bg=bg, fg=fg)

    # Contador
    def _start_timer(self):
        if self.running or self.finished:
            return
        self.running = True
        self.play_btn.config(text="⏸")
        self._tick()

    def _stop_timer(self):
        self.running = False
        self.play_btn.config(text="▶")
        if self._tick_job:
            self.after_cancel(self._tick_job)
            self._tick_job = None

    def _tick(self):
        if not self.running:
            return
        self.seconds += 1
        self._paint_time()
        self._tick_job = self.after(1000, self._tick)

    def toggle_timer(self):
        self._stop_timer() if self.running else self._start_timer()

    def reset_timer(self):
        self._stop_timer()
        self.seconds = 0
        self._paint_time()

    def _paint_time(self):
        h, rem = divmod(self.seconds, 3600)
        m, s = divmod(rem, 60)
        self.time_lbl.config(text=f"{h:02d}:{m:02d}:{s:02d}")

    # Tablero
    def _on_click(self, e):
        c, r = (e.x - M) // CELL, (e.y - M) // CELL
        if 0 <= r < 9 and 0 <= c < 9:
            self.sel = (r, c)
            self.redraw()

    def _move_sel(self, dr, dc):
        r, c = self.sel or (0, 0)
        self.sel = (min(8, max(0, r + dr)), min(8, max(0, c + dc)))
        self.redraw()

    def redraw(self):
        cv = self.canvas
        cv.delete("all")
        sr, sc = self.sel if self.sel else (-1, -1)
        selval = self.grid[sr][sc] if self.sel else 0
        for r in range(9):
            for c in range(9):
                base = T.CELL_A if ((r // 3) + (c // 3)) % 2 == 0 else T.CELL_B
                fill = base
                if self.sel:
                    if r == sr or c == sc:
                        fill = T.mix(base, T.LIME, 0.13)
                    elif r // 3 == sr // 3 and c // 3 == sc // 3:
                        fill = T.mix(base, T.LIME, 0.08)
                    if selval and self.grid[r][c] == selval:
                        fill = T.mix(base, T.LIME, 0.30)
                    if (r, c) == self.sel:
                        fill = T.LIME
                x0, y0 = M + c * CELL, M + r * CELL
                cv.create_rectangle(x0, y0, x0 + CELL, y0 + CELL, fill=fill, outline=T.BORDER)
                v = self.grid[r][c]
                if v:
                    if (r, c) in self.bad:
                        color = T.DANGER_DARK if (r, c) == self.sel else T.DANGER
                    elif (r, c) == self.sel:
                        color = T.BLACK
                    else:
                        color = T.WHITE if self.given[r][c] else T.LIME
                    weight = "bold" if self.given[r][c] else "normal"
                    cv.create_text(x0 + CELL / 2, y0 + CELL / 2, text=str(v), fill=color,
                                   font=(FONT, 22, weight))
        for i in range(0, 10, 3):
            p = M + i * CELL
            cv.create_line(M, p, M + BOARD, p, fill=T.WHITE, width=2)
            cv.create_line(p, M, p, M + BOARD, fill=T.WHITE, width=2)


if __name__ == "__main__":
    SudokodeApp().mainloop()