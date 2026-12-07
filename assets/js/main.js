(() => {
  // Número de WhatsApp Business: código de país + número, sin +, espacios ni guiones.
  // México: 52 + 1 + 10 dígitos. Ejemplo: 5215512345678
  const WHATSAPP_NUMBER = '5215562199187';
  const PLACEHOLDER_NUMBER = '521XXXXXXXXXX';
  // Pega aquí el enlace de tu tienda DiDi Tu Negocio (ej. https://...). Si está vacío, A domicilio usa WhatsApp.
  const DIDI_STORE_URL = '';
  const FULFILLMENT_KEY = 'galancito-fulfillment';

  const burger = document.querySelector('.burger');
  const drawer = document.getElementById('drawer');
  const close = drawer.querySelector('.drawer__close');
  const open = (v) => {
    drawer.hidden = !v;
    burger.setAttribute('aria-expanded', String(v));
    document.body.style.overflow = v ? 'hidden' : '';
    if (v) close.focus();
  };
  burger.addEventListener('click', () => open(true));
  close.addEventListener('click', () => open(false));
  drawer.addEventListener('click', (e) => { if (e.target === drawer || e.target.tagName === 'A') open(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !drawer.hidden) open(false); });

  const cart = new Map();
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const money = (n) => '$' + Number(n).toLocaleString('es-MX');
  const isPlaceholder = () =>
    !WHATSAPP_NUMBER ||
    WHATSAPP_NUMBER === PLACEHOLDER_NUMBER ||
    /x/i.test(WHATSAPP_NUMBER);

  const hasDidiStore = () => !!(DIDI_STORE_URL && String(DIDI_STORE_URL).trim());

  const getChoice = () => {
    try { return sessionStorage.getItem(FULFILLMENT_KEY) || ''; }
    catch (_) { return ''; }
  };

  const persistChoice = (val) => {
    try { sessionStorage.setItem(FULFILLMENT_KEY, val); }
    catch (_) { /* file:// o modo privado */ }
  };

  const getNotes = () => ({
    name: ($('#pedido-nombre')?.value || '').trim(),
    phone: ($('#pedido-telefono')?.value || '').trim(),
    fulfillment: getChoice() || ($('input[name="pedido-tipo"]:checked')?.value || 'pickup'),
    address: ($('#pedido-direccion')?.value || '').trim(),
    references: ($('#pedido-referencias')?.value || '').trim(),
    payment: ($('input[name="pedido-pago"]:checked')?.value || '').trim(),
    notes: ($('#pedido-notas')?.value || '').trim(),
  });

  const isDelivery = () => getChoice() === 'entrega';

  const subtotal = () => {
    let t = 0;
    cart.forEach((item) => { t += item.price * item.qty; });
    return t;
  };

  const buildMessage = () => {
    if (cart.size === 0) return 'Hola, quiero pedir:';
    const { name, phone, fulfillment, address, references, payment, notes } = getNotes();

    if (fulfillment === 'entrega') {
      const lines = ['Hola El Galáncito, quiero pedir a domicilio:'];
      cart.forEach((item) => {
        lines.push(`- ${item.qty}x ${item.name} (${money(item.price * item.qty)})`);
      });
      lines.push(`Total: ${money(subtotal())} (sin envío)`);
      if (address) lines.push(`Dirección: ${address}`);
      if (references) lines.push(`Referencias: ${references}`);
      if (name) lines.push(`Nombre: ${name}`);
      if (phone) lines.push(`Teléfono: ${phone}`);
      if (payment) lines.push(`Pago: ${payment}`);
      if (notes) lines.push(`Notas: ${notes}`);
      lines.push('Entrega: DiDi (confirmar costo de envío)');
      return lines.join('\n');
    }

    const lines = ['Hola El Galáncito, quiero pedir:', ''];
    cart.forEach((item) => {
      lines.push(`• ${item.qty}× ${item.name} — ${money(item.price * item.qty)}`);
    });
    lines.push('', `Total: ${money(subtotal())}`);
    if (name) lines.push(`Nombre: ${name}`);
    lines.push('Tipo: Recoger en el local');
    if (notes) lines.push(`Notas: ${notes}`);
    return lines.join('\n');
  };

  const waUrl = () =>
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildMessage())}`;

  const productFromButton = (btn) => ({
    id: btn.getAttribute('data-product'),
    name: btn.getAttribute('data-name'),
    price: Number(btn.getAttribute('data-price')),
    cat: btn.getAttribute('data-cat') || 'Menú',
  });

  const addProduct = (p, n = 1) => {
    if (!p.id || !Number.isFinite(p.price)) return;
    const cur = cart.get(p.id);
    const qty = (cur ? cur.qty : 0) + n;
    if (qty <= 0) cart.delete(p.id);
    else cart.set(p.id, { ...p, qty });
    render();
  };

  const setQty = (id, qty) => {
    const item = cart.get(id);
    if (!item) return;
    if (qty <= 0) cart.delete(id);
    else cart.set(id, { ...item, qty });
    render();
  };

  const renderCatalog = () => {
    const host = $('#pedir-catalogo');
    if (!host || host.dataset.ready) return;
    const groups = new Map();
    $$('.menu [data-product], .combos [data-product], .sides [data-product]').forEach((btn) => {
      const p = productFromButton(btn);
      if (!p.id) return;
      if (!groups.has(p.cat)) groups.set(p.cat, []);
      if (groups.get(p.cat).some((x) => x.id === p.id)) return;
      groups.get(p.cat).push(p);
    });
    host.innerHTML = '';
    groups.forEach((items, cat) => {
      const det = document.createElement('details');
      det.open = cat === 'Hamburguesas' || cat === 'Hot Dogs';
      const summary = document.createElement('summary');
      summary.textContent = cat;
      const ul = document.createElement('ul');
      items.forEach((p) => {
        const li = document.createElement('li');
        const name = document.createElement('span');
        name.textContent = p.name;
        const price = document.createElement('span');
        price.className = 'price';
        price.textContent = money(p.price);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn-add';
        b.textContent = 'Agregar';
        b.setAttribute('data-product', p.id);
        b.setAttribute('data-name', p.name);
        b.setAttribute('data-price', String(p.price));
        b.setAttribute('data-cat', p.cat);
        li.append(name, price, b);
        ul.appendChild(li);
      });
      det.append(summary, ul);
      host.appendChild(det);
    });
    host.dataset.ready = '1';
  };

  const render = () => {
    renderCatalog();
    const list = $('#pedir-carrito');
    const empty = $('#pedir-vacio');
    const totalEl = $('#pedir-total');
    const link = $('#pedir-whatsapp');
    const count = [...cart.values()].reduce((a, i) => a + i.qty, 0);

    $$('.cart-count').forEach((el) => {
      el.textContent = String(count);
      el.hidden = count === 0;
    });

    if (list) {
      list.innerHTML = '';
      if (empty) empty.hidden = cart.size !== 0;
      cart.forEach((item) => {
        const li = document.createElement('li');
        li.className = 'pedir-line';
        li.innerHTML =
          `<div class="pedir-line__info"><strong></strong><span></span></div>` +
          `<div class="pedir-line__qty">` +
          `<button type="button" class="qty" data-qty="-1" aria-label="Quitar uno">−</button>` +
          `<span></span>` +
          `<button type="button" class="qty" data-qty="1" aria-label="Agregar uno">+</button>` +
          `</div>` +
          `<span class="price"></span>` +
          `<button type="button" class="pedir-del" aria-label=""></button>`;
        li.querySelector('strong').textContent = item.name;
        li.querySelector('.pedir-line__info span').textContent = money(item.price) + ' c/u';
        li.querySelector('.pedir-line__qty span').textContent = String(item.qty);
        li.querySelectorAll('.qty').forEach((btn) => { btn.dataset.id = item.id; });
        li.querySelector('.price').textContent = money(item.price * item.qty);
        const del = li.querySelector('.pedir-del');
        del.dataset.del = item.id;
        del.setAttribute('aria-label', 'Quitar ' + item.name);
        del.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>';
        list.appendChild(li);
      });
    }
    if (totalEl) totalEl.textContent = money(subtotal());
    if (link) {
      link.setAttribute('href', waUrl());
      link.classList.toggle('is-empty', cart.size === 0);
    }
    const note = $('#wa-placeholder-note');
    if (note) note.hidden = !isPlaceholder();
  };

  document.addEventListener('click', (e) => {
    const add = e.target.closest('.btn-add[data-product]');
    if (add) {
      addProduct(productFromButton(add), 1);
      const original = 'Agregar';
      add.classList.add('is-added');
      add.textContent = 'Agregado';
      setTimeout(() => {
        add.classList.remove('is-added');
        add.textContent = original;
      }, 900);
      return;
    }
    const qty = e.target.closest('[data-qty]');
    if (qty) {
      const item = cart.get(qty.dataset.id);
      if (item) setQty(item.id, item.qty + Number(qty.dataset.qty));
      return;
    }
    const del = e.target.closest('[data-del]');
    if (del) {
      cart.delete(del.dataset.del);
      render();
    }
  });

  const clearError = () => {
    const err = $('#pedido-error');
    if (err) {
      err.textContent = '';
      err.hidden = true;
    }
    $('#pedido-direccion')?.classList.remove('is-invalid');
  };

  const showError = (msg, field) => {
    const err = $('#pedido-error');
    if (err) {
      err.textContent = msg;
      err.hidden = false;
    }
    if (field) {
      field.classList.add('is-invalid');
      field.focus();
    }
  };

  const syncFulfillmentUI = () => {
    const choice = getChoice();
    const delivery = choice === 'entrega';
    const picked = choice === 'pickup' || choice === 'entrega';
    const useDidi = delivery && hasDidiStore();

    $$('.choose-btn[data-fulfillment]').forEach((btn) => {
      const on = btn.getAttribute('data-fulfillment') === choice;
      btn.classList.toggle('is-selected', on);
      btn.setAttribute('aria-pressed', String(on));
    });

    const entregaBtn = $('#elige-entrega');
    if (entregaBtn) {
      const title = entregaBtn.querySelector('.choose-btn__title');
      const sub = entregaBtn.querySelector('.choose-btn__sub');
      if (title) title.textContent = 'A domicilio';
      if (sub) sub.textContent = 'Pide por WhatsApp';
    }

    const intro = $('#pedir-intro');
    if (intro) {
      intro.textContent = !picked
        ? 'Primero elige cómo lo quieres: recoger en el local o a domicilio.'
        : useDidi
          ? 'Tu pedido a domicilio se arma en DiDi Tu Negocio.'
          : delivery
            ? 'Arma tu pedido, llena tu dirección y mándalo por WhatsApp. Te confirmamos el envío.'
            : 'Arma tu pedido, revísalo y mándalo por WhatsApp. Te confirmamos al momento.';
    }

    const body = $('#pedido-cuerpo');
    if (body) body.hidden = !picked || useDidi;

    const didiDirect = $('#pedido-didi-direct');
    if (didiDirect) {
      didiDirect.hidden = !useDidi;
      const a = $('#pedir-didi');
      if (a && useDidi) a.setAttribute('href', DIDI_STORE_URL.trim());
    }

    const box = $('#pedido-entrega');
    if (box) box.hidden = !delivery || useDidi;
    const label = $('#pedir-total-label');
    if (label) label.textContent = (delivery && !useDidi) ? 'Total (sin envío)' : 'Total';
    if (!delivery) $('#pedido-direccion')?.classList.remove('is-invalid');
  };

  const setChoice = (val, { openDidi = true } = {}) => {
    // A domicilio abre WhatsApp Business (5215562199187); no usar el formulario ni DiDi.
    if (val === 'entrega') return;
    if (val !== 'pickup') return;
    persistChoice(val);
    const radio = document.querySelector(`input[name="pedido-tipo"][value="${val}"]`);
    if (radio) radio.checked = true;
    clearError();
    syncFulfillmentUI();
    refreshWhatsAppLink();
    if (openDidi && val === 'entrega' && hasDidiStore()) {
      window.open(DIDI_STORE_URL.trim(), '_blank', 'noopener');
    }
  };

  const focusChooser = () => {
    const el = $('#pedido-elige');
    if (!el) return;
    try { el.focus({ preventScroll: true }); }
    catch (_) { el.focus(); }
  };

  const validateOrder = () => {
    clearError();
    if (cart.size === 0) {
      showError('Agrega al menos un producto a tu pedido.');
      return false;
    }
    if (isDelivery()) {
      const address = $('#pedido-direccion');
      if (!(address?.value || '').trim()) {
        showError('Escribe tu dirección completa (calle, número y colonia).', address);
        return false;
      }
    }
    return true;
  };

  const refreshWhatsAppLink = () => {
    const link = $('#pedir-whatsapp');
    if (link) link.setAttribute('href', waUrl());
  };

  const updateLink = (e) => {
    if (e.target.closest('#pedir')) {
      if (e.target.id === 'pedido-direccion' || e.target.name === 'pedido-tipo') clearError();
      syncFulfillmentUI();
      refreshWhatsAppLink();
    }
  };
  document.addEventListener('input', updateLink);
  document.addEventListener('change', updateLink);

  $('#pedir-whatsapp')?.addEventListener('click', (e) => {
    if (!validateOrder()) {
      e.preventDefault();
    } else {
      refreshWhatsAppLink();
    }
  });

  $$('#pedido-elige .choose-btn[data-fulfillment]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setChoice(btn.getAttribute('data-fulfillment'));
    });
  });

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href="#pedir"]');
    if (!a || a.closest('#pedir')) return;
    const val = a.getAttribute('data-fulfillment');
    if (val) setChoice(val);
    setTimeout(focusChooser, 0);
  });

  render();
  const saved = getChoice();
  if (saved === 'entrega') {
    try { sessionStorage.removeItem(FULFILLMENT_KEY); } catch (_) { /* ignore */ }
    syncFulfillmentUI();
  } else if (saved === 'pickup') {
    setChoice(saved, { openDidi: false });
  } else {
    syncFulfillmentUI();
  }
})();

// ===== Collapsible bubbles (menu categories + complementos/bebidas/extras) =====
(() => {
  const folds = [...document.querySelectorAll('.fold')];
  if (!folds.length) return;
  const mobile = window.matchMedia('(max-width: 640px)').matches;

  const setFold = (fold, open) => {
    const btn = fold.querySelector('.fold__btn');
    if (!btn) return;
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    btn.setAttribute('aria-expanded', String(open));
    fold.classList.toggle('is-closed', !open);
    if (panel) {
      if (open) panel.removeAttribute('inert');
      else panel.setAttribute('inert', '');
    }
  };
  const toggle = (fold) => setFold(fold, fold.classList.contains('is-closed'));

  folds.forEach((fold) => {
    const startOpen = mobile ? fold.dataset.foldMobile !== 'closed' : true;
    setFold(fold, startOpen);
    const btn = fold.querySelector('.fold__btn');
    btn?.addEventListener('click', (e) => { e.stopPropagation(); toggle(fold); });
    const head = fold.querySelector('.sec-head, .side-col__head');
    head?.addEventListener('click', (e) => {
      if (e.target.closest('a, button')) return;
      toggle(fold);
    });
  });

  // Enable animations only after the initial state is painted.
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('fold-ready')));

  // Open a collapsed section when navigating to it (category strip, drawer, hash links).
  const openFor = (hash) => {
    if (!hash || hash.length < 2) return;
    let el = null;
    try { el = document.getElementById(decodeURIComponent(hash.slice(1))); } catch (_) { return; }
    const fold = el && (el.classList.contains('fold') ? el : el.closest('.fold'));
    if (fold && fold.classList.contains('is-closed')) setFold(fold, true);
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (a) openFor(a.getAttribute('href'));
  });
  window.addEventListener('hashchange', () => openFor(location.hash));
  openFor(location.hash);
})();
