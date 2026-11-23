# Sudokode

Generador y resolvedor de Sudoku en Python para el curso **Análisis de
Algoritmos y Estrategias de Programación**.

## Estado actual

| Parte | Estado |
| --- | --- |
| `core/` | Contratos definidos, funciones sin implementar (`NotImplementedError`) |
| `ui/app.py` | Prototipo de escritorio con Tkinter, funcional como juego |
| `ui/adapter.py` | Generador provisional; **no garantiza solución única** |
| Conexión UI ↔ core | Pendiente |
| Interfaz web (Flask) | Esqueleto mínimo; `/` responde |
| Tests | Pendientes |
| Informe | Borrador en `docs/INFORME.md` |

> El prototipo Tkinter sirve para visualizar la idea, pero todavía no usa los
> algoritmos de `core/`. La versión que se va a entregar será web con Flask.

## Estructura

```text
Sudoku/
├── core/
│   ├── board.py
│   ├── rules.py
│   ├── constraints.py
│   ├── solver.py
│   └── generator.py
├── ui/
│   ├── __init__.py
│   ├── app.py          # prototipo Tkinter
│   ├── adapter.py      # puente provisional hacia la UI
│   ├── theme.py
│   └── web/
│       ├── app.py      # Flask mínimo
│       ├── index.html
│       └── static/
│           ├── app.js
│           └── style.css
├── docs/
│   ├── PLAN.md
│   └── INFORME.md
├── main.py             # lanza el prototipo Tkinter
├── requirements.txt    # Flask + pytest
├── .gitignore
└── README.md
```

## Instalación para el equipo

Requisitos:

- Python 3.14 (o 3.11+).
- Git.
- En Windows, Tkinter ya viene con Python. En Linux puede faltar:
  `sudo apt install python3-tk`.

Windows (`cmd.exe`):

```bat
git clone https://github.com/Yuls-Ch/Sudokode.git
cd Sudokode
py -3.14 -m venv .venv
.venv\Scripts\activate.bat
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

Linux/macOS:

```bash
git clone https://github.com/Yuls-Ch/Sudokode.git
cd Sudokode
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

> `core/` solo usa la biblioteca estándar. Flask es para la web y `pytest`
> para las pruebas.

## Ejecutar el prototipo

```powershell
py main.py
```

> En esta máquina `python main.py` no funciona porque `python` apunta al alias
> de Microsoft Store. Usá `py` o activá un entorno virtual.

## Ejecutar la web (Flask)

En `cmd.exe`, la activación correcta del entorno es:

```bat
.venv\Scripts\activate.bat
python -m flask --app ui.web.app run --debug
```

También se puede ejecutar sin activar:

```powershell
.venv\Scripts\python.exe -m flask --app ui.web.app run --debug
```

Abrir <http://127.0.0.1:5000/>. Flask ya está instalado dentro de `.venv`.

El prototipo permite:

- generar una partida por nivel,
- seleccionar celdas con el mouse o las flechas,
- escribir números con el teclado o el panel,
- borrar, deshacer y cronometrar,
- validar conflictos de fila, columna y subcuadrícula,
- ver la solución del generador con el botón **VER SOLUCIÓN**.

## Limitaciones conocidas

1. **Unicidad**: `ui/adapter.py` quita pistas al azar sin comprobar cuántas
   soluciones quedan. Puede generar tableros con más de una solución. La
   corrección depende de `core/generator.py` y de `contar_soluciones()`.
2. **UI ↔ core**: la UI todavía no llama a `core/`; usa el adaptador
   provisional.
3. **Sin solver real en la UI**: el botón **VER SOLUCIÓN** muestra la solución
   guardada por el generador, no ejecuta backtracking, MRV ni propagación.
4. **Web mínima**: por ahora solo existe la ruta `/`; falta el tablero y la API.
5. **Sin tests**: no hay pruebas automatizadas en este momento.

## Reparto del trabajo

El detalle actualizado está en [`docs/PLAN.md`](docs/PLAN.md):

| Quién | Archivos | Entrega |
| --- | --- | --- |
| Yuls | `ui/`, `main.py`, `benchmark.py`, README, Git | UI web Flask, conexión al core, benchmark y demo |
| A | `core/board.py`, `core/rules.py`, `core/generator.py` | Tablero, reglas y generador con solución única |
| B | `core/solver.py` | Backtracking, conteo de soluciones y despachador |
| C | `core/constraints.py` | Propagación de restricciones y MRV |
| Todos | `docs/INFORME.md` | Sección de lo que implementó cada uno |

## Próxima etapa: Flask

La versión web va a vivir en `ui/web/` y va a reutilizar `core/` mediante
`ui/adapter.py`. Endpoints previstos:

- `POST /api/generar`
- `POST /api/resolver`
- `POST /api/validar`
- `POST /api/contar`

La UI va a mostrar el tablero inicial, la solución, los conflictos y las
métricas de las tres estrategias.

## Git

El repositorio todavía no tiene commits. `_referencia/` y `__pycache__/` están
ignorados por `.gitignore` y no se suben.

Antes de commitear, actualizar este README y `docs/PLAN.md` si cambia el
alcance. No agregar archivos generados ni `_referencia/`.
