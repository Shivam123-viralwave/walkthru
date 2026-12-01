import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { Header } from '@/components/site/Header'
import { Footer } from '@/components/site/Footer'
import { AppShell } from '@/components/app/AppShell'
import Home from '@/pages/Home'
const Pricing = lazy(() => import('@/pages/Pricing'))
const Demo = lazy(() => import('@/pages/Demo'))
const Audience = lazy(() => import('@/pages/Audience'))
const PhotoCredits = lazy(() => import('@/pages/PhotoCredits'))
const Auth = lazy(() => import('@/pages/Auth'))
const ShareView = lazy(() => import('@/pages/ShareView'))
const Dashboard = lazy(() => import('@/pages/app/Dashboard'))
const NewVideo = lazy(() => import('@/pages/app/NewVideo'))
const VideoPage = lazy(() => import('@/pages/app/VideoPage'))
const Brand = lazy(() => import('@/pages/app/Brand'))
const Credits = lazy(() => import('@/pages/app/Credits'))
const Settings = lazy(() => import('@/pages/app/Settings'))

function SiteShell() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) { requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView()); return }
    window.scrollTo(0, 0)
  }, [pathname, hash])
  return (
    <div className="min-h-screen bg-background">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-white">Skip to content</a>
      <Header />
      <main id="main"><Suspense fallback={<div className="min-h-[60vh]" />}><Outlet /></Suspense></main>
      <Footer />
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<SiteShell />}>
        <Route index element={<Home />} />
        <Route path="pricing" element={<Pricing />} />
        <Route path="demo" element={<Demo />} />
        <Route path="for/:who" element={<Audience />} />
        <Route path="credits-photos" element={<PhotoCredits />} />
      </Route>
      <Route path="login" element={<Suspense><Auth mode="login" /></Suspense>} />
      <Route path="register" element={<Suspense><Auth mode="register" /></Suspense>} />
      <Route path="v/:slug" element={<Suspense><ShareView /></Suspense>} />
      <Route path="app" element={<AppShell />}>
        <Route index element={<Dashboard />} />
        <Route path="new" element={<NewVideo />} />
        <Route path="videos/:id" element={<VideoPage />} />
        <Route path="brand" element={<Brand />} />
        <Route path="credits" element={<Credits />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
