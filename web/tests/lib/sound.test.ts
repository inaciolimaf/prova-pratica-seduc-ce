import { afterEach, describe, expect, it, vi } from "vitest";
import { beep, unlockAudio } from "../../src/lib/sound";

const resume = vi.fn(() => Promise.resolve());
const start = vi.fn();

class FakeAudioContext {
  state = "suspended";
  currentTime = 0;
  destination = {};
  resume = resume;
  createOscillator() {
    return { frequency: { value: 0 }, connect: vi.fn(), start, stop: vi.fn() };
  }
  createGain() {
    return { gain: { setValueAtTime: vi.fn() }, connect: vi.fn() };
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("áudio do bipe", () => {
  it("o gesto que começa a aula libera o áudio: o contexto é retomado", () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    unlockAudio();
    expect(resume).toHaveBeenCalledTimes(1);
  });

  it("o bipe toca depois do gesto", () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    beep(440, 100);
    expect(start).toHaveBeenCalled();
  });
});
