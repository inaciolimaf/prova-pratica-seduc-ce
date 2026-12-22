import { useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";
import { loadState, saveState } from "../../lib/store";

/** "Ensaiar": the theme goes to the rehearsal (saved in this browser), then the Simulado opens. */
export function useRehearse(): (subject: string, label: string, theme: string) => void {
  const navigate = useNavigate();
  return useCallback(
    (subject: string, label: string, theme: string) => {
      saveState({ ...loadState(), subject, themeLabel: label, theme });
      void navigate({ to: "/simulado" });
    },
    [navigate],
  );
}
