import KitchenEntrance from "@/components/KitchenEntrance";
import { getCurrentUser } from "@/lib/auth";

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-cream">
      <KitchenEntrance user={user} />
    </main>
  );
}
