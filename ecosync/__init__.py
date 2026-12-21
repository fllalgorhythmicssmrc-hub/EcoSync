"""
ecosync/__init__.py - Builds the EcoSync app.

Flask is a small tool that turns Python functions into web pages.
Each function below has a "route": the address that shows its page.
For example, the route "/" is the home page.
"""

import os

from flask import Flask, render_template

import config


def create_app():
    """Make the EcoSync app and return it."""

    # Tell Flask where our HTML pages (templates) and styles (static) live.
    app = Flask(
        __name__,
        template_folder=os.path.join(config.APP_FOLDER, "templates"),
        static_folder=os.path.join(config.APP_FOLDER, "static"),
    )

    # Make the data folder if it is not there yet.
    os.makedirs(config.DATA_FOLDER, exist_ok=True)

    # ----- Pages -----

    @app.route("/")
    def home():
        """The home page: a hello message and the build plan."""
        return render_template("home.html", version=config.VERSION)

    @app.route("/status")
    def status():
        """A tiny check that the app is alive. Tests use it too."""
        return {"app": "EcoSync", "status": "running", "version": config.VERSION}

    return app
