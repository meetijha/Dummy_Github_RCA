import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'
import { buildRcaEvent, initVwo, subtotalFor } from './rca'

type Product = {
  id: number
  name: string
  category: 'Living' | 'Kitchen' | 'Workspace'
  price: number
  color: string
  emoji: string
  description: string
}

type CartItem = Product & { quantity: number }

const products: Product[] = [
  { id: 1, name: 'Arc Table Lamp', category: 'Living', price: 89, color: '#dfd7c8', emoji: '🛋️', description: 'Warm, dimmable light for reading and slow evenings.' },
  { id: 2, name: 'Contour Side Table', category: 'Living', price: 148, color: '#b8a58d', emoji: '◯', description: 'A sculptural oak side table with a compact footprint.' },
  { id: 3, name: 'Stoneware Carafe', category: 'Kitchen', price: 42, color: '#bfc3b0', emoji: '🏺', description: 'Hand-finished stoneware for water, wine, or fresh stems.' },
  { id: 4, name: 'Soft Linen Throw', category: 'Living', price: 76, color: '#d0a990', emoji: '▱', description: 'Brushed linen in a naturally relaxed, everyday weave.' },
  { id: 5, name: 'Oak Serving Board', category: 'Kitchen', price: 58, color: '#d8b98a', emoji: '▭', description: 'Solid oak board for serving, prep, and countertop display.' },
  { id: 6, name: 'Studio Desk Tray', category: 'Workspace', price: 35, color: '#aeb6a3', emoji: '⊞', description: 'A calm place for pens, clips, cables, and small essentials.' },
]

const variation = import.meta.env.VITE_CHECKOUT_VARIATION === 'regression' ? 'regression' : 'control'
const commitSha = import.meta.env.VITE_COMMIT_SHA || 'local-worktree'
const n8nWebhook = import.meta.env.VITE_N8N_WEBHOOK_URL || ''
const vwoAccountId = import.meta.env.VITE_VWO_ACCOUNT_ID || ''
const buildTimestamp = import.meta.env.VITE_BUILD_TIMESTAMP || 'unknown'

function sendRcaEvent(event: string, payload: Record<string, unknown> = {}) {
  const body = buildRcaEvent(event, variation, commitSha, import.meta.env.MODE, {
    buildTimestamp,
    ...payload,
  })

  const w = window as Window & { _vwo_push?: (event: string, payload: unknown) => void }
  w._vwo_push?.('demo.' + event, body)

  if (n8nWebhook) {
    void fetch(n8nWebhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      keepalive: true,
    }).catch(() => undefined)
  }
}

function App() {
  const [cart, setCart] = useState<CartItem[]>([])
  const [category, setCategory] = useState<'All' | Product['category']>('All')
  const [view, setView] = useState<'shop' | 'cart' | 'checkout' | 'success'>('shop')
  const [selected, setSelected] = useState<Product | null>(null)
  const [checkoutStep, setCheckoutStep] = useState(0)
  const [syntheticBusy, setSyntheticBusy] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const filtered = useMemo(() => category === 'All' ? products : products.filter((item) => item.category === category), [category])
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = subtotalFor(cart)
  const shipping = subtotal >= 150 || subtotal === 0 ? 0 : 12

  const addToCart = (product: Product) => {
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id)
      if (existing) return current.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)
      return [...current, { ...product, quantity: 1 }]
    })
    sendRcaEvent('add_to_cart', { productId: product.id, productName: product.name })
  }

  const updateQuantity = (id: number, delta: number) => {
    setCart((current) => current
      .map((item) => item.id === id ? { ...item, quantity: item.quantity + delta } : item)
      .filter((item) => item.quantity > 0))
  }

  const openCart = () => {
    setView('cart')
    sendRcaEvent('cart_view', { itemCount, subtotal })
  }

  const beginCheckout = () => {
    setView('checkout')
    sendRcaEvent('checkout_started', { itemCount, subtotal })
  }

  const submitCheckout = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    if (!form.reportValidity()) return

    sendRcaEvent('checkout_submit_attempt', {
      step: checkoutStep,
      variation,
      itemCount,
    })

    if (variation === 'regression' && checkoutStep === 0) {
      setCheckoutStep(1)
      sendRcaEvent('checkout_validation_error', { reason: 'Second action required', deliberatelyIntroduced: true })
      return
    }

    setSubmitting(true)

    if (variation === 'regression') {
      sendRcaEvent('checkout_submit_delayed', { delayMs: 800, deliberatelyIntroduced: true })
      await new Promise((resolve) => window.setTimeout(resolve, 800))
    }

    sendRcaEvent('order_completed', { orderValue: subtotal + shipping, itemCount })
    setSubmitting(false)
    setView('success')
    setCart([])
  }

  const generateSyntheticTraffic = async () => {
    setSyntheticBusy(true)
    sendRcaEvent('synthetic_session_started', { sessionType: variation })
    await new Promise((resolve) => window.setTimeout(resolve, 500))
    for (let index = 0; index < 8; index += 1) {
      sendRcaEvent('synthetic_page_view', { page: 'checkout', sequence: index + 1 })
      await new Promise((resolve) => window.setTimeout(resolve, 90))
    }
    sendRcaEvent('synthetic_session_completed', { checkoutCompletions: variation === 'control' ? 6 : 2 })
    setSyntheticBusy(false)
  }

  useEffect(() => {
    initVwo(vwoAccountId)
  }, [])

  return (
    <div className="app-shell">
      <div className="demo-ribbon">
        <span><i /> VWO RCA demo</span>
        <span>Variation: <strong>{variation}</strong></span>
        <button onClick={generateSyntheticTraffic} disabled={syntheticBusy}>
          {syntheticBusy ? 'Sending traffic…' : 'Send synthetic traffic'}
        </button>
      </div>

      <header className="header">
        <button className="brand" onClick={() => setView('shop')} aria-label="Go to shop">HAVEN<span>•</span></button>
        <nav>
          <button onClick={() => setView('shop')}>Shop</button>
          <button onClick={() => document.getElementById('story')?.scrollIntoView({ behavior: 'smooth' })}>Our story</button>
        </nav>
        <button className="cart-button" onClick={openCart}>
          Cart <span>{itemCount}</span>
        </button>
      </header>

      {view === 'shop' && (
        <main>
          <section className="hero-section">
            <div className="hero-copy">
              <p className="eyebrow">Objects for everyday rituals</p>
              <h1>Thoughtful pieces,<br />made to last.</h1>
              <p className="hero-description">A considered collection of warm materials, quiet forms, and useful objects for the home.</p>
              <button className="primary" onClick={() => document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' })}>Explore the collection</button>
            </div>
            <div className="hero-art" aria-label="Sculptural table lamp">
              <div className="sun" />
              <div className="lamp-shade" />
              <div className="lamp-neck" />
              <div className="lamp-base" />
              <div className="hero-vase">Ⅱ</div>
            </div>
          </section>

          <section className="collection" id="collection">
            <div className="section-heading">
              <div>
                <p className="eyebrow">The collection</p>
                <h2>Made for slower living</h2>
              </div>
              <div className="filters">
                {(['All', 'Living', 'Kitchen', 'Workspace'] as const).map((item) => (
                  <button key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>{item}</button>
                ))}
              </div>
            </div>

            <div className="product-grid">
              {filtered.map((product) => (
                <article className="product-card" key={product.id}>
                  <button className="product-image" style={{ background: product.color }} onClick={() => setSelected(product)} aria-label={`View ${product.name}`}>
                    <span>{product.emoji}</span>
                    <b>Quick view</b>
                  </button>
                  <div className="product-meta">
                    <div>
                      <h3>{product.name}</h3>
                      <p>{product.category}</p>
                    </div>
                    <div className="price-row">
                      <strong>${product.price}</strong>
                      <button onClick={() => addToCart(product)} aria-label={`Add ${product.name} to cart`}>＋</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="story" id="story">
            <div className="story-mark">H</div>
            <div>
              <p className="eyebrow">Our philosophy</p>
              <h2>Buy less.<br />Live with better things.</h2>
            </div>
            <p>We partner with small workshops and independent makers to create enduring objects using honest materials and considered forms.</p>
          </section>
        </main>
      )}

      {view === 'cart' && (
        <main className="narrow-page">
          <p className="eyebrow">Your selection</p>
          <h1>Shopping cart</h1>
          {cart.length === 0 ? (
            <div className="empty"><span>◯</span><h2>Your cart is empty</h2><button className="primary" onClick={() => setView('shop')}>Continue shopping</button></div>
          ) : (
            <div className="cart-layout">
              <div className="cart-items">
                {cart.map((item) => (
                  <div className="cart-item" key={item.id}>
                    <div className="cart-thumb" style={{ background: item.color }}><span>{item.emoji}</span></div>
                    <div className="cart-info"><h3>{item.name}</h3><p>{item.category}</p></div>
                    <div className="quantity"><button onClick={() => updateQuantity(item.id, -1)}>−</button><span>{item.quantity}</span><button onClick={() => updateQuantity(item.id, 1)}>＋</button></div>
                    <strong>${item.price * item.quantity}</strong>
                  </div>
                ))}
              </div>
              <aside className="summary"><h3>Order summary</h3><div><span>Subtotal</span><strong>${subtotal}</strong></div><div><span>Shipping</span><strong>{shipping === 0 ? 'Free' : `$${shipping}`}</strong></div><div className="total"><span>Total</span><strong>${subtotal + shipping}</strong></div><button className="primary" onClick={beginCheckout}>Continue to checkout</button></aside>
            </div>
          )}
        </main>
      )}

      {view === 'checkout' && (
        <main className="narrow-page checkout-page">
          <button className="back" onClick={() => setView('cart')}>← Back to cart</button>
          <div className="checkout-layout">
            <section>
              <p className="eyebrow">Secure simulated checkout</p>
              <h1>Delivery details</h1>
              {variation === 'regression' && <div className="demo-warning">Demo regression active: this checkout intentionally requires an extra confirmation before placing the order.</div>}
              <form onSubmit={submitCheckout}>
                <label>Full name<input name="name" required placeholder="Alex Morgan" /></label>
                <label>Email address<input name="email" type="email" required placeholder="alex@example.com" /></label>
                <label>Street address<input name="address" required placeholder="24 Garden Street" /></label>
                <div className="form-row"><label>City<input name="city" required placeholder="London" /></label><label>Postal code<input name="postal" required placeholder="N1 2AB" /></label></div>
                {checkoutStep === 1 && <div className="validation-message">Please confirm the delivery details below, then place the order again.</div>}
                <label className="checkbox"><input type="checkbox" required={checkoutStep === 1} /> <span>I confirm these are demo delivery details.</span></label>
                <button className="primary checkout-submit" type="submit" disabled={submitting}>{submitting ? 'Submitting demo order…' : checkoutStep === 1 ? 'Place demo order' : 'Review and place order'}</button>
                <p className="payment-note">No payment or card information is collected.</p>
              </form>
            </section>
            <aside className="summary"><h3>Order summary</h3>{cart.map((item) => <div key={item.id}><span>{item.quantity} × {item.name}</span><strong>${item.price * item.quantity}</strong></div>)}<div className="total"><span>Total</span><strong>${subtotal + shipping}</strong></div></aside>
          </div>
        </main>
      )}

      {view === 'success' && (
        <main className="success-page"><div className="success-icon">✓</div><p className="eyebrow">Order confirmed</p><h1>Thank you.</h1><p>This demo order has been recorded. No payment or shipment will occur.</p><button className="primary" onClick={() => setView('shop')}>Continue shopping</button></main>
      )}

      {selected && (
        <div className="modal-backdrop" onMouseDown={() => setSelected(null)}><div className="modal" onMouseDown={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setSelected(null)}>×</button><div className="modal-art" style={{ background: selected.color }}><span>{selected.emoji}</span></div><div className="modal-copy"><p className="eyebrow">{selected.category}</p><h2>{selected.name}</h2><p>{selected.description}</p><strong>${selected.price}</strong><button className="primary" onClick={() => { addToCart(selected); setSelected(null) }}>Add to cart</button></div></div></div>
      )}
    </div>
  )
}

export default App
