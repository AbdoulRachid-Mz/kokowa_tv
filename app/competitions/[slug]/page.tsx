// app/competitions/[slug]/page.tsx
import { notFound } from 'next/navigation'
import CompetitionDetailPage from '@/components/pages/competitions/competition-detail-page'

interface PageProps {
  params: Promise<{
    slug: string
  }>
}

export default async function CompetitionDetailRoute({ params }: PageProps) {
  // Le dossier s'appelle [slug] : la valeur est un slug ou un numéro de compétition
  const { slug } = await params
  return <CompetitionDetailPage competitionId={decodeURIComponent(slug)} />
}