import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Hero3DMarketStage } from '../Hero3DMarketStage'
import { IndexCard } from '../IndexCard'
import { MoversTable } from '../MoversTable'
import type { IndexQuote, StockMover } from '../../types/market'

const SAMPLE_INDEX: IndexQuote = {
  symbol: '^NSEI',
  name: 'NIFTY 50',
  exchange: 'NSE',
  price: 24180.5,
  change: 195.25,
  change_percent: 0.81,
  previous_close: 23985.25,
  day_high: 24250.0,
  day_low: 24010.0,
  volume: 185000000,
  sparkline: [23950, 24010, 24100, 24180.5],
  is_demo_data: true,
}

const SAMPLE_STOCKS: StockMover[] = [
  {
    symbol: 'RELIANCE.NS',
    name: 'Reliance Industries Ltd',
    sector: 'Energy',
    exchange: 'NSE',
    price: 1295.4,
    change: 31.0,
    change_percent: 2.45,
    volume: 1500000,
    day_high: 1310.0,
    day_low: 1270.0,
    sparkline: [1265, 1280, 1295.4],
    is_demo_data: true,
  },
  {
    symbol: 'INFY.NS',
    name: 'Infosys Ltd',
    sector: 'IT',
    exchange: 'NSE',
    price: 1865.2,
    change: -31.2,
    change_percent: -1.65,
    volume: 1200000,
    day_high: 1895.0,
    day_low: 1850.0,
    sparkline: [1896, 1880, 1865.2],
    is_demo_data: true,
  },
]

describe('Dashboard core components', () => {
  it('renders IndexCard with benchmark name, change %, and click handler', () => {
    const onSelect = vi.fn()
    render(<IndexCard index={SAMPLE_INDEX} selected={true} onSelect={onSelect} />)

    expect(screen.getByText('NIFTY 50')).toBeInTheDocument()
    expect(screen.getByText('+0.81%')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button'))
    expect(onSelect).toHaveBeenCalledWith('^NSEI')
  })

  it('renders MoversTable stocks and empty state', () => {
    const onSelect = vi.fn()
    const { rerender } = render(
      <MoversTable
        title="Top Gainers"
        stocks={SAMPLE_STOCKS}
        selectedSymbol="RELIANCE.NS"
        onSelectSymbol={onSelect}
        variant="gainers"
      />,
    )

    expect(screen.getByText('Top Gainers')).toBeInTheDocument()
    expect(screen.getByText('RELIANCE')).toBeInTheDocument()
    fireEvent.click(screen.getByText('INFY'))
    expect(onSelect).toHaveBeenCalledWith('INFY.NS')

    rerender(
      <MoversTable
        title="Top Losers"
        stocks={[]}
        selectedSymbol=""
        onSelectSymbol={onSelect}
        variant="losers"
      />,
    )
    expect(screen.getByText('No stocks in this category.')).toBeInTheDocument()
  })

  it('renders Hero3DMarketStage 3D Market Globe and toggles auto-spin', () => {
    const onSelect = vi.fn()
    render(
      <Hero3DMarketStage
        stocks={SAMPLE_STOCKS}
        selectedSymbol="RELIANCE.NS"
        onSelectSymbol={onSelect}
      />,
    )

    expect(screen.getByText('3D Market Globe')).toBeInTheDocument()
    expect(screen.getByText(/2 Orbiting Nodes/i)).toBeInTheDocument()
    expect(screen.getByText('RELIANCE')).toBeInTheDocument()

    const autoBtn = screen.getByTitle('Pause globe rotation')
    fireEvent.click(autoBtn)
    expect(screen.getByTitle('Resume globe rotation')).toBeInTheDocument()
    expect(screen.getByLabelText('Reset globe orientation')).toBeInTheDocument()
  })
})
