// Products Management
// If localStorage has no products yet, seed with a few defaults so dashboard and homepage show content
const defaultProducts = [
    { id: '1', title: 'شاورما دجاج', description: 'شاورما دجاج طازجة مع صلصة الثومية', category: 'ساندوتشات', price: 25, image: './assists/image/sh2.jpg' },
    { id: '2', title: 'شاورما لحم', description: 'شاورما لحم مشوي مع صلصة الطحينة', category: 'ساندوتشات', price: 30, image: './assists/image/sh1.jpg' },
    { id: '3', title: 'بطاطس مقلية', description: 'بطاطس مقلية مقرمشة', category: 'مقبلات', price: 15, image: './assists/image/sh1.jpg' }
];

// default categories
const defaultCategories = ['ساندوتشات', 'مقبلات', 'مشروبات'];

// ensure categories exist in localStorage (will fill later)

let products = (function () {
    try {
        const stored = JSON.parse(localStorage.getItem('products'));
        if (Array.isArray(stored) && stored.length > 0) return stored;
    } catch (e) {
        // ignore
    }
    // seed localStorage with defaults so UI shows something
    localStorage.setItem('products', JSON.stringify(defaultProducts));
    return defaultProducts.slice();
})();

// load or seed categories
let categories = (function () {
    try {
        const c = JSON.parse(localStorage.getItem('categories'));
        if (Array.isArray(c) && c.length) return c;
    } catch (e) {}
    localStorage.setItem('categories', JSON.stringify(defaultCategories));
    return defaultCategories.slice();
})();

// grab elements with safety checks (some may be missing and should not break the script)
const productsTableBody = document.getElementById('productsTableBody');
const productForm = document.getElementById('productForm');
const imageFileInput = document.getElementById('imageFile');
const imagePreview = document.getElementById('imagePreview');
const searchInput = document.getElementById('searchProducts');
const addProductButton = document.getElementById('addProductButton');
const modalTitle = document.getElementById('modalTitle');
const manageCategoriesBtn = document.getElementById('manageCategoriesBtn');
const exportBtn = document.getElementById('exportBtn');
const importInput = document.getElementById('importInput');
const ordersTableBody = document.getElementById('ordersTableBody');

// Mobile sidebar toggle (guarded)
const sidebarButton = document.getElementById('toggleSidebarMobile');
const sidebar = document.getElementById('sidebar');
if (sidebarButton && sidebar) {
    sidebarButton.addEventListener('click', () => {
        sidebar.classList.toggle('hidden');
    });
}

// Initialize modal (use Flowbite Modal if available, otherwise provide a simple fallback)
let modal = null;
const modalEl = document.getElementById('productModal');
if (typeof Modal === 'function' && modalEl) {
    try {
        const modalOptions = {
            placement: 'center',
            backdrop: 'dynamic',
            backdropClasses: 'bg-gray-900 bg-opacity-50 fixed inset-0 z-40',
            closable: true,
        };
        modal = new Modal(modalEl, modalOptions);
    } catch (err) {
        modal = null;
    }
}
// fallback modal object (toggles hidden class)
if (!modal && modalEl) {
    modal = {
        show() {
            modalEl.classList.remove('hidden');
        },
        hide() {
            modalEl.classList.add('hidden');
        },
    };
}

// Simple admin auth (client-side). Password stored in localStorage.adminPass (default 'admin123').
(function ensureAdmin() {
    try {
        if (sessionStorage.getItem('isAdmin') === 'true') return;
        const storedPass = localStorage.getItem('adminPass') || 'admin123';
        const input = prompt('أدخل كلمة مرور المدير:');
        if (input === storedPass) {
            sessionStorage.setItem('isAdmin', 'true');
        } else {
            alert('كلمة المرور غير صحيحة. سيتم تحويلك للصفحة الرئيسية.');
            window.location.href = 'index.html';
        }
    } catch (e) { /* ignore */ }
})();

// Add product button click handler
if (addProductButton) {
    addProductButton.addEventListener('click', () => {
        if (modalTitle) modalTitle.textContent = 'إضافة منتج جديد';
        if (productForm) productForm.reset();
        if (productForm && productForm.productId) productForm.productId.value = '';
        if (modal && modal.show) modal.show();
    });
}

// populate category select options
function populateCategoryOptions() {
    const select = document.getElementById('category');
    if (!select) return;
    select.innerHTML = '';
    categories.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        select.appendChild(opt);
    });
}
populateCategoryOptions();

// Manage categories (simple prompt UI)
if (manageCategoriesBtn) {
    manageCategoriesBtn.addEventListener('click', () => {
        const action = prompt('أدخل: add لإضافة فئة، remove لحذف فئة، list لعرض الفئات');
        if (!action) return;
        const a = action.trim();
        if (a === 'add') {
            const name = prompt('أدخل اسم الفئة الجديدة:');
            if (name) {
                const n = name.trim();
                if (!categories.includes(n)) {
                    categories.push(n);
                    localStorage.setItem('categories', JSON.stringify(categories));
                    populateCategoryOptions();
                    alert('تمت إضافة الفئة');
                } else alert('الفئة موجودة بالفعل');
            }
        } else if (a === 'remove') {
            const name = prompt('أدخل اسم الفئة للحذف:');
            if (!name) return;
            const idx = categories.indexOf(name.trim());
            if (idx !== -1) {
                categories.splice(idx, 1);
                localStorage.setItem('categories', JSON.stringify(categories));
                populateCategoryOptions();
                alert('تم الحذف');
            } else alert('لم أجد الفئة');
        } else if (a === 'list') {
            alert('الفئات:\n' + categories.join('\n'));
        } else alert('عمل غير معروف');
    });
}

// Handle form submission (supports file upload -> dataURL and text URL fallback)
if (productForm) {
    productForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const formData = new FormData(productForm);
        const productData = {
            id: formData.get('productId') || Date.now().toString(),
            title: formData.get('title'),
            description: formData.get('description'),
            category: formData.get('category'),
            price: parseFloat(formData.get('price')),
            image: formData.get('image')
        };

        // helper to persist
        const persist = (prod) => {
            if (formData.get('productId')) {
                const idx = products.findIndex(p => p.id === prod.id);
                if (idx !== -1) products[idx] = prod;
            } else {
                products.push(prod);
            }
            localStorage.setItem('products', JSON.stringify(products));
            // small 'beat' to notify other tabs if needed
            try { localStorage.setItem('products_last_update', Date.now().toString()); } catch (e) {}
            renderProducts();
            if (modal && modal.hide) modal.hide();
        };

        // if file input present and has file, read it
        const file = imageFileInput && imageFileInput.files && imageFileInput.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(ev) {
                productData.image = ev.target.result;
                persist(productData);
            };
            reader.readAsDataURL(file);
        } else {
            // no file: use the image text input (already in productData.image)
            persist(productData);
        }
    });
}

// Search functionality
if (searchInput) {
    searchInput.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        const filteredProducts = products.filter(product => 
            product.title.toLowerCase().includes(searchTerm) ||
            product.description.toLowerCase().includes(searchTerm) ||
            product.category.toLowerCase().includes(searchTerm)
        );
        renderProducts(filteredProducts);
    });
}

// Edit product
function editProduct(productId) {
    const product = products.find(p => p.id === productId);
    if (product && productForm) {
        if (modalTitle) modalTitle.textContent = 'تعديل المنتج';
        productForm.title.value = product.title || '';
        productForm.description.value = product.description || '';
        productForm.category.value = product.category || '';
        productForm.price.value = product.price || '';
        productForm.image.value = product.image || '';
        productForm.productId.value = product.id;
        if (modal && modal.show) modal.show();
    }
}

// Delete product
function deleteProduct(productId) {
    if (confirm('هل أنت متأكد من حذف هذا المنتج؟')) {
        products = products.filter(p => p.id !== productId);
        localStorage.setItem('products', JSON.stringify(products));
        renderProducts();
    }
}

// Render products table
function renderProducts(productsToRender = products) {
    if (!productsTableBody) return;
    productsTableBody.innerHTML = '';
    productsToRender.forEach(product => {
        const tr = document.createElement('tr');
        tr.className = 'border-b hover:bg-gray-100';
        tr.innerHTML = `
            <td class="p-4 text-sm font-normal text-gray-900">
                <div class="text-base font-semibold">${product.title}</div>
                <div class="text-sm font-normal text-gray-500">${product.description}</div>
            </td>
            <td class="p-4 text-base font-medium text-gray-900">${product.category}</td>
            <td class="p-4 text-base font-medium text-gray-900">${product.price} جنية</td>
            <td class="p-4 space-x-2 whitespace-nowrap">
                <button type="button" onclick="editProduct('${product.id}')" class="inline-flex items-center px-3 py-2 text-sm font-medium text-center text-white bg-amber-600 rounded-lg hover:bg-amber-700 focus:ring-4 focus:ring-amber-300">
                    <svg class="w-4 h-4 ml-2" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                        <path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z"></path>
                        <path fill-rule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clip-rule="evenodd"></path>
                    </svg>
                    تعديل
                </button>
                <button type="button" onclick="deleteProduct('${product.id}')" class="inline-flex items-center px-3 py-2 text-sm font-medium text-center text-white bg-red-600 rounded-lg hover:bg-red-800 focus:ring-4 focus:ring-red-300">
                    <svg class="w-4 h-4 ml-2" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                        <path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd"></path>
                    </svg>
                    حذف
                </button>
            </td>
        `;
        productsTableBody.appendChild(tr);
    });
}

// Initial render
renderProducts();

// image preview handlers
if (imageFileInput) {
    imageFileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(ev) {
            if (imagePreview) imagePreview.src = ev.target.result;
            const textInput = document.getElementById('image');
            if (textInput) textInput.value = ev.target.result;
        };
        reader.readAsDataURL(file);
    });
}
const imageText = document.getElementById('image');
if (imageText) {
    imageText.addEventListener('input', (e) => {
        if (imagePreview) imagePreview.src = e.target.value;
    });
}

// Export / Import products
if (exportBtn) {
    exportBtn.addEventListener('click', () => {
        const data = JSON.stringify(products, null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'products.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    });
}
if (importInput) {
    importInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(ev) {
            try {
                const imported = JSON.parse(ev.target.result);
                if (Array.isArray(imported)) {
                    products = imported;
                    localStorage.setItem('products', JSON.stringify(products));
                    renderProducts();
                    alert('تم استيراد المنتجات');
                } else alert('ملف غير صالح');
            } catch (err) { alert('خطأ في قراءة الملف'); }
        };
        reader.readAsText(file);
    });
}

// Orders rendering and status update
function renderOrders() {
    if (!ordersTableBody) return;
    const orders = JSON.parse(localStorage.getItem('orders') || '[]');
    ordersTableBody.innerHTML = '';
    orders.forEach(order => {
        const tr = document.createElement('tr');
        tr.className = 'border-b';
        tr.innerHTML = `
            <td class="p-2 text-sm">${order.id}</td>
            <td class="p-2 text-sm">${order.customer || 'زبون'}</td>
            <td class="p-2 text-sm">${order.total || 0} ج.م</td>
            <td class="p-2 text-sm">
                <select data-order-id="${order.id}" class="order-status-select bg-gray-50 border border-gray-200 rounded p-1 text-sm">
                    <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>قيد التحضير</option>
                    <option value="ready" ${order.status === 'ready' ? 'selected' : ''}>جاهز</option>
                    <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>تم التسليم</option>
                </select>
            </td>
            <td class="p-2 text-sm"><button data-order-id="${order.id}" class="delete-order-btn text-red-600">حذف</button></td>
        `;
        ordersTableBody.appendChild(tr);
    });

    // attach listeners
    document.querySelectorAll('.order-status-select').forEach(sel => {
        sel.addEventListener('change', (e) => {
            const id = e.target.dataset.orderId;
            const orders = JSON.parse(localStorage.getItem('orders') || '[]');
            const idx = orders.findIndex(o => o.id === id);
            if (idx !== -1) {
                orders[idx].status = e.target.value;
                localStorage.setItem('orders', JSON.stringify(orders));
                renderOrders();
            }
        });
    });
    document.querySelectorAll('.delete-order-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = e.target.dataset.orderId;
            let orders = JSON.parse(localStorage.getItem('orders') || '[]');
            orders = orders.filter(o => o.id !== id);
            localStorage.setItem('orders', JSON.stringify(orders));
            renderOrders();
        });
    });
}
renderOrders();

// Keep dashboard in sync with storage changes from other tabs
window.addEventListener('storage', (e) => {
    if (e.key === 'products') {
        try {
            const newProducts = JSON.parse(e.newValue) || [];
            products = Array.isArray(newProducts) ? newProducts : [];
        } catch (err) {
            products = [];
        }
        renderProducts();
    }
    if (e.key === 'orders') {
        // refresh orders table when orders change in another tab
        renderOrders();
    }
});