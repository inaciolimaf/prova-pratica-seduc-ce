/**
 * Mounts a whole screen the way the app does: the app's own `createAppRouter` (so the production defaults run:
 * the loading and error screens, the 404), a memory history at `path`, a QueryClient and the fake API as `fetch`.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, vi } from "vitest";
import { createAppRouter } from "../../src/router";
import { fakeApi, type FakeApi } from "./api";

export interface MountedScreen {
  router: ReturnType<typeof createAppRouter>;
  queryClient: QueryClient;
  api: FakeApi;
  user: ReturnType<typeof userEvent.setup>;
}

/** Renders the app at `path` with `api` answering every request. Resolves when the route has loaded. */
export async function renderScreen(path: string, options: { api?: FakeApi } = {}): Promise<MountedScreen> {
  const api = options.api ?? fakeApi();
  vi.stubGlobal("fetch", api.fetch);
  if (!window.matchMedia) {
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
  }
  window.scrollTo = () => {};
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const router = createAppRouter(queryClient, createMemoryHistory({ initialEntries: [path] }));
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  await act(() => router.load());
  // The first queries of the screen are answered before the test looks at it.
  await waitFor(() => expect(queryClient.isFetching()).toBe(0));
  return { router, queryClient, api, user };
}

/** Each screen is one board (spec 04 §2): the whole-screen tests call this once the screen has loaded. */
export function expectOneBoard() {
  expect(document.querySelectorAll("[data-board]")).toHaveLength(1);
}
