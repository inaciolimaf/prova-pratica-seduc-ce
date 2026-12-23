import { getRouteApi } from "@tanstack/react-router";
import { screen } from "../lib/screen";
import { LoginScreen } from "../modules/accounts";

const route = getRouteApi("/entrar");

function Login() {
  const { voltar } = route.useSearch();
  return <LoginScreen voltar={voltar} />;
}

export const Screen = screen("/entrar", Login);
