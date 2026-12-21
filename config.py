"""
config.py - EcoSync's settings, all in one place.

If you want to change a setting (like the port number), change it here,
not inside the other files.
"""

import os

# The folder this file lives in. Everything else is found from here.
APP_FOLDER = os.path.dirname(os.path.abspath(__file__))

# Where EcoSync keeps its own data (photos, database, exports).
# It is created the first time the app runs, and Git ignores it.
DATA_FOLDER = os.path.join(APP_FOLDER, "data")

# The app runs only on this laptop. 127.0.0.1 means "this computer".
HOST = "127.0.0.1"

# The "door number" the browser uses to reach the app.
# The address in the browser will be http://127.0.0.1:5050
# (We do not use 5000, because macOS uses that port for AirPlay.)
PORT = 5050

# The version of the app. We add 1 to the stage number as we build.
VERSION = "0.0 (Stage 0: set up)"
