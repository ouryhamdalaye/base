import Image from 'next/image'
import Link from 'next/link'

const LOGO_SRC = '/logos/logo.png'

export function AuthPageLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background flex min-h-screen flex-col items-center justify-center p-4">
      <div className="mb-6 flex justify-center">
        <Link href="/">
          <Image
            src={LOGO_SRC}
            alt="Logo"
            width={180}
            height={72}
            className="h-auto w-40 object-contain object-center"
            priority
          />
        </Link>
      </div>
      {children}
    </div>
  )
}
