// =========================================
// State & LocalStorage Management
// =========================================
let tickets = JSON.parse(localStorage.getItem('techsolve_tickets')) || [];
let currentEditingId = null;

const saveTickets = () => {
    localStorage.setItem('techsolve_tickets', JSON.stringify(tickets));
    updateDashboard();
    renderTickets();
};

// =========================================
// Tab Navigation
// =========================================
const navLinks = document.querySelectorAll('.nav-links li');
const tabContents = document.querySelectorAll('.tab-content');

navLinks.forEach(link => {
    link.addEventListener('click', () => {
        // Remove active class from all
        navLinks.forEach(l => l.classList.remove('active'));
        tabContents.forEach(c => c.classList.remove('active'));

        // Add active to clicked
        link.classList.add('active');
        const tabId = link.getAttribute('data-tab');
        document.getElementById(tabId).classList.add('active');
        
        // If switching to tickets tab, render them
        if(tabId === 'tickets') {
            renderTickets();
        }
    });
});

// =========================================
// Dashboard & Stats
// =========================================
const updateDashboard = () => {
    const open = tickets.filter(t => t.status === 'Aberto').length;
    const progress = tickets.filter(t => t.status === 'Em Andamento').length;
    const closed = tickets.filter(t => t.status === 'Resolvido').length;
    
    document.getElementById('countOpen').textContent = open;
    document.getElementById('countProgress').textContent = progress;
    document.getElementById('countClosed').textContent = closed;
    document.getElementById('countTotal').textContent = tickets.length;

    // Render recent tickets (last 5)
    const recentBody = document.getElementById('recentTicketsBody');
    recentBody.innerHTML = '';
    
    const recent = [...tickets].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
    
    recent.forEach(t => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${t.id}</td>
            <td>${t.title}</td>
            <td><span class="badge status-${t.status.toLowerCase().replace(' ', '-')}">${t.status}</span></td>
            <td><span class="badge priority-${t.priority.toLowerCase()}">${t.priority}</span></td>
            <td>${new Date(t.date).toLocaleDateString('pt-BR')}</td>
        `;
        recentBody.appendChild(tr);
    });
};

// =========================================
// Create Ticket
// =========================================
const ticketForm = document.getElementById('ticketForm');

ticketForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const newTicket = {
        id: Date.now().toString().slice(-6), // Random 6 digit ID
        userName: document.getElementById('userName').value,
        userDepartment: document.getElementById('userDepartment').value,
        title: document.getElementById('ticketTitle').value,
        category: document.getElementById('ticketCategory').value,
        priority: document.getElementById('ticketPriority').value,
        description: document.getElementById('ticketDescription').value,
        status: 'Aberto',
        date: new Date().toISOString()
    };

    tickets.push(newTicket);
    saveTickets();
    ticketForm.reset();
    showToast('Chamado criado com sucesso!', 'success');
    
    // Switch to dashboard
    navLinks[0].click();
});

// =========================================
// Render All Tickets
// =========================================
const renderTickets = (filter = 'all', searchQuery = '') => {
    const tbody = document.getElementById('allTicketsBody');
    tbody.innerHTML = '';

    let filtered = tickets;
    
    if (filter !== 'all') {
        filtered = filtered.filter(t => t.status === filter);
    }
    
    if (searchQuery) {
        const q = searchQuery.toLowerCase();
        filtered = filtered.filter(t => 
            t.title.toLowerCase().includes(q) || 
            t.id.includes(q) || 
            t.userName.toLowerCase().includes(q)
        );
    }

    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

    filtered.forEach(t => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${t.id}</td>
            <td>${t.userName}</td>
            <td>${t.title}</td>
            <td>${t.category}</td>
            <td><span class="badge priority-${t.priority.toLowerCase()}">${t.priority}</span></td>
            <td><span class="badge status-${t.status.toLowerCase().replace(' ', '-')}">${t.status}</span></td>
            <td>${new Date(t.date).toLocaleDateString('pt-BR')}</td>
            <td>
                <button class="action-btn" onclick="openModal('${t.id}')">
                    <i class='bx bx-edit'></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
};

// Search & Filter Listeners
document.getElementById('statusFilter').addEventListener('change', (e) => {
    renderTickets(e.target.value, document.getElementById('searchInput').value);
});

document.getElementById('searchInput').addEventListener('input', (e) => {
    // Determine which tab we are on to filter appropriately
    const activeTab = document.querySelector('.tab-content.active').id;
    if (activeTab === 'tickets') {
        renderTickets(document.getElementById('statusFilter').value, e.target.value);
    }
});

// =========================================
// Modal & Actions
// =========================================
const modal = document.getElementById('ticketModal');
const closeModalBtn = document.querySelector('.close-modal');

const openModal = (id) => {
    const ticket = tickets.find(t => t.id === id);
    if (!ticket) return;

    currentEditingId = id;
    
    document.getElementById('modalId').textContent = ticket.id;
    document.getElementById('modalUser').textContent = ticket.userName;
    document.getElementById('modalDept').textContent = ticket.userDepartment;
    document.getElementById('modalCat').textContent = ticket.category;
    document.getElementById('modalDate').textContent = new Date(ticket.date).toLocaleString('pt-BR');
    document.getElementById('modalDescText').textContent = ticket.description;
    
    document.getElementById('modalStatus').value = ticket.status;
    
    const badge = document.getElementById('modalBadgeStatus');
    badge.textContent = ticket.status;
    badge.className = `badge status-${ticket.status.toLowerCase().replace(' ', '-')}`;

    modal.classList.add('show');
};

closeModalBtn.addEventListener('click', () => {
    modal.classList.remove('show');
    currentEditingId = null;
});

// Close modal when clicking outside
window.addEventListener('click', (e) => {
    if (e.target === modal) {
        modal.classList.remove('show');
    }
});

document.getElementById('btnUpdateStatus').addEventListener('click', () => {
    if (!currentEditingId) return;
    
    const newStatus = document.getElementById('modalStatus').value;
    const index = tickets.findIndex(t => t.id === currentEditingId);
    
    if (index !== -1) {
        tickets[index].status = newStatus;
        saveTickets();
        
        // Update badge in modal temporarily
        const badge = document.getElementById('modalBadgeStatus');
        badge.textContent = newStatus;
        badge.className = `badge status-${newStatus.toLowerCase().replace(' ', '-')}`;
        
        showToast('Status atualizado com sucesso!', 'success');
        
        // Re-render if in tickets tab
        if(document.getElementById('tickets').classList.contains('active')){
            renderTickets(document.getElementById('statusFilter').value);
        }
    }
});

document.getElementById('btnDeleteTicket').addEventListener('click', () => {
    if (!currentEditingId) return;
    
    if(confirm('Tem certeza que deseja excluir este chamado? Esta ação não pode ser desfeita.')) {
        tickets = tickets.filter(t => t.id !== currentEditingId);
        saveTickets();
        modal.classList.remove('show');
        showToast('Chamado excluído.', 'error');
        
        if(document.getElementById('tickets').classList.contains('active')){
            renderTickets(document.getElementById('statusFilter').value);
        }
    }
});

// =========================================
// Toast Notification
// =========================================
const showToast = (message, type = 'success') => {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
};

// =========================================
// Initialization
// =========================================
// Seed initial data if empty (for demonstration purposes)
if (tickets.length === 0) {
    tickets = [
        {
            id: '100452',
            userName: 'Maria Souza',
            userDepartment: 'Financeiro',
            title: 'Impressora não conecta',
            category: 'Hardware',
            priority: 'Média',
            description: 'A impressora do setor financeiro não está respondendo aos comandos de impressão desde a manhã de hoje.',
            status: 'Aberto',
            date: new Date(Date.now() - 86400000).toISOString() // 1 day ago
        },
        {
            id: '100453',
            userName: 'Carlos Silva',
            userDepartment: 'Diretoria',
            title: 'Sem acesso ao ERP',
            category: 'Acesso',
            priority: 'Alta',
            description: 'Não consigo logar no sistema ERP. Dá erro de senha incorreta mesmo eu tendo resetado ontem.',
            status: 'Em Andamento',
            date: new Date(Date.now() - 3600000).toISOString() // 1 hour ago
        }
    ];
    saveTickets();
} else {
    updateDashboard();
}
