import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCountdown } from "../../src/modules/rehearsal/useCountdown";

const { beep } = vi.hoisted(() => ({ beep: vi.fn() }));
vi.mock("../../src/lib/sound", () => ({ beep, unlockAudio: vi.fn() }));

beforeEach(() => {
  vi.useFakeTimers();
  beep.mockClear();
});

afterEach(() => {
  vi.useRealTimers();
});

const tick = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("useCountdown: parar à mão congela o relógio", () => {
  it("'stop' deixa o restante onde estava, e não toca o alarme depois", () => {
    const { result } = renderHook(() => useCountdown(10));
    act(() => result.current.start());
    tick(3_000);
    expect(result.current.remaining).toBe(7);

    act(() => result.current.stop());
    tick(20_000);
    expect(result.current.remaining).toBe(7);
    expect(beep).not.toHaveBeenCalled();
  });

  it("parar a um segundo do fim não toca o alarme de fim de tempo", () => {
    const { result } = renderHook(() => useCountdown(10));
    act(() => result.current.start());
    tick(9_700);
    act(() => result.current.stop());
    expect(result.current.remaining).toBe(1);
    tick(5_000);
    expect(beep).not.toHaveBeenCalled();
  });

  it("chegar a zero pelo relógio toca o alarme uma vez", () => {
    const { result } = renderHook(() => useCountdown(5));
    act(() => result.current.start());
    tick(6_000);
    expect(result.current.remaining).toBe(0);
    expect(beep).toHaveBeenCalledTimes(1);
  });

  it("'start' depois de 'stop' começa de novo, do limite cheio", () => {
    const { result } = renderHook(() => useCountdown(10));
    act(() => result.current.start());
    tick(4_000);
    act(() => result.current.stop());
    act(() => result.current.start());
    expect(result.current.remaining).toBe(10);
    tick(2_000);
    expect(result.current.remaining).toBe(8);
  });
});
