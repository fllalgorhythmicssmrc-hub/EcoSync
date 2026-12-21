# Lesson 0: Setting up EcoSync on a MacBook

**Goal:** get the EcoSync app running on your laptop, and prove it works
with no internet.

**Time:** about 20 minutes the first time.

---

## Big ideas first

- **Python** is a programming language. Our app is written in it.
- **Flask** is a small Python tool that turns Python code into web pages.
- **Terminal** is an app on the Mac where you type commands instead of clicking.
- **A server** is a program that sends web pages to a browser. When you run
  EcoSync, your own laptop is the server, and your browser visits it.
- **127.0.0.1** is a special address that means "this computer". So the app
  never leaves your laptop.
- **A virtual environment** (`.venv`) is a private box for this project's
  Python tools, so they don't mix with anything else on the laptop.

---

## Step 1: Install Python (once per laptop)

1. Go to **python.org**, click **Downloads**, and download the latest
   Python 3 for macOS.
2. Open the downloaded file and click through the installer.
3. Open **Terminal** (press Command + Space, type `Terminal`, press Return).
4. Type this and press Return:

   ```
   python3 --version
   ```

   ✅ You should see something like `Python 3.13.1`. Any number that starts
   with 3.10 or higher is fine.

## Step 2: Get the EcoSync code

1. On the EcoSync GitHub page, click the green **Code** button, then
   **Download ZIP**.
2. Unzip it and move the folder to your **Desktop**. Rename the folder to
   `ecosync` if it has a longer name.

## Step 3: Make the private box and install Flask (once)

In Terminal, type these lines one at a time, pressing Return after each:

```
cd ~/Desktop/ecosync
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
```

What each line does:

| Command | What it means |
|---|---|
| `cd ~/Desktop/ecosync` | "Change directory": go into the ecosync folder |
| `python3 -m venv .venv` | Make the private box called `.venv` |
| `source .venv/bin/activate` | Step into the box. You will see `(.venv)` at the start of the line |
| `python3 -m pip install -r requirements.txt` | Install the tools listed in `requirements.txt` (Flask and pytest) |

✅ The last line should end with `Successfully installed ...`.

## Step 4: Start the app

```
python3 run.py
```

✅ You should see `Open this address in your browser: http://127.0.0.1:5050`.

Open Chrome or Safari and go to **http://127.0.0.1:5050**.

✅ You should see a soil-brown top bar and **"Hello, EcoSync!"**.

To stop the app, click on the Terminal window and press **Control + C**.

## Step 5: The offline test

1. Keep the app running.
2. Turn **Wi-Fi off** (click the Wi-Fi icon at the top of the screen).
3. Reload the page in the browser.

✅ The page still shows, and the checks say
**"Internet is OFF, and EcoSync still works. Offline test passed!"**

Turn Wi-Fi back on when you're done.

## Step 6: Run the automatic tests

Stop the app first (Control + C), then type:

```
python3 -m pytest
```

✅ You should see `5 passed`. Each dot is one test that passed.

---

## Every time after today

You only need Steps 1 to 3 once. After that, just:

```
cd ~/Desktop/ecosync
source .venv/bin/activate
python3 run.py
```

## If something goes wrong

| Problem | Fix |
|---|---|
| `command not found: python3` | Python is not installed. Do Step 1 again |
| `No module named flask` | You forgot `source .venv/bin/activate`, or skipped Step 3 |
| `Address already in use` | The app is already running in another Terminal window. Close it, or press Control + C there |
| The browser says "can't connect" | The app is not running. Do Step 4 |

## Look inside the code

Open these files in a text editor and read the comments (lines starting with `#`):

1. `run.py`: starts the app.
2. `ecosync/__init__.py`: makes the home page. Find `@app.route("/")`.
3. `templates/home.html`: the words on the page.
4. `static/css/earth.css`: the colours.

**Try it:** in `templates/home.html`, change `Hello, EcoSync!` to your team's
name. Save, reload the browser. Then change it back, and run the tests again.
