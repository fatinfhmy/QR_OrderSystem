
import React, { useEffect, useMemo, useState } from 'react';
import {
  ShoppingBag, Plus, Minus, ChefHat, RefreshCw,
  ClipboardList, Utensils, CheckCircle2, Pencil,
  Trash2, X, Save, UtensilsCrossed
} from 'lucide-react';

import {
  getMenu, createOrder, getOrder,
  getAdminOrders, updateOrder,
  getAdminMenu, addMenu, editMenu, deleteMenu
} from './services/api';

const money = (n) => `RM ${Number(n || 0).toFixed(2)}`;
const statuses = ['Received', 'Preparing', 'Ready', 'Completed', 'Cancelled'];

const emptyMenuForm = {
  name: '',
  description: '',
  price: '',
  active: true
};

export default function App() {
  const params = new URLSearchParams(window.location.search);
  const table = params.get('table') || '1';
  const isAdmin = window.location.pathname.startsWith('/admin');

  const [menu, setMenu] = useState([]);
  const [cart, setCart] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [placing, setPlacing] = useState(false);
  const [order, setOrder] = useState(null);
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (isAdmin) return;

    getMenu()
      .then(d => setMenu(d.items || []))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [isAdmin]);

  const cartItems = useMemo(
    () => menu.filter(x => cart[x.id]).map(x => ({
      ...x,
      quantity: cart[x.id]
    })),
    [menu, cart]
  );

  const total = cartItems.reduce(
    (sum, x) => sum + Number(x.price) * x.quantity,
    0
  );

  const changeQty = (id, delta) => setCart(prev => {
    const next = {
      ...prev,
      [id]: Math.max(0, (prev[id] || 0) + delta)
    };

    if (!next[id]) delete next[id];
    return next;
  });

  async function submitOrder() {
    if (!cartItems.length) return;

    setPlacing(true);
    setError('');

    try {
      const result = await createOrder({
        tableNumber: table,
        customerName,
        notes,
        items: cartItems.map(x => ({
          menuItemId: x.id,
          name: x.name,
          price: Number(x.price),
          quantity: x.quantity
        }))
      });

      setOrder(result.order);
      setCart({});
    } catch (e) {
      setError(e.message);
    } finally {
      setPlacing(false);
    }
  }

  if (isAdmin) return <AdminPage />;

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon"><Utensils size={20} /></div>
          <div>
            <strong>TABLE ORDER</strong>
            <small>Fresh food, served simply</small>
          </div>
        </div>
        <span className="table-pill">TABLE {table}</span>
      </header>

      {order ? (
        <section className="success-panel">
          <CheckCircle2 size={48} />
          <h1>Order received!</h1>
          <p>Your order number is <strong>{order.id}</strong>.</p>

          <div className="status-card">
            <span>Current status</span>
            <strong>{order.status}</strong>
            <small>{money(order.total)}</small>
          </div>

          <button
            className="secondary full"
            onClick={async () => {
              try {
                const d = await getOrder(order.id);
                setOrder(d.order);
              } catch (e) {
                setError(e.message);
              }
            }}
          >
            <RefreshCw size={16} /> Refresh status
          </button>

          <button className="text-button" onClick={() => setOrder(null)}>
            Place another order
          </button>
        </section>
      ) : (
        <>
          <section className="hero">
            <span className="eyebrow">WELCOME TO OUR TABLE</span>
            <h1>What are you<br /><em>craving today?</em></h1>
            <p>Choose your favourites and we'll bring them to your table.</p>
          </section>

          {error && <div className="error">{error}</div>}

          {loading ? (
            <p className="muted">Loading menu…</p>
          ) : (
            <div className="menu-layout">
              <section className="menu-grid">
                {menu.filter(item => item.active).map(item => (
                  <article className="menu-card" key={item.id}>
                    <div className="food-placeholder">
                      <ChefHat size={28} />
                    </div>

                    <div className="food-info">
                      <div>
                        <h3>{item.name}</h3>
                        <p>{item.description || 'Freshly prepared for you.'}</p>
                      </div>
                      <strong>{money(item.price)}</strong>
                    </div>

                    <div className="card-actions">
                      {cart[item.id] ? (
                        <div className="qty">
                          <button onClick={() => changeQty(item.id, -1)}>
                            <Minus size={15} />
                          </button>
                          <b>{cart[item.id]}</b>
                          <button onClick={() => changeQty(item.id, 1)}>
                            <Plus size={15} />
                          </button>
                        </div>
                      ) : (
                        <button
                          className="add-button"
                          onClick={() => changeQty(item.id, 1)}
                        >
                          <Plus size={16} /> Add
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </section>

              <aside className="cart-panel">
                <div className="cart-title">
                  <h2><ShoppingBag size={19} /> Your order</h2>
                  <span>
                    {cartItems.reduce((n, x) => n + x.quantity, 0)} items
                  </span>
                </div>

                {cartItems.length === 0 ? (
                  <p className="muted empty">
                    Your cart is empty. Add something delicious!
                  </p>
                ) : (
                  <>
                    {cartItems.map(x => (
                      <div className="cart-row" key={x.id}>
                        <div>
                          <b>{x.name}</b>
                          <small>{x.quantity} × {money(x.price)}</small>
                        </div>
                        <strong>{money(x.price * x.quantity)}</strong>
                      </div>
                    ))}

                    <div className="total-row">
                      <span>Total</span>
                      <strong>{money(total)}</strong>
                    </div>

                    <input
                      value={customerName}
                      onChange={e => setCustomerName(e.target.value)}
                      placeholder="Name (optional)"
                    />

                    <textarea
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      placeholder="Special requests (optional)"
                      rows="2"
                    />

                    <button
                      className="primary full"
                      disabled={placing}
                      onClick={submitOrder}
                    >
                      {placing ? 'Sending order…' : `Place order · ${money(total)}`}
                    </button>
                  </>
                )}
              </aside>
            </div>
          )}
        </>
      )}

      <footer>
        Thank you for dining with us · <a href="/admin">Staff login</a>
      </footer>
    </main>
  );
}

function AdminPage() {
  const [pin, setPin] = useState('');
  const [orders, setOrders] = useState([]);
  const [menu, setMenu] = useState([]);
  const [logged, setLogged] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [savingMenu, setSavingMenu] = useState(false);

  const [activeTab, setActiveTab] = useState('orders');
  const [menuForm, setMenuForm] = useState(emptyMenuForm);
  const [editingId, setEditingId] = useState(null);

  async function loadOrders() {
    const d = await getAdminOrders(pin);
    setOrders(d.orders || []);
  }

  async function loadMenu() {
    const d = await getAdminMenu(pin);
    setMenu(d.items || []);
  }

  async function load() {
    setBusy(true);
    setError('');
    setSuccess('');

    try {
      await Promise.all([loadOrders(), loadMenu()]);
      setLogged(true);
    } catch (e) {
      setError(e.message);
      setLogged(false);
    } finally {
      setBusy(false);
    }
  }

  async function refreshAll() {
    setBusy(true);
    setError('');

    try {
      await Promise.all([loadOrders(), loadMenu()]);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function changeOrderStatus(id, status) {
    setError('');

    try {
      await updateOrder(pin, id, status);
      await loadOrders();
      setSuccess('Order status updated.');
    } catch (e) {
      setError(e.message);
    }
  }

  function updateForm(field, value) {
    setMenuForm(prev => ({ ...prev, [field]: value }));
  }

  function startEdit(item) {
    setEditingId(item.id);
    setMenuForm({
      name: item.name || '',
      description: item.description || '',
      price: String(item.price ?? ''),
      active: Boolean(item.active)
    });

    setActiveTab('menu');
    setError('');
    setSuccess('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetMenuForm() {
    setEditingId(null);
    setMenuForm(emptyMenuForm);
  }

  async function saveMenuItem(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const price = Number(menuForm.price);

    if (!menuForm.name.trim()) {
      setError('Please enter a menu item name.');
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      setError('Please enter a valid price.');
      return;
    }

    setSavingMenu(true);

    try {
      const item = {
        id: editingId || `M${Date.now()}`,
        name: menuForm.name.trim(),
        description: menuForm.description.trim(),
        price,
        active: Boolean(menuForm.active)
      };

      if (editingId) {
        await editMenu(pin, item);
        setSuccess('Menu item updated successfully.');
      } else {
        await addMenu(pin, item);
        setSuccess('New menu item added successfully.');
      }

      resetMenuForm();
      await loadMenu();
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingMenu(false);
    }
  }

  async function toggleMenuItem(item) {
    setError('');
    setSuccess('');

    try {
      await editMenu(pin, {
        ...item,
        active: !item.active
      });

      await loadMenu();
      setSuccess(
        item.active
          ? 'Menu item deactivated.'
          : 'Menu item activated.'
      );
    } catch (e) {
      setError(e.message);
    }
  }

  async function removeMenuItem(item) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${item.name}"?`
    );

    if (!confirmed) return;

    setError('');
    setSuccess('');

    try {
      await deleteMenu(pin, item.id);
      await loadMenu();
      setSuccess('Menu item deleted successfully.');

      if (editingId === item.id) resetMenuForm();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <main className="shell admin-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon"><ClipboardList /></div>
          <div>
            <strong>RESTAURANT ADMIN</strong>
            <small>Restaurant management dashboard</small>
          </div>
        </div>
        <a href="/">Customer menu</a>
      </header>

      <section className="hero compact">
        <span className="eyebrow">STAFF PORTAL</span>
        <h1>Admin <em>dashboard</em></h1>
        <p>Manage incoming orders and restaurant menu.</p>
      </section>

      {error && <div className="error">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      {!logged ? (
        <form
          className="login-card"
          onSubmit={e => {
            e.preventDefault();
            load();
          }}
        >
          <h2>Admin access</h2>
          <p className="muted">Enter your staff PIN to continue.</p>

          <input
            type="password"
            value={pin}
            onChange={e => setPin(e.target.value)}
            placeholder="Admin PIN"
          />

          <button className="primary full" disabled={!pin || busy}>
            {busy ? 'Checking…' : 'Sign in'}
          </button>
        </form>
      ) : (
        <>
          <section className="admin-overview" aria-label="Restaurant overview">
            <article className="overview-card">
              <span>Total orders</span>
              <strong>{orders.length}</strong>
            </article>
            <article className="overview-card">
              <span>Open orders</span>
              <strong>
                {orders.filter(o => !['Completed', 'Cancelled'].includes(o.status)).length}
              </strong>
            </article>
            <article className="overview-card">
              <span>Menu items</span>
              <strong>{menu.length}</strong>
            </article>
          </section>

          <div className="admin-tabs">
            <button
              className={activeTab === 'orders' ? 'tab active' : 'tab'}
              onClick={() => setActiveTab('orders')}
            >
              <ClipboardList size={17} /> Orders
            </button>

            <button
              className={activeTab === 'menu' ? 'tab active' : 'tab'}
              onClick={() => setActiveTab('menu')}
            >
              <UtensilsCrossed size={17} /> Menu management
            </button>

            <button
              className="secondary"
              onClick={refreshAll}
              disabled={busy}
            >
              <RefreshCw size={15} /> Refresh
            </button>
          </div>

          {activeTab === 'orders' && (
            <section className="orders-panel">
              <div className="panel-heading">
                <h2>Recent orders</h2>
                <span>{orders.length} orders</span>
              </div>

              {!orders.length ? (
                <p className="muted">No orders yet.</p>
              ) : (
                orders.map(o => (
                  <article className="order-card" key={o.id}>
                    <div className="order-head">
                      <div>
                        <b>#{o.id}</b>
                        <span>
                          Table {o.tableNumber} ·{' '}
                          {new Date(o.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <strong>{money(o.total)}</strong>
                    </div>

                    <p>
                      {(o.items || []).map(i =>
                        `${i.quantity}× ${i.name}`
                      ).join(', ')}
                    </p>

                    {o.customerName && (
                      <small>Customer: {o.customerName}</small>
                    )}

                    {o.notes && <small>Note: {o.notes}</small>}

                    <div className="status-control">
                      <label>Status</label>
                      <select
                        value={o.status}
                        onChange={e =>
                          changeOrderStatus(o.id, e.target.value)
                        }
                      >
                        {statuses.map(s => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </article>
                ))
              )}
            </section>
          )}

          {activeTab === 'menu' && (
            <section className="menu-admin">
              <div className="panel-heading">
                <div>
                  <h2>Menu management</h2>
                  <p className="muted">
                    Add, edit or manage your restaurant menu items.
                  </p>
                </div>
                <span>{menu.length} items</span>
              </div>

              <form className="menu-form" onSubmit={saveMenuItem}>
                <div className="panel-heading">
                  <h3>{editingId ? 'Edit menu item' : 'Add new menu item'}</h3>

                  {editingId && (
                    <button
                      type="button"
                      className="text-button"
                      onClick={resetMenuForm}
                    >
                      <X size={15} /> Cancel edit
                    </button>
                  )}
                </div>

                <label>Item name</label>
                <input
                  value={menuForm.name}
                  onChange={e => updateForm('name', e.target.value)}
                  placeholder="e.g. Nasi Goreng"
                  required
                />

                <label>Description</label>
                <textarea
                  value={menuForm.description}
                  onChange={e => updateForm('description', e.target.value)}
                  placeholder="Describe this menu item"
                  rows="3"
                />

                <label>Price (RM)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={menuForm.price}
                  onChange={e => updateForm('price', e.target.value)}
                  placeholder="e.g. 12.50"
                  required
                />

                <label className="menu-active-option">
                  <input
                    type="checkbox"
                    checked={menuForm.active}
                    onChange={e => updateForm('active', e.target.checked)}
                  />
                  Available to customers
                </label>

                <button
                  className="primary full"
                  type="submit"
                  disabled={savingMenu}
                >
                  <Save size={16} />
                  {savingMenu
                    ? 'Saving…'
                    : editingId
                      ? 'Save changes'
                      : 'Add menu item'}
                </button>
              </form>

              <div className="menu-admin-list">
                <h3>Existing menu items</h3>

                {!menu.length ? (
                  <p className="muted">No menu items found.</p>
                ) : (
                  menu.map(item => (
                    <article className="menu-admin-card" key={item.id}>
                      <div className="menu-admin-info">
                        <div>
                          <h3>{item.name}</h3>
                          <p>{item.description || 'No description'}</p>
                          <strong>{money(item.price)}</strong>
                          <small>Menu ID: {item.id}</small>
                        </div>

                        <span className={item.active ? 'menu-status available' : 'menu-status unavailable'}>
                          {item.active ? 'Active' : 'Inactive'}
                        </span>
                      </div>

                      <div className="menu-admin-actions">
                        <button
                          className="secondary"
                          onClick={() => startEdit(item)}
                        >
                          <Pencil size={15} /> Edit
                        </button>

                        <button
                          className="secondary"
                          onClick={() => toggleMenuItem(item)}
                        >
                          {item.active ? 'Deactivate' : 'Activate'}
                        </button>

                        <button
                          className="secondary danger-button"
                          onClick={() => removeMenuItem(item)}
                        >
                          <Trash2 size={15} /> Delete
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
}
