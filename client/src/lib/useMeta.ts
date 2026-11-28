import { useEffect, useState } from 'react'
import { api, type Meta } from './api'
let cache: Meta | null = null
export function useMeta() {
  const [m, setM] = useState<Meta | null>(cache)
  useEffect(() => { if (!cache) api<Meta>('/meta').then((d) => { cache = d; setM(d) }).catch(() => {}) }, [])
  return m
}
