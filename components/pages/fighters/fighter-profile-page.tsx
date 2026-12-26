// components/fighters/fighter-profile-page.tsx
'use client'

import { useQuery } from '@tanstack/react-query'
import { getMobileFighterById, getMobileFighterMatches } from '@/actions/mobile/fighters'
import { FighterHeader } from './profile/fighter-header'
import { FighterStats } from './profile/fighter-stats'
import { FighterAchievements } from './profile/fighter-achievements'
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FighterBio } from './profile/fighter-bio'
import { FighterMatches } from './profile/fighter-matches'
import { FighterCards } from './profile/fighter-cards'
import { FighterTransfers } from './profile/fighter-transfers'

interface FighterProfilePageProps {
  fighterId: number
  /** Fiche lue par le serveur : la page s'affiche complète dès l'arrivée */
  initialData: NonNullable<Awaited<ReturnType<typeof getMobileFighterById>>['data']>
}

export default function FighterProfilePage({ fighterId, initialData }: FighterProfilePageProps) {
  const { data: fighterData } = useQuery({
    queryKey: ['fighter', fighterId],
    queryFn: async () => {
      const result = await getMobileFighterById(fighterId)
      if (!result.success || !result.data) {
        throw new Error(result.error?.message || 'Lutteur non trouvé')
      }
      return result.data
    },
    initialData,
    staleTime: 60_000,
  })

  const { data: matchesData, isLoading: matchesLoading } = useQuery({
    queryKey: ['fighter-matches', fighterId],
    queryFn: async () => {
      const result = await getMobileFighterMatches(fighterId)
      if (!result.success || !result.data) {
        throw new Error(result.error?.message || 'Erreur lors du chargement des combats')
      }
      return result.data
    },
    enabled: !!fighterId
  })

  // La région, les statistiques et les cartons sont rangés dans la fiche du lutteur
  const fighter = fighterData?.fighter
  const { region, stats, achievements, transfers, cards } = fighter ?? {}

  return (
    <div className="min-h-screen">
      {/* Background */}
      <div className="fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-primary/5" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-500/10 via-transparent to-transparent" />
      </div>

      <div className="relative">
        <FighterHeader fighter={fighter} region={region} />

        <div className="container mx-auto px-4 py-8">
          <Tabs defaultValue="infos">
            <TabsList className="mb-4 w-full sm:w-fit">
              <TabsTrigger value="infos">Infos</TabsTrigger>
              <TabsTrigger value="stats">Statistiques</TabsTrigger>
              <TabsTrigger value="matches">Combats</TabsTrigger>
              {achievements?.length > 0 && <TabsTrigger value="titles">Palmarès</TabsTrigger>}
            </TabsList>

            <TabsContent value="infos" className="space-y-6">
              <FighterBio fighter={fighter} />
              {transfers?.length > 0 && <FighterTransfers transfers={transfers} />}
            </TabsContent>

            <TabsContent value="stats" className="space-y-6">
              <FighterStats stats={stats} fighter={fighter} />
              {cards?.length > 0 && <FighterCards cards={cards} />}
            </TabsContent>

            <TabsContent value="matches">
              <FighterMatches
                matches={matchesData?.matches?.all || []}
                loading={matchesLoading}
                fighterId={fighterId}
              />
            </TabsContent>

            {achievements?.length > 0 && (
              <TabsContent value="titles">
                <FighterAchievements achievements={achievements} />
              </TabsContent>
            )}
          </Tabs>
        </div>
      </div>
    </div>
  )
}