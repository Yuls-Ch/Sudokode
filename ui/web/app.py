from flask import Flask, render_template

app = Flask(__name__, template_folder=".", static_folder="static")


@app.get("/")
def index():
    return render_template("index.html")
