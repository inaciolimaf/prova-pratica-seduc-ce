import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCountdown } from "../../src/modules/rehearsal/useCountdown";
import { useLessonTimer } from "../../src/modules/rehearsal/useLessonTimer";

const { beep } = vi.hoisted(() => ({ beep: vi.fn() }));
vi.mock("../../src/lib/sound", () => ({ beep }));

beforeEach(() => {
  vi.useFakeTimers();
  beep.mockClear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("cronômetro da aula", () => {
  it("termina sozinho aos 20 minutos, com alarme", () => {
    const onFinish = vi.fn();
    const { result } = renderHook(() => useLessonTimer({ beep15: false, onFinish }));
    act(() => result.current.start());
    expect(result.current.running).toBe(true);
    act(() => vi.advanceTimersByTime(1_250_000));
    expect(result.current.running).toBe(false);
    expect(onFinish).toHaveBeenCalledWith(1200, true);
    expect(beep).toHaveBeenCalledWith(440, 600);
  });

  it("o candidato encerra antes: a duração é o tempo real", () => {
    const onFinish = vi.fn();
    const { result } = renderHook(() => useLessonTimer({ beep15: false, onFinish }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(93_000));
    act(() => result.current.finish());
    expect(onFinish).toHaveBeenCalledWith(93, false);
    expect(beep).not.toHaveBeenCalledWith(440, 600);
  });

  it("bipe aos 15 minutos só quando pedido, e uma vez", () => {
    const onFinish = vi.fn();
    const { result } = renderHook(() => useLessonTimer({ beep15: true, onFinish }));
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(960_000));
    expect(beep.mock.calls.filter(([freq]) => freq === 660)).toHaveLength(1);
    act(() => result.current.finish());
  });

  it("finish sem aula em andamento não faz nada", () => {
    const onFinish = vi.fn();
    const { result } = renderHook(() => useLessonTimer({ beep15: false, onFinish }));
    act(() => result.current.finish());
    expect(onFinish).not.toHaveBeenCalled();
  });
});

describe("contagem da arguição", () => {
  it("começa em 5 minutos, avisa ao terminar e só avisa uma vez", () => {
    const onDone = vi.fn();
    const { result } = renderHook(() => useCountdown(300, onDone));
    expect(result.current.remaining).toBeNull();
    act(() => result.current.start());
    expect(result.current.remaining).toBe(300);
    act(() => vi.advanceTimersByTime(301_000));
    expect(result.current.remaining).toBe(0);
    expect(onDone).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(5_000));
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
