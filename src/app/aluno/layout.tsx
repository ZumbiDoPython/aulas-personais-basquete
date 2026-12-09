import { redirect } from "next/navigation";

export const instant = false;

export default function Layout({ children }: { children: React.ReactNode }) {
  void children;
  redirect("/entrar");
}
