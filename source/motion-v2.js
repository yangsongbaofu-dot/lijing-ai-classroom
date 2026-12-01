// One clock for the active slide. No frames run for a hidden tab.
const sceneMotion = (() => {
  const timelines = new Set();
  let paused = false;
  let reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let frame;
  let last;

  function sync() {
    if (paused || document.hidden || ![...timelines].some((track) => track.running)) {
      cancelAnimationFrame(frame);
      frame = undefined;
      last = undefined;
    } else if (frame === undefined) {
      frame = requestAnimationFrame(tick);
    }
  }

  function tick(now) {
    frame = undefined;
    const delta = last === undefined ? 0 : Math.min(now - last, 160);
    last = now;
    for (const track of timelines) track.advance(delta);
    sync();
  }

  function timeline({ duration, update, complete, autoplay = false, loop = false, animateInReduced = false }) {
    let elapsed = 0;
    function finish() {
      if (complete) complete();
    }
    const track = {
      running: false,
      advance(delta) {
        if (!this.running) return;
        elapsed = Math.min(duration, elapsed + delta);
        update(elapsed);
        if (elapsed < duration) return;
        if (loop) elapsed = 0;
        else {
          this.running = false;
          finish();
        }
      }
    };
    const control = {
      play() {
        if (reduced && !animateInReduced) {
          control.seek(duration);
          finish();
          return;
        }
        if (elapsed === duration) control.seek(0);
        track.running = true;
        sync();
      },
      pause() { track.running = false; sync(); },
      seek(value) { elapsed = Math.min(duration, Math.max(0, value)); update(elapsed); },
      reset() { control.pause(); control.seek(0); },
      dispose() { track.running = false; timelines.delete(track); sync(); }
    };
    track.reduce = () => {
      if (reduced && track.running && !animateInReduced) {
        control.pause();
        control.seek(duration);
        finish();
      }
    };
    timelines.add(track);
    update(0);
    if (autoplay) control.play();
    return control;
  }

  document.addEventListener("visibilitychange", sync);
  return {
    timeline,
    updateSettings(nextPaused, nextReduced) {
      paused = nextPaused;
      reduced = nextReduced;
      for (const track of timelines) track.reduce();
      sync();
    },
    get reduced() { return reduced; },
    get paused() { return paused; }
  };
})();
