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
