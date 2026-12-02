const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })

// US-04: "+90.000 ₫" when others owe you, "−30.000 ₫" (U+2212 minus) when you owe, "0 ₫" when settled.
export function formatBalance(balance: number): string {
  if (balance === 0) return money.format(0)
  return (balance > 0 ? '+' : '−') + money.format(Math.abs(balance))
}
