"use client"

import { useEffect, useState } from "react"
import { common, useSiteLanguage } from "@/components/SiteLanguage"
import { SlideIn } from "@/components/use-in-view"
import { IconGitCommit, IconStar, IconLicense } from "@tabler/icons-react"

type RepoStats = {
  commitCount: number
  starsCount: number
  license: string
}

const defaultStats: RepoStats = { commitCount: 20, starsCount: 0, license: "GPL-3.0" }

export default function Stats() {
  const text = common[useSiteLanguage()]
  const [stats, setStats] = useState<RepoStats>(defaultStats)

  useEffect(() => {
    const fetchRepoInfo = async () => {
      try {
        const res = await fetch("/api/stats");
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch {
        setStats(defaultStats);
      }
    };

    fetchRepoInfo();
  }, [])

  const items = [
    { value: String(stats.commitCount), label: text.stats[0], icon: IconGitCommit },
    { value: String(stats.starsCount), label: text.stats[1], icon: IconStar },
    { value: stats.license, label: text.stats[2], icon: IconLicense },
  ]

  return (
    <section className="relative mx-auto max-w-4xl px-6 pb-24">
      
      <div className="relative grid grid-cols-3 gap-4">
        {items.map(({ value, label, icon: Icon }, i) => (
          <SlideIn key={label} direction="up" className="group rounded-2xl border border-border bg-card p-6 text-center transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_0_30px_var(--site-glow-primary)]" style={{ transitionDelay: `${i * 100}ms` }}>
            <div className="mb-3 flex justify-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary/70 transition-all group-hover:bg-primary/20 group-hover:text-primary">
                <Icon size={18} strokeWidth={1.5} />
              </div>
            </div>
            <div className="text-2xl font-bold sm:text-3xl">{value}</div>
            <div className="mt-1 text-xs text-muted-foreground">{label}</div>
          </SlideIn>
        ))}
      </div>
    </section>
  )
}
