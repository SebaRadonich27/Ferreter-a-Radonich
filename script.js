// --- 1. MODELO DE DATOS Y ESTADO GLOBAL ---
let currentToolIdForRental = null;
let currentToolIdForQuantity = null;
let currentFilterType = 'all';
let currentCategoryFilter = 'all';

// Estado del Calendario
let calendarMonth, calendarYear;
let rentalStartDate = null;
let rentalEndDate = null;

const initData = () => {
    if (!localStorage.getItem('tools')) {
        const initialTools = [
            { id: 1, name: "Taladro Percutor Bosch", description: "Potente taladro para hormigón y metal.", image: "https://picsum.photos/id/23/300/220", price: 75000, rentalPrice: 5000, stock: 10, type: "both", enOferta: true, precioOferta: 59990, categoria: "Herramientas Eléctricas" },
            { id: 2, name: "Sierra Circular Makita", description: "Cortes precisos para madera y plásticos.", image: "https://picsum.photos/id/24/300/220", price: 120000, rentalPrice: 0, stock: 5, type: "buy", enOferta: false, precioOferta: 0, categoria: "Herramientas Eléctricas" },
            { id: 3, name: "Generador Eléctrico 5kW", description: "Energía auxiliar para obras grandes.", image: "https://picsum.photos/id/25/300/220", price: 0, rentalPrice: 15000, stock: 0, type: "rent", enOferta: false, precioOferta: 0, categoria: "Maquinaria" },
            { id: 4, name: "Juego de Destornilladores", description: "Kit básico y esencial de cromo vanadio.", image: "https://picsum.photos/id/26/300/220", price: 25000, rentalPrice: 3000, stock: 20, type: "both", enOferta: false, precioOferta: 0, categoria: "Herramientas Manuales" },
            { id: 5, name: "Cortadora de Césped", description: "Para mantener tu jardín impecable.", image: "https://picsum.photos/id/145/300/220", price: 150000, rentalPrice: 10000, stock: 3, type: "both", enOferta: false, precioOferta: 0, categoria: "Jardinería" },
            { id: 6, name: "Guantes de Seguridad", description: "Protección esencial para tus manos.", image: "https://picsum.photos/id/355/300/220", price: 8000, rentalPrice: 0, stock: 30, type: "buy", enOferta: false, precioOferta: 0, categoria: "Seguridad" },
        ];
        localStorage.setItem('tools', JSON.stringify(initialTools));
        localStorage.setItem('nextToolId', 7);
    }
    if (!localStorage.getItem('users')) {
        const initialUsers = [{ id: 1, name: "Admin", email: "admin@radonich.cl", password: "admin", isAdmin: true }];
        localStorage.setItem('users', JSON.stringify(initialUsers));
        localStorage.setItem('nextUserId', 2);
    }
    if (!localStorage.getItem('transactions')) {
        localStorage.setItem('transactions', JSON.stringify([]));
        localStorage.setItem('nextTransactionId', 1);
    }
    if (!localStorage.getItem('cart')) {
        localStorage.setItem('cart', JSON.stringify([]));
    }
    if (!localStorage.getItem('theme')) {
        localStorage.setItem('theme', 'light');
    }
};

let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
let cart = JSON.parse(localStorage.getItem('cart')) || [];

// --- GESTIÓN DE TEMAS ---
const applyTheme = (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    const toggleButton = document.getElementById('theme-toggle');
    if (theme === 'dark') {
        toggleButton.textContent = '🌙';
    } else {
        toggleButton.textContent = '☀️';
    }
};

const toggleTheme = () => {
    const currentTheme = localStorage.getItem('theme') || 'light';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    localStorage.setItem('theme', newTheme);
    applyTheme(newTheme);
};

// --- GESTIÓN DE MODALES ---
const openModal = (modalId) => {
    if (modalId === 'checkoutModal' && currentUser === null) {
        displayNotification("Debes iniciar sesión para proceder al pago.", "red");
        return;
    }
    document.getElementById(modalId).style.display = 'block';
    if (modalId === 'cartModal') {
        renderCart();
    } else if (modalId === 'checkoutModal') {
        renderCheckoutSummary();
    } else if (modalId === 'adminModal') {
        checkExpiredRentals();
        showAdminTab('manage-tools');
        renderAdminTools();
        renderAdminUsers();
        renderAdminTransactions();
    }
};

const closeModal = (modalId) => {
    document.getElementById(modalId).style.display = 'none';
};

window.onclick = function(event) {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });
};

// --- NOTIFICACIONES Y UTILIDADES ---
function generatePickupCode() {
    const prefix = 'RAD';
    const randomNumber = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}-${randomNumber}`;
}

const displayNotification = (message, type = "green") => {
    const area = document.getElementById('notifications-area');
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;

    if (type === "red") {
        notification.style.backgroundColor = "#dc3545";
    } else if (type === "blue") {
        notification.style.backgroundColor = "#007bff";
    }

    area.appendChild(notification);

    setTimeout(() => {
        notification.classList.add('show');
    }, 10);

    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            area.removeChild(notification);
        }, 500);
    }, 4000);
};

const formatCurrency = (value) => new Intl.NumberFormat('es-CL').format(value);

// --- AUTENTICACIÓN ---
const updateUIForAuth = () => {
    const authLinks = document.getElementById('auth-links');
    const authLinksMobile = document.querySelector('.auth-links-mobile');
    const userInfo = document.getElementById('user-info');
    const userHistorySection = document.getElementById('user-history-section');
    const adminLink = document.getElementById('admin-link');
    const btnCheckout = document.getElementById('btn-checkout');

    if (currentUser) {
        authLinks.style.display = 'none';
        authLinksMobile.style.display = 'none';
        userInfo.style.display = 'flex';
        document.getElementById('username-display').textContent = currentUser.name;
        userHistorySection.style.display = 'block';
        renderUserTransactions();

        if (currentUser.isAdmin) {
            adminLink.style.display = 'list-item';
        } else {
            adminLink.style.display = 'none';
        }
        btnCheckout.disabled = cart.length === 0;
    } else {
        authLinks.style.display = 'flex';
        authLinksMobile.style.display = 'block';
        userInfo.style.display = 'none';
        userHistorySection.style.display = 'none';
        adminLink.style.display = 'none';
        btnCheckout.disabled = true;
    }
};

const loginUser = () => {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const users = JSON.parse(localStorage.getItem('users'));
    const errorElement = document.getElementById('login-error');
    errorElement.textContent = '';
    const user = users.find(u => u.email === email && u.password === password);
    if (user) {
        currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(user));
        closeModal('loginModal');
        updateUIForAuth();
        displayNotification(`¡Bienvenido de nuevo, ${user.name}!`, "green");
    } else {
        errorElement.textContent = 'Credenciales inválidas.';
    }
};

const registerUser = () => {
    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    const users = JSON.parse(localStorage.getItem('users'));
    const errorElement = document.getElementById('register-error');
    errorElement.textContent = '';
    if (!name || !email || !password) {
        errorElement.textContent = 'Todos los campos son obligatorios.';
        return;
    }
    if (users.some(u => u.email === email)) {
        errorElement.textContent = 'El correo ya está registrado.';
        return;
    }
    const nextUserId = parseInt(localStorage.getItem('nextUserId'));
    const newUser = { id: nextUserId, name, email, password, isAdmin: false };
    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));
    localStorage.setItem('nextUserId', nextUserId + 1);
    currentUser = newUser;
    localStorage.setItem('currentUser', JSON.stringify(newUser));
    closeModal('registerModal');
    updateUIForAuth();
    displayNotification(`¡Registro exitoso! Bienvenido, ${name}.`, "green");
};

const logout = () => {
    currentUser = null;
    localStorage.removeItem('currentUser');
    updateUIForAuth();
    displayNotification("Has cerrado sesión.", "blue");
};

// --- CATÁLOGO Y FILTROS ---
function filterByType(type) {
    currentFilterType = type;
    document.querySelectorAll('#filter-buttons .filter-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-filter') === type) {
            btn.classList.add('active');
        }
    });
    renderTools();
}

function filterByCategory(category) {
    currentCategoryFilter = category;
    document.querySelectorAll('#category-filters .filter-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-category') === category) {
            btn.classList.add('active');
        }
    });
    renderTools();
}

function renderCategoryFilters() {
    const tools = JSON.parse(localStorage.getItem('tools'));
    const container = document.getElementById('category-filters');
    const categories = [...new Set(tools.map(tool => tool.categoria))];

    container.innerHTML = `<button class="filter-btn active" data-category="all" onclick="filterByCategory('all')">Todas las Categorías</button>`;

    categories.forEach(category => {
        container.innerHTML += `<button class="filter-btn" data-category="${category}" onclick="filterByCategory('${category}')">${category}</button>`;
    });
}

const renderTools = () => {
    const container = document.getElementById('catalogo-herramientas');
    const tools = JSON.parse(localStorage.getItem('tools'));
    container.innerHTML = '';
    const searchTerm = document.getElementById('search-input').value.toLowerCase();

    const filteredTools = tools.filter(tool => {
        const matchesSearch = tool.name.toLowerCase().includes(searchTerm) || tool.description.toLowerCase().includes(searchTerm);
        if (!matchesSearch) return false;

        const matchesType = (currentFilterType === 'all') ||
            (currentFilterType === 'buy' && (tool.type === 'buy' || tool.type === 'both')) ||
            (currentFilterType === 'rent' && (tool.type === 'rent' || tool.type === 'both'));
        if (!matchesType) return false;

        const matchesCategory = (currentCategoryFilter === 'all') || (tool.categoria === currentCategoryFilter);
        if (!matchesCategory) return false;

        return true;
    });

    if (filteredTools.length === 0) {
        container.innerHTML = '<p>No se encontraron herramientas que coincidan con tu búsqueda.</p>';
        return;
    }

    filteredTools.forEach(tool => {
        const card = document.createElement('div');
        card.className = 'herramienta-card';
        const canBuy = (tool.type === 'buy' || tool.type === 'both') && tool.stock > 0;
        const canRent = (tool.type === 'rent' || tool.type === 'both') && tool.stock > 0;

        let priceHtml = '';
        if (tool.price > 0) {
            if (tool.enOferta && tool.precioOferta > 0) {
                const descuento = Math.round(((tool.price - tool.precioOferta) / tool.price) * 100);
                priceHtml = `
                    <span>
                        <span class="original-price">$${formatCurrency(tool.price)}</span>
                        <strong>$${formatCurrency(tool.precioOferta)}</strong>
                        <span style="color: #dc3545; font-weight: bold;">(${descuento}% OFF)</span>
                    </span>`;
                card.innerHTML += `<div class="offer-badge">¡OFERTA!</div>`;
            } else {
                priceHtml = `<span>Venta: $${formatCurrency(tool.price)}</span>`;
            }
        } else {
            priceHtml = '<span>No disponible para venta</span>';
        }

        let imageContainerHtml = `<div class="card-image-container">
                                    <img src="${tool.image}" alt="${tool.name}">`;

        if (tool.stock === 0) {
            imageContainerHtml += `<div class="agotado-overlay">
                                       <span class="agotado-texto">Agotado</span>
                                   </div>`;
        }

        imageContainerHtml += `</div>`;

        const stockIndicatorText = tool.stock > 0 ? `Stock: ${tool.stock}` : 'Agotado';

        card.innerHTML += `
            ${imageContainerHtml}
            <div class="card-content">
                <h3>${tool.name}</h3>
                <p>${tool.description}</p>
                <div class="price-stock">
                    ${priceHtml}
                    <span class="stock-indicator ${tool.stock > 0 ? 'in-stock' : 'no-stock'}">${stockIndicatorText}</span>
                </div>
                <div class="price-stock">
                     <span>${tool.rentalPrice > 0 ? `Arriendo/día: $${formatCurrency(tool.rentalPrice)}` : 'No para arriendo'}</span>
                </div>
                <div class="actions">
                    <button class="btn-comprar ${canBuy ? '' : 'btn-disabled'}" ${canBuy ? `onclick="openQuantityModal(${tool.id})"` : 'disabled'}>Comprar</button>
                    <button class="btn-arrendar ${canRent ? '' : 'btn-disabled'}" ${canRent ? `onclick="openRentalModal(${tool.id})"` : 'disabled'}>Arrendar</button>
                </div>
            </div>
        `;
        container.appendChild(card);
    });
};

// --- MODALES DE COMPRA ---
function openQuantityModal(toolId) {
    const tool = JSON.parse(localStorage.getItem('tools')).find(t => t.id === toolId);
    if (!tool) return;
    currentToolIdForQuantity = toolId;
    document.getElementById('quantity-tool-name').textContent = tool.name;
    document.getElementById('available-stock-qty').textContent = tool.stock;
    document.getElementById('buy-quantity').max = tool.stock;
    document.getElementById('buy-quantity').value = 1;
    updateQuantityWarning();
    openModal('quantityModal');
}

function updateQuantityWarning() {
    const quantityInput = document.getElementById('buy-quantity');
    const maxStock = parseInt(quantityInput.max);
    const currentValue = parseInt(quantityInput.value);
    const warning = document.getElementById('quantity-warning');
    warning.textContent = (currentValue > maxStock) ? `¡Atención! Solo quedan ${maxStock} unidades en stock.` : '';
}

function addToCartFromQuantityModal() {
    const quantity = parseInt(document.getElementById('buy-quantity').value);
    if (quantity > 0 && currentToolIdForQuantity !== null) {
        addToCart(currentToolIdForQuantity, 'buy', quantity);
        closeModal('quantityModal');
    }
}

// --- LÓGICA DEL CALENDARIO Y ARRIENDO ---
function toggleRentalButton() {
    const checkbox = document.getElementById('rental-contract-agree');
    const addButton = document.getElementById('btn-add-to-cart-rental');
    addButton.disabled = !(rentalStartDate && rentalEndDate && checkbox.checked);
}

function openRentalModal(toolId) {
    const tool = JSON.parse(localStorage.getItem('tools')).find(t => t.id === toolId);
    if (!tool) return;
    currentToolIdForRental = toolId;
    document.getElementById('rental-tool-name').textContent = tool.name;
    document.getElementById('rental-tool-price').textContent = formatCurrency(tool.rentalPrice);

    rentalStartDate = null;
    rentalEndDate = null;
    const today = new Date();
    calendarMonth = today.getMonth();
    calendarYear = today.getFullYear();

    renderCalendar(calendarMonth, calendarYear, toolId);
    updateRentalSummary();

    document.getElementById('rental-contract-agree').checked = false;
    document.getElementById('btn-add-to-cart-rental').disabled = true;

    openModal('rentalModal');
}

function renderCalendar(month, year, toolId) {
    const calendarBody = document.getElementById('calendar-body');
    const monthYearDisplay = document.getElementById('calendar-month-year');
    const daysHeader = document.getElementById('calendar-days-header');

    calendarBody.innerHTML = '';
    const firstDay = new Date(year, month).getDay();
    const daysInMonth = 32 - new Date(year, month, 32).getDate();

    const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
    monthYearDisplay.textContent = `${monthNames[month]} ${year}`;

    daysHeader.innerHTML = ['D', 'L', 'M', 'M', 'J', 'V', 'S'].map(day => `<div class="day-name">${day}</div>`).join('');

    for (let i = 0; i < (firstDay === 0 ? 6 : firstDay - 1); i++) {
        calendarBody.innerHTML += `<div class="calendar-day empty"></div>`;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let day = 1; day <= daysInMonth; day++) {
        const dayDiv = document.createElement('div');
        dayDiv.className = 'calendar-day';
        dayDiv.textContent = day;
        const currentDate = new Date(year, month, day);

        if (currentDate < today) {
            dayDiv.classList.add('disabled');
        } else {
            dayDiv.onclick = () => selectDate(day, month, year);
        }
        calendarBody.appendChild(dayDiv);
    }
    highlightSelectedDates();
}

function selectDate(day, month, year) {
    const selectedDate = new Date(year, month, day);

    if (!rentalStartDate || (rentalStartDate && rentalEndDate)) {
        rentalStartDate = selectedDate;
        rentalEndDate = null;
    } else if (selectedDate < rentalStartDate) {
        rentalStartDate = selectedDate;
    } else {
        rentalEndDate = selectedDate;
    }

    highlightSelectedDates();
    updateRentalSummary();
}

function highlightSelectedDates() {
    document.querySelectorAll('.calendar-day').forEach(div => {
        div.classList.remove('start-date', 'end-date', 'in-range');
        if (!div.textContent) return;

        const day = parseInt(div.textContent);
        const currentDate = new Date(calendarYear, calendarMonth, day);

        if (rentalStartDate && currentDate.getTime() === rentalStartDate.getTime()) {
            div.classList.add('start-date');
        }
        if (rentalEndDate && currentDate.getTime() === rentalEndDate.getTime()) {
            div.classList.add('end-date');
        }
        if (rentalStartDate && rentalEndDate && currentDate > rentalStartDate && currentDate < rentalEndDate) {
            div.classList.add('in-range');
        }
    });
}

function updateRentalSummary() {
    const startDateDisplay = document.getElementById('start-date-display');
    const endDateDisplay = document.getElementById('end-date-display');
    const totalDaysDisplay = document.getElementById('total-days-display');
    const rentalSubtotal = document.getElementById('rental-subtotal');
    const tool = JSON.parse(localStorage.getItem('tools')).find(t => t.id === currentToolIdForRental);

    if (rentalStartDate) {
        startDateDisplay.textContent = rentalStartDate.toLocaleDateString('es-CL');
    } else {
        startDateDisplay.textContent = '-';
    }

    if (rentalEndDate) {
        endDateDisplay.textContent = rentalEndDate.toLocaleDateString('es-CL');
        const diffTime = Math.abs(rentalEndDate - rentalStartDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        totalDaysDisplay.textContent = diffDays;
        rentalSubtotal.textContent = formatCurrency(diffDays * tool.rentalPrice);
    } else {
        endDateDisplay.textContent = '-';
        totalDaysDisplay.textContent = '0';
        rentalSubtotal.textContent = '0';
    }
    toggleRentalButton();
}

function addToCartFromRentalModal() {
    if (!rentalStartDate || !rentalEndDate) {
        displayNotification("Por favor, selecciona un rango de fechas válido.", "red");
        return;
    }
    const diffTime = Math.abs(rentalEndDate - rentalStartDate);
    const rentalDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    if (rentalDays > 0) {
        addToCart(currentToolIdForRental, 'rent', 1, rentalDays);
        closeModal('rentalModal');
    }
}

// --- GESTIÓN DEL CARRITO ---
const updateCartCount = () => {
    const cartCountElement = document.getElementById('cart-count');
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCountElement.textContent = totalItems;
    if (totalItems > 0) {
        cartCountElement.classList.add('cart-pop-effect');
        setTimeout(() => cartCountElement.classList.remove('cart-pop-effect'), 400);
    }
};

const addToCart = (toolId, type, quantity = 1, days = 0) => {
    if (!currentUser) {
        displayNotification("Debes iniciar sesión para añadir productos al carrito.", "red");
        openModal('loginModal');
        return;
    }
    const tool = JSON.parse(localStorage.getItem('tools')).find(t => t.id === toolId);
    if (type === 'buy') {
        const existingItem = cart.find(item => item.id === toolId && item.type === 'buy');
        const currentQtyInCart = existingItem ? existingItem.quantity : 0;
        if (quantity + currentQtyInCart > tool.stock) {
            displayNotification(`No puedes añadir más. Stock máximo: ${tool.stock}`, "red");
            return;
        }
    }
    const existingItemIndex = cart.findIndex(item => item.id === toolId && item.type === type);

    const priceToUse = type === 'buy' && tool.enOferta ? tool.precioOferta : (type === 'buy' ? tool.price : tool.rentalPrice);

    if (existingItemIndex > -1 && type === 'buy') {
        cart[existingItemIndex].quantity += quantity;
    } else if (existingItemIndex > -1 && type === 'rent') {
        displayNotification("Este arriendo ya está en tu carrito.", "blue");
        return;
    } else {
        const cartItem = { id: tool.id, name: tool.name, type: type, quantity: quantity, price: priceToUse };
        if (type === 'rent') {
            cartItem.days = days;
            cartItem.rentalStartDate = rentalStartDate.toISOString();
            cartItem.rentalEndDate = rentalEndDate.toISOString();
        }
        cart.push(cartItem);
    }
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    displayNotification(`${tool.name} añadido al carrito.`);
};

const renderCart = () => {
    const cartItemsContainer = document.getElementById('cart-items');
    const cartTotalElement = document.getElementById('cart-total');
    cartItemsContainer.innerHTML = cart.length === 0 ? '<li>Tu carrito está vacío.</li>' : '';
    let total = 0;
    cart.forEach((item, index) => {
        const subtotal = item.type === 'buy' ? item.quantity * item.price : item.days * item.price;
        const description = item.type === 'buy' ? `Cantidad: ${item.quantity} x $${formatCurrency(item.price)}` : `Arriendo: ${item.days} día(s) x $${formatCurrency(item.price)}`;
        total += subtotal;
        const li = document.createElement('li');
        li.className = 'cart-item';
        li.innerHTML = `<div><strong>${item.name} (${item.type === 'buy' ? 'Compra' : 'Arriendo'})</strong> <button class="remove-btn" onclick="removeFromCart(${index})">X</button><p>${description}</p><p>Subtotal: $${formatCurrency(subtotal)}</p></div>`;
        cartItemsContainer.appendChild(li);
    });
    cartTotalElement.textContent = formatCurrency(total);
    document.getElementById('btn-checkout').disabled = cart.length === 0 || !currentUser;
};

const removeFromCart = (index) => {
    cart.splice(index, 1);
    localStorage.setItem('cart', JSON.stringify(cart));
    renderCart();
    updateCartCount();
};

// --- TRANSACCIONES ---
const completeTransaction = () => {
    let tools = JSON.parse(localStorage.getItem('tools'));
    let transactions = JSON.parse(localStorage.getItem('transactions'));
    let nextTransactionId = parseInt(localStorage.getItem('nextTransactionId'));

    const newPickupCode = generatePickupCode();

    const processedCart = cart.map(item => ({ ...item, status: 'pendiente' }));

    cart.forEach(item => {
        const toolIndex = tools.findIndex(t => t.id === item.id);
        if (toolIndex !== -1) {
            tools[toolIndex].stock -= item.quantity;
        }
    });
    const newTransaction = {
        id: nextTransactionId,
        userId: currentUser.id,
        userName: currentUser.name,
        date: new Date().toISOString(),
        items: [...processedCart],
        total: cart.reduce((sum, item) => sum + ((item.type === 'buy') ? item.quantity * item.price : item.days * item.price), 0),
        codigoRetiro: newPickupCode
    };
    transactions.push(newTransaction);
    localStorage.setItem('tools', JSON.stringify(tools));
    localStorage.setItem('transactions', JSON.stringify(transactions));
    localStorage.setItem('nextTransactionId', nextTransactionId + 1);
    cart = [];
    localStorage.setItem('cart', JSON.stringify(cart));

    closeModal('checkoutModal');
    closeModal('cartModal');

    document.getElementById('pickup-code-display').textContent = newPickupCode;
    openModal('transactionSuccessModal');

    updateCartCount();
    renderTools();
    updateUIForAuth();
};

const renderCheckoutSummary = () => {
    const summaryContainer = document.getElementById('checkout-items-summary');
    const totalElement = document.getElementById('checkout-total');
    summaryContainer.innerHTML = '';
    let total = 0;
    cart.forEach(item => {
        const subtotal = (item.type === 'buy') ? item.quantity * item.price : item.days * item.price;
        total += subtotal;
        const li = document.createElement('li');
        li.textContent = `${item.name} x ${item.quantity} - $${formatCurrency(subtotal)}`;
        summaryContainer.appendChild(li);
    });
    totalElement.textContent = formatCurrency(total);
};

const renderUserTransactions = () => {
    const container = document.getElementById('user-transactions');
    const userTransactions = JSON.parse(localStorage.getItem('transactions')).filter(t => t.userId === currentUser.id);
    container.innerHTML = userTransactions.length === 0 ? '<li>No tienes transacciones anteriores.</li>' : '';
    userTransactions.slice().reverse().forEach(t => {
        const li = document.createElement('li');
        li.style.border = '1px solid #ccc';
        li.style.padding = '10px';
        li.style.marginBottom = '10px';
        li.style.borderRadius = '5px';
        li.innerHTML = `<strong>ID: ${t.id} | Código de Retiro: ${t.codigoRetiro}</strong><br>Fecha: ${new Date(t.date).toLocaleString('es-CL')}<br>Total: $${formatCurrency(t.total)}<br>Items: <ul>${t.items.map(item => `<li>${item.name} (${item.type}) - Cant: ${item.quantity}</li>`).join('')}</ul>`;
        container.appendChild(li);
    });
};

// --- PANEL DE ADMINISTRACIÓN ---
function toggleOfferPriceInput() {
    const checkbox = document.getElementById('tool-on-offer');
    const container = document.getElementById('offer-price-container');
    const offerPriceInput = document.getElementById('tool-offer-price');

    if (checkbox.checked) {
        container.style.display = 'block';
        offerPriceInput.disabled = false;
        offerPriceInput.required = true;
    } else {
        container.style.display = 'none';
        offerPriceInput.disabled = true;
        offerPriceInput.required = false;
        offerPriceInput.value = '';
    }
}

function showAdminTab(tabName) {
    document.querySelectorAll('.admin-tab-content').forEach(tab => tab.style.display = 'none');
    document.getElementById(`admin-${tabName}`).style.display = 'block';
}

function previewImage() {
    document.getElementById('image-preview').src = document.getElementById('tool-image').value;
}

function saveTool() {
    const tools = JSON.parse(localStorage.getItem('tools'));
    const toolId = document.getElementById('tool-id').value;
    const enOferta = document.getElementById('tool-on-offer').checked;
    const precioOferta = enOferta ? parseInt(document.getElementById('tool-offer-price').value) || 0 : 0;

    const toolData = {
        name: document.getElementById('tool-name').value,
        description: document.getElementById('tool-description').value,
        image: document.getElementById('tool-image').value,
        price: parseInt(document.getElementById('tool-price').value),
        rentalPrice: parseInt(document.getElementById('tool-rental-price').value) || 0,
        stock: parseInt(document.getElementById('tool-stock').value, 10),
        categoria: document.getElementById('tool-category').value,
        type: document.getElementById('tool-type').value,
        enOferta: enOferta,
        precioOferta: precioOferta
    };

    if (!toolData.categoria) {
        alert('Por favor, selecciona una categoría.');
        return;
    }

    if (toolId) {
        const index = tools.findIndex(t => t.id == toolId);
        tools[index] = { ...tools[index], ...toolData };
    } else {
        const nextToolId = parseInt(localStorage.getItem('nextToolId'));
        toolData.id = nextToolId;
        tools.push(toolData);
        localStorage.setItem('nextToolId', nextToolId + 1);
    }
    localStorage.setItem('tools', JSON.stringify(tools));
    renderAdminTools();
    renderTools();
    renderCategoryFilters();
    document.getElementById('tool-form').reset();
    toggleOfferPriceInput();
    previewImage();
}

function editTool(toolId) {
    const tool = JSON.parse(localStorage.getItem('tools')).find(t => t.id === toolId);
    document.getElementById('tool-id').value = tool.id;
    document.getElementById('tool-name').value = tool.name;
    document.getElementById('tool-description').value = tool.description;
    document.getElementById('tool-image').value = tool.image;
    document.getElementById('tool-price').value = tool.price;
    document.getElementById('tool-rental-price').value = tool.rentalPrice;
    document.getElementById('tool-stock').value = tool.stock;
    document.getElementById('tool-category').value = tool.categoria;
    document.getElementById('tool-type').value = tool.type;
    document.getElementById('tool-on-offer').checked = tool.enOferta || false;
    document.getElementById('tool-offer-price').value = tool.precioOferta || 0;
    toggleOfferPriceInput();
    previewImage();
}

function deleteTool(toolId) {
    if (confirm("¿Estás seguro de que quieres eliminar esta herramienta?")) {
        let tools = JSON.parse(localStorage.getItem('tools')).filter(t => t.id !== toolId);
        localStorage.setItem('tools', JSON.stringify(tools));
        renderAdminTools();
        renderTools();
        renderCategoryFilters();
    }
}

function renderAdminTools() {
    const list = document.getElementById('admin-tools-list');
    list.innerHTML = '';
    JSON.parse(localStorage.getItem('tools')).forEach(tool => {
        const li = document.createElement('li');
        li.style.display = 'flex'; li.style.justifyContent = 'space-between'; li.style.alignItems = 'center'; li.style.padding = '8px'; li.style.borderBottom = '1px solid #eee';
        li.innerHTML = `<span>${tool.name} (Stock: ${tool.stock}) ${tool.enOferta ? '<strong style="color: #dc3545;">- EN OFERTA</strong>' : ''}</span><div><button onclick="editTool(${tool.id})" style="padding:5px;width:auto;margin:2px;">Editar</button><button onclick="deleteTool(${tool.id})" style="padding:5px;width:auto;margin:2px;background-color:#dc3545;">Eliminar</button></div>`;
        list.appendChild(li);
    });
}

function renderAdminUsers() {
    const list = document.getElementById('admin-users-list');
    list.innerHTML = '';
    JSON.parse(localStorage.getItem('users')).forEach(user => {
        const li = document.createElement('li');
        li.style.padding = '8px'; li.style.borderBottom = '1px solid #eee';
        li.innerHTML = `<strong>${user.name}</strong> (${user.email}) - ${user.isAdmin ? 'Admin' : 'Usuario'}`;
        list.appendChild(li);
    });
}

// --- GESTIÓN DE ESTADOS DE TRANSACCIÓN ---
function updateItemStatus(transactionId, itemIndex, selectElement) {
    let transactions = JSON.parse(localStorage.getItem('transactions'));
    let tools = JSON.parse(localStorage.getItem('tools'));
    const transaction = transactions.find(t => t.id === transactionId);

    if (!transaction) return;

    const item = transaction.items[itemIndex];
    const oldStatus = item.status;
    const newStatus = selectElement.value;

    if (oldStatus === newStatus) return;

    if (newStatus === 'retirada') {
        const enteredCode = prompt("Para marcar como RETIRADO, por favor ingrese el código de retiro del cliente:");

        if (enteredCode === null) {
            selectElement.value = oldStatus;
            return;
        }

        if (enteredCode.trim().toUpperCase() !== transaction.codigoRetiro.toUpperCase()) {
            alert("¡Código incorrecto! La operación ha sido cancelada.");
            selectElement.value = oldStatus;
            return;
        }
    }

    item.status = newStatus;

    if (newStatus === 'retirada' && oldStatus !== 'retirada') {
        item.fechaRetiro = new Date().toISOString();
    }

    if (item.type === 'rent') {
        if (newStatus === 'devuelta' && oldStatus !== 'devuelta') {
            const tool = tools.find(t => t.id === item.id);
            if (tool) {
                tool.stock += item.quantity;
                displayNotification(`Stock de '${tool.name}' restaurado.`, 'blue');
            }
        }
        if (oldStatus === 'devuelta' && newStatus !== 'devuelta') {
            const tool = tools.find(t => t.id === item.id);
            if (tool) tool.stock -= item.quantity;
        }
    }

    localStorage.setItem('transactions', JSON.stringify(transactions));
    localStorage.setItem('tools', JSON.stringify(tools));
    renderAdminTransactions();
    renderTools();
}

function checkExpiredRentals() {
    let transactions = JSON.parse(localStorage.getItem('transactions'));
    let tools = JSON.parse(localStorage.getItem('tools'));
    const now = new Date();
    let stockWasRestored = false;

    transactions.forEach(t => {
        t.items.forEach(item => {
            if (item.type === 'rent' && item.status === 'pendiente') {
                const rentalStartDate = new Date(item.rentalStartDate);
                const deadline = new Date(rentalStartDate.getTime() + item.days * 24 * 60 * 60 * 1000);
                if (now > deadline) {
                    item.status = 'expirado';
                    const tool = tools.find(tool => tool.id === item.id);
                    if (tool) {
                        tool.stock += item.quantity;
                        stockWasRestored = true;
                    }
                }
            }
        });
    });

    if (stockWasRestored) {
        localStorage.setItem('transactions', JSON.stringify(transactions));
        localStorage.setItem('tools', JSON.stringify(tools));
        displayNotification('Se ha restaurado el stock de arriendos no retirados.', 'blue');
        renderTools();
        renderAdminTransactions();
    }
}

function renderAdminTransactions() {
    const list = document.getElementById('admin-transactions-list');
    list.innerHTML = '';
    JSON.parse(localStorage.getItem('transactions')).slice().reverse().forEach(t => {
        const li = document.createElement('li');
        li.style.padding = '15px'; li.style.borderBottom = '1px solid #eee'; li.style.lineHeight = '1.8';

        const itemsHtml = t.items.map((item, index) => {
            let fechaRetiroHtml = '';
            if (item.fechaRetiro) {
                const fechaFormateada = new Date(item.fechaRetiro).toLocaleString('es-CL');
                fechaRetiroHtml = `<small style="display: block; color: #555; font-style: italic;">Retirado el: ${fechaFormateada}</small>`;
            }

            let statusOptionsHtml = '';
            if (item.type === 'rent') {
                statusOptionsHtml = `
                    <option value="pendiente" ${item.status === 'pendiente' ? 'selected' : ''}>🔴 No Retirado</option>
                    <option value="retirada" ${item.status === 'retirada' ? 'selected' : ''}>➡️ Retirado</option>
                    <option value="devuelta" ${item.status === 'devuelta' ? 'selected' : ''}>✅ Devuelto</option>
                    <option value="expirado" ${item.status === 'expirado' ? 'selected' : ''}>⚫ Expirado</option>
                `;
            } else {
                statusOptionsHtml = `
                    <option value="pendiente" ${item.status === 'pendiente' ? 'selected' : ''}>🔴 No Retirado</option>
                    <option value="retirada" ${item.status === 'retirada' ? 'selected' : ''}>➡️ Retirado</option>
                `;
            }

            return `<li> 
                        <div>
                            ${item.name} (${item.type === 'rent' ? 'Arriendo' : 'Compra'}) - Cant: ${item.quantity}
                            ${fechaRetiroHtml}
                        </div>
                        <select onchange="updateItemStatus(${t.id}, ${index}, this)" style="padding: 5px; border-radius: 5px;">
                            ${statusOptionsHtml}
                        </select> 
                    </li>`;
        }).join('');

        li.innerHTML = `<strong>ID: ${t.id} | Usuario: ${t.userName} | Código: ${t.codigoRetiro} | Total: $${formatCurrency(t.total)}</strong><br><small>Fecha: ${new Date(t.date).toLocaleString('es-CL')}</small><ul style="list-style: none; padding-left: 10px; margin-top: 5px;">${itemsHtml.replace(/<li>/g, '<li style="display:flex; justify-content: space-between; align-items: center;">')}</ul>`;
        list.appendChild(li);
    });
}

// --- INICIALIZACIÓN ---
document.addEventListener('DOMContentLoaded', () => {
    const hamburger = document.getElementById('hamburger-menu');
    const navLinks = document.getElementById('nav-links');
    hamburger.addEventListener('click', () => navLinks.classList.toggle('show'));
    document.querySelectorAll('#nav-links a, #nav-links button').forEach(item => {
        item.addEventListener('click', () => {
            if (navLinks.classList.contains('show')) {
                setTimeout(() => navLinks.classList.remove('show'), 150);
            }
        });
    });

    initData();
    applyTheme(localStorage.getItem('theme'));
    renderCategoryFilters();
    renderTools();
    updateCartCount();
    updateUIForAuth();
    document.getElementById('tool-form').addEventListener('submit', (e) => { e.preventDefault(); saveTool(); });

    document.getElementById('prev-month-btn').onclick = () => {
        calendarMonth--;
        if (calendarMonth < 0) {
            calendarMonth = 11;
            calendarYear--;
        }
        renderCalendar(calendarMonth, calendarYear, currentToolIdForRental);
    };
    document.getElementById('next-month-btn').onclick = () => {
        calendarMonth++;
        if (calendarMonth > 11) {
            calendarMonth = 0;
            calendarYear++;
        }
        renderCalendar(calendarMonth, calendarYear, currentToolIdForRental);
    };

    if (!sessionStorage.getItem('ofertasMostradas')) {
        const tools = JSON.parse(localStorage.getItem('tools'));
        const ofertas = tools.filter(tool => tool.enOferta);
        if (ofertas.length > 0) {
            const modalBody = document.getElementById('ofertas-modal-body');
            modalBody.innerHTML = '';
            ofertas.forEach(tool => {
                const offerCard = document.createElement('div');
                offerCard.style.border = '1px solid #ddd';
                offerCard.style.borderRadius = '8px';
                offerCard.style.padding = '10px';
                offerCard.style.textAlign = 'center';
                
                if(tool.price > 0) { // Evitar división por cero si el precio es 0
                    const descuento = Math.round(((tool.price - tool.precioOferta) / tool.price) * 100);
                    offerCard.innerHTML = `
                        <img src="${tool.image}" alt="${tool.name}" style="width: 100%; height: 150px; object-fit: cover; border-radius: 6px;">
                        <h4 style="margin-top: 10px; color: var(--primary-color);">${tool.name}</h4>
                        <p>
                            <span class="original-price" style="font-size: 0.9rem;">$${formatCurrency(tool.price)}</span>
                            <strong style="font-size: 1.2rem;">$${formatCurrency(tool.precioOferta)}</strong>
                        </p>
                        <p style="color: #dc3545; font-weight: bold;">¡${descuento}% de descuento!</p>
                    `;
                    modalBody.appendChild(offerCard);
                }
            });
            if(modalBody.children.length > 0) {
                openModal('ofertasModal');
                sessionStorage.setItem('ofertasMostradas', 'true');
            }
        }
    }
});
