"use client"

import React from 'react'
import { Card } from '@/components/ui/card'
import { ShieldCheck, Zap, Target, Activity } from 'lucide-react'

interface BriefingStatsProps {
  activeCount: number;
  criticalCount: number;
  resolutionRate: number;
}

export function BriefingStats({ activeCount, criticalCount, resolutionRate }: BriefingStatsProps) {
  const stats = [
    { label: 'Active Tasks', value: activeCount, icon: Target, color: 'text-primary' },
    { label: 'Critical Urgency', value: criticalCount, icon: Zap, color: 'text-amber-500' },
    { label: 'Resolution Rate', value: `${resolutionRate}%`, icon: ShieldCheck, color: 'text-emerald-500' },
    { label: 'System Health', value: 'Optimal', icon: Activity, color: 'text-accent' },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {stats.map((stat, i) => (
        <Card key={i} className="p-4 border-none shadow-sm flex flex-col items-center justify-center text-center space-y-1">
          <stat.icon className={`w-5 h-5 ${stat.color}`} />
          <p className="text-2xl font-headline tracking-tighter">{stat.value}</p>
          <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">{stat.label}</p>
        </Card>
      ))}
    </div>
  )
}
