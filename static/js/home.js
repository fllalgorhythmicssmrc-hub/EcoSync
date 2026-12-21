// home.js - small checks for the Stage 0 home page.
// JavaScript runs inside the browser, not in Python.

// Change one line in the "Stage 0 checks" list.
function setCheck(id, isGood, message) {
  const line = document.getElementById(id);
  line.className = isGood ? "ok" : "info";
  line.querySelector(".icon").textContent = isGood ? "✔" : "ℹ";
  line.lastChild.textContent = " " + message;
}

// Check 1: if this code runs at all, JavaScript works.
setCheck("script-check", true, "JavaScript works.");

// Check 2: is the laptop online? EcoSync should work either way.
function showInternet() {
  if (navigator.onLine) {
    setCheck("internet-check", true,
      "Internet is ON. Turn Wi-Fi off and reload: this page should still work.");
  } else {
    setCheck("internet-check", true,
      "Internet is OFF, and EcoSync still works. Offline test passed!");
  }
}
showInternet();

// Update the message if Wi-Fi is switched on or off while the page is open.
window.addEventListener("online", showInternet);
window.addEventListener("offline", showInternet);
