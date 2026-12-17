import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { App } from './App'

describe('首頁', () => {
  it('顯示繁體中文的 JobMap 標題', () => {
    render(<App />)

    expect(screen.getByRole('heading', { level: 1, name: 'JobMap 地圖找工作' })).toBeInTheDocument()
  })
})
