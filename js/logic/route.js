// route.js - turns targets into Seedbot moves: turn, then drive.      Feature E7
//
// Seedbot starts on marker O (x = 0, y = 0), facing the Y marker.
// Facing Y = heading 0°. Turning right makes the heading bigger.
//
// For each target:
//   1. How far right (dx) and ahead (dy) is it from where Seedbot is?
//   2. Which way must it face?  angle = atan2(dx, dy)   (0° = towards Y)
//   3. Turn = that angle minus the way it faces now (the short way round).
//   4. Move = the straight-line distance, sqrt(dx² + dy²)  (Pythagoras).
// We round each turn to whole degrees and each move to whole cm, because
// that is what we type into SPIKE. We keep track of the ROUNDED heading,
// so small rounding errors do not add up from step to step.


EcoSync.seedbotRoute = {
  // Put targets in a short order: always go to the nearest one not yet visited.
  // ("Nearest neighbour". Not always the very shortest trip, but close and simple.)
  order(targets) {
    const left = targets.slice();
    const ordered = [];
    let here = [0, 0];
    while (left.length > 0) {
      let best = 0;
      for (let i = 1; i < left.length; i++) {
        if (EcoSync.geometry.distance(here, [left[i].x, left[i].y]) <
            EcoSync.geometry.distance(here, [left[best].x, left[best].y])) best = i;
      }
      const next = left.splice(best, 1)[0];
      ordered.push(next);
      here = [next.x, next.y];
    }
    return ordered;
  },

  // Make an angle between -180 and 180 (the short way round).
  shortWay(degrees) {
    let a = ((degrees + 180) % 360 + 360) % 360 - 180;
    if (a === -180) a = 180;
    return a;
  },

  // The steps for targets that are already in order.
  steps(ordered) {
    const steps = [];
    let here = [0, 0];
    let heading = 0;
    ordered.forEach((target, index) => {
      const dx = target.x - here[0];
      const dy = target.y - here[1];
      const wanted = (Math.atan2(dx, dy) * 180) / Math.PI;
      const turn = Math.round(this.shortWay(wanted - heading)) || 0;   // "|| 0" turns -0 into 0
      heading += turn;
      steps.push({
        step: index + 1,
        target: target.code,
        x: target.x,
        y: target.y,
        turnDeg: turn,
        moveCm: Math.round(Math.hypot(dx, dy)),
        action: "drop_seed",
      });
      here = [target.x, target.y];
    });
    return steps;
  },

  // Order the targets and make the steps in one go.
  plan(targets) {
    return this.steps(this.order(targets));
  },

  // "turn right (56)" or "turn left (90)".
  turnWords(degrees) {
    if (degrees === 0) return "(no turn)";
    return degrees > 0 ? `turn right (${degrees})` : `turn left (${-degrees})`;
  },

  // The route as SPIKE word blocks, to copy into the SPIKE app by hand.
  spikeText(steps, title) {
    const lines = [
      `# ${title}`,
      "when program starts",
      "  set movement motors to A + B",
      "  set movement speed to 30 %",
      "  set 1 motor rotation to 17.6 cm moved     (56 mm wheel; measure yours)",
      "",
    ];
    for (const s of steps) {
      lines.push(`  Step ${s.step} - ${s.target}   (x ${Math.round(s.x)}, y ${Math.round(s.y)})`);
      if (s.turnDeg !== 0) lines.push(`  ${this.turnWords(s.turnDeg)}`);
      lines.push(`  move forward for ${s.moveCm} cm`);
      lines.push("  run motor C for 1 rotation                (seed dropper)");
      lines.push("");
    }
    lines.push(
      'My Block "turn right (degrees)" uses the hub\'s gyro:',
      "  set yaw angle to 0",
      "  start moving, turning right on the spot",
      "  wait until yaw angle >= degrees",
      "  stop moving",
      'My Block "turn left (degrees)" is the same, turning left,',
      "  and waits until yaw angle <= -degrees.");
    return lines.join("\n");
  },
};
