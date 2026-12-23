import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import { setUnauthorizedHandler } from "../src/api/client";
import { setStoreOwner } from "../src/lib/store";
import { takeUnanswered } from "./helpers/api";
import { ACCOUNT } from "./helpers/data";

configure({ asyncUtilTimeout: 4000 });

beforeEach(() => {
  // The signed-in person of every test: their copy of the rehearsal is the one the screens read and write.
  setStoreOwner(ACCOUNT.id);
  // A 401 would navigate the page; the tests that check the redirect replace this with their own handler.
  setUnauthorizedHandler(() => {});
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  setStoreOwner(null);
  const missing = takeUnanswered();
  if (missing.length > 0) throw new Error(`Chamada sem resposta canned na fake API: ${missing.join(", ")}`);
});
