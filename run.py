"""
run.py - Starts EcoSync.

How to use it (in Terminal, inside the ecosync folder):
    python3 run.py

Then open this address in your browser:
    http://127.0.0.1:5050

To stop the app, go back to Terminal and press Control + C.
"""

import config
from ecosync import create_app

# Build the app (the recipe is in ecosync/__init__.py).
app = create_app()

# This part only runs when you type "python3 run.py".
if __name__ == "__main__":
    print()
    print("EcoSync is starting...")
    print(f"Open this address in your browser: http://{config.HOST}:{config.PORT}")
    print("Press Control + C here to stop it.")
    print()
    app.run(host=config.HOST, port=config.PORT, debug=True)
