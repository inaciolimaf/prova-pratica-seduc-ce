import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import { takeUnanswered } from "./helpers/api";

configure({ asyncUtilTimeout: 4000 });

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  const missing = takeUnanswered();
  if (missing.length > 0) throw new Error(`Chamada sem resposta canned na fake API: ${missing.join(", ")}`);
});
