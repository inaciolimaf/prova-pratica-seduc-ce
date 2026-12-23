import type { QueryClient } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";
import { fetchMe, accountKeys } from "../../api/accounts";
import type { Account } from "../../api/accounts-types";
import { ApiError } from "../../api/client";
import { CHANGE_PASSWORD_PATH, LOGIN_PATH } from "../../lib/session";
import { openStoreFor } from "../../lib/store";

/**
 * The route guard, run before every screen (the root route's `beforeLoad`). The sign-in screen is the only one
 * without a session. Otherwise `GET /api/auth/me` must answer: a 401 sends the person to `/entrar` with the page
 * to return to; a forced password change comes before anything else. Once the person is known, this browser's
 * copy of the rehearsal is opened for them.
 */
export async function guardRoute(queryClient: QueryClient, pathname: string, href: string): Promise<void> {
  if (pathname === LOGIN_PATH) return;
  const me = await signedInAccount(queryClient, href);
  openStoreFor(me.id);
  if (me.mustChangePassword && pathname !== CHANGE_PASSWORD_PATH)
    throw redirect({ to: CHANGE_PASSWORD_PATH });
  if (!me.mustChangePassword && pathname === CHANGE_PASSWORD_PATH) throw redirect({ to: "/" });
}

async function signedInAccount(queryClient: QueryClient, href: string): Promise<Account> {
  try {
    return await queryClient.ensureQueryData({
      queryKey: accountKeys.me,
      queryFn: fetchMe,
      // The cached person answers at once; a stale one is checked again in the background.
      revalidateIfStale: true,
      staleTime: 60_000,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      throw redirect({ to: LOGIN_PATH, search: { voltar: href } });
    }
    throw error;
  }
}
