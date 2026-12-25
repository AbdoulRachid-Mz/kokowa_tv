// components/editions/sections/editions-hero.tsx
'use client'

import { motion, Variants } from 'framer-motion'
import { Typography } from '@/components/ui/typography'
import { Calendar } from 'lucide-react'
import { useScreenSize } from '@/hooks/use-screen'

export function EditionsHero() {
  const { isSmallScreen } = useScreenSize()

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
        delayChildren: 0.1
      }
    }
  }

  const itemVariants: Variants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.6, ease: "easeOut" }
    }
  }

  return (
    <section className="relative pt-16 pb-6 overflow-hidden">
      {/* Background elements */}
      <div className="absolute inset-0">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          className="absolute top-1/4 right-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl"
        />
      </div>

      <div className="container mx-auto px-3 relative z-10">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="text-center max-w-4xl mx-auto"
        >
          {/* Badge */}
          <motion.div
            variants={itemVariants}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-8"
          >
            <Calendar className="h-4 w-4 text-primary" />
            <Typography variant="body-sm" weight="medium">
              Éditions des Compétitions
            </Typography>
          </motion.div>

          {/* Main title */}
          <motion.div variants={itemVariants}>
            <Typography 
              variant={isSmallScreen ? "h1" : "h1"} 
              weight="bold" 
              className="mb-6"
            >
              Découvrez toutes les{' '}
              <span className="text-primary">Éditions</span>
            </Typography>
          </motion.div>

          {/* Subtitle */}
          <motion.div variants={itemVariants}>
            <Typography 
              variant={isSmallScreen ? "body-lg" : "h4"} 
              theme="muted" 
              className="max-w-2xl mx-auto"
            >
              Explorez les différentes éditions des compétitions de lutte traditionnelle. 
              Suivez l'évolution, les participants, les résultats et bien plus.
            </Typography>
          </motion.div>

        </motion.div>
      </div>
    </section>
  )
}