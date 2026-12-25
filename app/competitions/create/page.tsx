import { redirect } from "next/navigation";

// La création se fait dans l'administration.
export default function Page() {
  redirect("/ad/competitions/create");
}
