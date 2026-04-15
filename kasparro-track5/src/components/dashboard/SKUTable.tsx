'use client'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

function ScoreCell({ value }: { value: number }) {
  const color =
    value < 40 ? 'text-red-400' : value < 65 ? 'text-amber-400' : 'text-green-400'
  return <span className={`font-mono text-sm ${color}`}>{value.toFixed(0)}</span>
}

export default function SKUTable({ rows }: { rows: any[] }) {
  if (!rows?.length) {
    return (
      <div className="text-center py-12 text-neutral-500 font-mono text-sm">
        No SKU visibility data available.
      </div>
    )
  }

  const sorted = [...rows].sort((a, b) => a.overallVisibility - b.overallVisibility)

  return (
    <div className="rounded-lg border border-neutral-800 overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="border-neutral-800 hover:bg-transparent">
            <TableHead className="text-neutral-500 font-mono text-xs">PRODUCT</TableHead>
            <TableHead className="text-neutral-500 font-mono text-xs">COMPARATIVE</TableHead>
            <TableHead className="text-neutral-500 font-mono text-xs">BEST-IN-CAT</TableHead>
            <TableHead className="text-neutral-500 font-mono text-xs">CONSTRAINT</TableHead>
            <TableHead className="text-neutral-500 font-mono text-xs">OVERALL</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((row: any, i: number) => (
            <TableRow key={i} className="border-neutral-800 hover:bg-neutral-900">
              <TableCell className="text-sm text-neutral-300 max-w-[200px] truncate">
                {row.productTitle}
              </TableCell>
              <TableCell>
                <ScoreCell value={row.comparativeScore} />
              </TableCell>
              <TableCell>
                <ScoreCell value={row.bestInCategoryScore} />
              </TableCell>
              <TableCell>
                <ScoreCell value={row.constraintScore} />
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <ScoreCell value={row.overallVisibility} />
                  <div className="w-12 h-1 bg-neutral-800 rounded-full">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${row.overallVisibility}%`,
                        backgroundColor:
                          row.overallVisibility < 40
                            ? '#ef4444'
                            : row.overallVisibility < 65
                            ? '#f59e0b'
                            : '#00ff87',
                      }}
                    />
                  </div>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
