import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  accountKeys,
  changePassword,
  createUser,
  fetchAdminUsers,
  fetchMe,
  login,
  logout,
  resetPassword,
  updateUser,
} from "../../api/accounts";
import type { Account, LoginInput, PasswordChangeInput, UpdateUserInput } from "../../api/accounts-types";
import { openStoreFor, setStoreOwner } from "../../lib/store";

/** The signed-in person. Enabled only where a session is expected: the sign-in screen has none. */
export function useAccount(enabled = true) {
  return useQuery<Account>({ queryKey: accountKeys.me, queryFn: fetchMe, enabled, retry: false });
}

/** The admin's list of users; only the admin screen asks for it. */
export function useAdminUsers(enabled: boolean) {
  return useQuery({ queryKey: accountKeys.adminUsers, queryFn: fetchAdminUsers, enabled, retry: false });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput) => login(input),
    onSuccess: (account) => {
      queryClient.setQueryData(accountKeys.me, account);
      openStoreFor(account.id);
    },
  });
}

/** Ends the session on the server, then forgets everything this browser knew about the person. */
export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => logout(),
    onSettled: () => {
      setStoreOwner(null);
      queryClient.clear();
    },
  });
}

export function useChangePassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: PasswordChangeInput) => changePassword(input),
    onSuccess: () => {
      // The server revoked the other sessions and cleared the forced change: the guard lets the person through.
      queryClient.setQueryData<Account>(accountKeys.me, (me) =>
        me ? { ...me, mustChangePassword: false } : me,
      );
    },
  });
}

/** Admin writes: each one refreshes the list the table shows. */
function useAdminWrite<I, O>(write: (input: I) => Promise<O>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: write,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: accountKeys.adminUsers }),
  });
}

export function useCreateUser() {
  return useAdminWrite(createUser);
}

export function useUpdateUser() {
  return useAdminWrite(({ id, ...input }: UpdateUserInput & { id: number }) => updateUser(id, input));
}

export function useResetPassword() {
  return useAdminWrite(({ id, password }: { id: number; password: string }) =>
    resetPassword(id, { password }),
  );
}
