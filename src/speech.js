// MechaLens — HCI HA3, Group F.
// AI-generated (Claude, Anthropic, model claude-opus-5-5, 2026-12-20): optional spoken guidance via the
// browser SpeechSynthesis API. The same text is always shown as a caption (text fallback).

const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
let muted = false;

export const speech = {
  available: !!synth,
  get muted() {
    return muted;
  },
  setMuted(value) {
    muted = value;
    if (muted && synth) synth.cancel();
  },
  say(text) {
    if (!synth || muted || !text) return;
    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-GB';
      u.rate = 1.08;
      synth.speak(u);
    } catch (e) {
      /* speech is optional – captions remain visible */
    }
  },
  stop() {
    if (synth) synth.cancel();
  }
};

// End of AI-generated code
