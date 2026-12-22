import Link from 'next/link'
import { Sprout } from 'lucide-react'

export function LogoMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <span className={`flex items-center justify-center rounded-lg bg-brand-600 text-white ${className}`}>
      <Sprout className="h-[60%] w-[60%]" aria-hidden />
    </span>
  )
}

export function Logo({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 font-semibold text-gray-900">
      <LogoMark />
      askbrief
    </Link>
  )
}
