import Link from 'next/link'
import { ArrowRight, Globe, Swords, Trophy, Users } from 'lucide-react'

const FEATURES = [
  {
    title: 'Combats',
    description: 'Le programme, les scores en direct et les résultats de chaque combat.',
    icon: Swords,
    url: '/matches',
  },
  {
    title: 'Compétitions',
    description: 'Les compétitions, leurs éditions et leurs phases, des qualifications à la finale.',
    icon: Trophy,
    url: '/competitions',
  },
  {
    title: 'Lutteurs',
    description: 'Le profil de chaque lutteur, sa région et ses résultats.',
    icon: Users,
    url: '/fighters',
  },
  {
    title: 'Régions',
    description: 'Les régions engagées et les lutteurs qui portent leurs couleurs.',
    icon: Globe,
    url: '/regions',
  },
]

export function FeaturesSection() {
  return (
    <section aria-labelledby="explorer" className="container mx-auto px-4">
      <div className="mx-auto mb-10 max-w-2xl text-center">
        <h2 id="explorer" className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
          Toute la lutte traditionnelle <span className="text-primary">au même endroit</span>
        </h2>
        <p className="mt-3 text-muted-foreground">Suivez les combats, les lutteurs et les régions toute la saison.</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map(({ title, description, icon: Icon, url }) => (
          <li key={url}>
            <Link
              href={url}
              className="group flex h-full flex-col rounded-xl border bg-card p-5 outline-none transition-colors hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span className="mb-4 w-fit rounded-lg bg-primary/10 p-3 text-primary">
                <Icon className="size-6" aria-hidden />
              </span>
              <span className="flex items-center gap-2 font-semibold">
                {title}
                <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1" aria-hidden />
              </span>
              <span className="mt-1 text-sm text-muted-foreground">{description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
