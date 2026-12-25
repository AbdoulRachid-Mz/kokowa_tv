import { Wrench } from "lucide-react";
import { StatusPage } from "./status-page";

export function MaintenanceMode() {
  return (
    <main>
      <StatusPage
        icon={Wrench}
        title="Nous revenons bientôt"
        message="Le site est en maintenance. Merci de revenir dans quelques instants."
      />
    </main>
  );
}
