// API endpoints
const API_URL = '/api/persons';

// DOM elements
let selectedCustomerId = null;

// Get references to DOM elements
const form = document.getElementById('customerForm');
const customerIdInput = document.getElementById('customerId');
const firstNameInput = document.getElementById('firstName');
const lastNameInput = document.getElementById('lastName');
const emailInput = document.getElementById('email');
const phoneInput = document.getElementById('phone');
const birthDateInput = document.getElementById('birthDate');
const saveBtn = document.getElementById('saveBtn');
const deleteBtn = document.getElementById('deleteBtn');
const cancelBtn = document.getElementById('cancelBtn');
const formMessage = document.getElementById('formMessage');
const customerListContainer = document.getElementById('customer-list');

// Show message helper
function showMessage(message, isError = false) {
    formMessage.textContent = message;
    formMessage.className = `form-message ${isError ? 'error' : 'success'}`;
    setTimeout(() => {
        if (formMessage) {
            formMessage.textContent = '';
            formMessage.className = 'form-message';
        }
    }, 3000);
}

// Clear form
function clearForm() {
    customerIdInput.value = '';
    firstNameInput.value = '';
    lastNameInput.value = '';
    emailInput.value = '';
    phoneInput.value = '';
    birthDateInput.value = '';
    selectedCustomerId = null;
    saveBtn.textContent = 'Add Customer';
    deleteBtn.style.display = 'none';
    
    // Remove selected highlight from all cards
    document.querySelectorAll('.customer-card').forEach(card => {
        card.classList.remove('selected');
    });
}

// Load customer into form for editing
function loadCustomerToForm(customer) {
    customerIdInput.value = customer.id;
    firstNameInput.value = customer.first_name;
    lastNameInput.value = customer.last_name;
    emailInput.value = customer.email;
    phoneInput.value = customer.phone || '';
    birthDateInput.value = customer.birth_date ? customer.birth_date.split('T')[0] : '';
    selectedCustomerId = customer.id;
    saveBtn.textContent = 'Update Customer';
    deleteBtn.style.display = 'inline-block';
}

// Load customers from API
async function loadCustomers() {
    if (!customerListContainer) return;
    
    try {
        const res = await fetch(API_URL);

        if (!res.ok) {
            throw new Error('Failed to fetch data');
        }

        const data = await res.json();

        // Clear container
        customerListContainer.innerHTML = '';

        if (data.length === 0) {
            customerListContainer.innerHTML = '<p>No customers found. Add your first customer!</p>';
            return;
        }

        // Create customer cards
        data.forEach(person => {
            const div = document.createElement('div');
            div.className = 'customer-card';
            div.dataset.id = person.id;
            
            // Highlight if selected
            if (selectedCustomerId === person.id) {
                div.classList.add('selected');
            }
            
            // Format birth date for display
            let birthDateDisplay = '-';
            if (person.birth_date) {
                const date = new Date(person.birth_date);
                birthDateDisplay = date.toLocaleDateString();
            }
            
            div.innerHTML = `
                <strong>${escapeHtml(person.first_name)} ${escapeHtml(person.last_name)}</strong><br>
                📧 ${escapeHtml(person.email)}<br>
                📞 ${person.phone ? escapeHtml(person.phone) : '-'}<br>
                🎂 ${birthDateDisplay}
            `;
            
            div.addEventListener('click', () => {
                // Load selected customer into form
                loadCustomerToForm(person);
                // Highlight selected card
                document.querySelectorAll('.customer-card').forEach(card => {
                    card.classList.remove('selected');
                });
                div.classList.add('selected');
            });
            
            customerListContainer.appendChild(div);
        });

    } catch (err) {
        console.error(err);
        customerListContainer.innerHTML = "<p style='color:red;'>Error loading data. Make sure the server is running.</p>";
    }
}

// Simple escape function to prevent XSS
function escapeHtml(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Create new customer (POST)
async function createCustomer(customerData) {
    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(customerData)
        });
        
        const data = await res.json();
        
        if (!res.ok) {
            throw new Error(data.error || 'Failed to create customer');
        }
        
        showMessage('✅ Customer added successfully!');
        clearForm();
        await loadCustomers();
        return true;
    } catch (err) {
        showMessage('❌ ' + err.message, true);
        return false;
    }
}

// Update existing customer (PUT)
async function updateCustomer(id, customerData) {
    try {
        const res = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(customerData)
        });
        
        const data = await res.json();
        
        if (!res.ok) {
            throw new Error(data.error || 'Failed to update customer');
        }
        
        showMessage('✅ Customer updated successfully!');
        clearForm();
        await loadCustomers();
        return true;
    } catch (err) {
        showMessage('❌ ' + err.message, true);
        return false;
    }
}

// Delete customer (DELETE)
async function deleteCustomer() {
    if (!selectedCustomerId) {
        showMessage('Please select a customer to delete', true);
        return;
    }
    
    const confirmed = confirm(`Are you sure you want to delete this customer? This action cannot be undone.`);
    if (!confirmed) return;
    
    try {
        const res = await fetch(`${API_URL}/${selectedCustomerId}`, {
            method: 'DELETE'
        });
        
        const data = await res.json();
        
        if (!res.ok) {
            throw new Error(data.error || 'Failed to delete customer');
        }
        
        showMessage('✅ Customer deleted successfully!');
        clearForm();
        await loadCustomers();
    } catch (err) {
        showMessage('❌ ' + err.message, true);
    }
}

// Handle form submit (Create or Update)
async function handleSubmit(event) {
    event.preventDefault();
    
    // Get form values
    const customerData = {
        first_name: firstNameInput.value.trim(),
        last_name: lastNameInput.value.trim(),
        email: emailInput.value.trim(),
        phone: phoneInput.value.trim() || null,
        birth_date: birthDateInput.value || null
    };
    
    // Validation
    if (!customerData.first_name || !customerData.last_name || !customerData.email) {
        showMessage('Please fill in all required fields (First Name, Last Name, Email)', true);
        return;
    }
    
    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(customerData.email)) {
        showMessage('Please enter a valid email address', true);
        return;
    }
    
    if (selectedCustomerId) {
        // Update existing customer
        await updateCustomer(selectedCustomerId, customerData);
    } else {
        // Create new customer
        await createCustomer(customerData);
    }
}

// Cancel button handler
function handleCancel() {
    clearForm();
    showMessage('Form cleared', false);
}

// Event listeners
if (form) {
    form.addEventListener('submit', handleSubmit);
}
if (cancelBtn) {
    cancelBtn.addEventListener('click', handleCancel);
}
if (deleteBtn) {
    deleteBtn.addEventListener('click', deleteCustomer);
}

// Initialize - load customers on page load
loadCustomers();