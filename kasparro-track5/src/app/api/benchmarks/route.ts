import { NextResponse } from 'next/server'
import { BENCHMARK_SCENARIOS } from '@/lib/benchmarks/scenarios'

export async function GET() {
  return NextResponse.json({ scenarios: BENCHMARK_SCENARIOS })
}
