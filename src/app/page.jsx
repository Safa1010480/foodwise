import KitchenEntrance from "@/components/KitchenEntrance";
import DatabaseStatusCard from "@/components/DatabaseStatusCard";
import { getCurrentUser } from "@/lib/auth";

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <main className="min-h-screen bg-cream">
      <KitchenEntrance user={user} />

      <div className="mx-auto w-full max-w-2xl px-4 pb-12 sm:px-8">
        <DatabaseStatusCard />
      </div>
    </main>
  );
}
