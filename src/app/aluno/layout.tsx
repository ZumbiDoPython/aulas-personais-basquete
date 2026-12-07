import { StudentShell } from "@/components/app/shells";

export const instant = false;

export default function Layout({ children }: { children: React.ReactNode }) {
  return <StudentShell>{children}</StudentShell>;
}
