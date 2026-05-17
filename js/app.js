// ============================================
// POKÉMON BANK - FASE 2
// Toda la lógica de la aplicación
// ============================================

// Verificar sesión al cargar
(function () {
    if (!sessionStorage.getItem('loggedIn')) {
        window.location.href = 'index.html';
    }
})();

// Datos del usuario
const userData = {
    name: 'Ash Ketchum',
    account: '0987654321',
    pin: '1234',
    balance: 500.00
};

// Inicializar LocalStorage
function initializeStorage() {
    if (!localStorage.getItem('userBalance')) {
        localStorage.setItem('userBalance', userData.balance.toString());
    }
    if (!localStorage.getItem('transactions')) {
        localStorage.setItem('transactions', JSON.stringify([]));
    }
}

// Obtener saldo actual
function getCurrentBalance() {
    return parseFloat(localStorage.getItem('userBalance')) || userData.balance;
}

// Actualizar saldo en localStorage y pantalla
function updateBalance(newBalance) {
    localStorage.setItem('userBalance', newBalance.toFixed(2));
    document.getElementById('balance').innerText = newBalance.toFixed(2);
    return newBalance;
}

// Agregar transacción al historial
function addTransaction(type, amount) {
    const transactions = JSON.parse(localStorage.getItem('transactions')) || [];
    const newTransaction = {
        id: Date.now(),
        type: type,
        amount: parseFloat(amount),
        date: new Date().toLocaleString()
    };
    transactions.push(newTransaction);
    localStorage.setItem('transactions', JSON.stringify(transactions));
    updateHistoryTable();
    updateChart();
    return newTransaction;
}

// Actualizar tabla de historial
function updateHistoryTable() {
    const transactions = JSON.parse(localStorage.getItem('transactions')) || [];
    const tbody = document.getElementById('historyTable');

    if (transactions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted py-4">Aún no hay transacciones</td></tr>';
        return;
    }

    tbody.innerHTML = '';
    transactions.reverse().forEach(trans => {
        const row = tbody.insertRow();
        row.insertCell(0).innerHTML = trans.type;
        row.insertCell(1).innerHTML = `$${trans.amount.toFixed(2)}`;
        row.insertCell(2).innerHTML = trans.date;
    });
}

// Generar comprobante PDF
async function generatePDF(transactionType, amount) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const balance = getCurrentBalance();

    doc.setFontSize(18);
    doc.text("Pokémon Bank", 20, 20);
    doc.setFontSize(12);
    doc.text("Comprobante de transacción", 20, 30);
    doc.text("─────────────────────────", 20, 35);
    doc.text(`Cliente: ${userData.name}`, 20, 45);
    doc.text(`Cuenta: ${userData.account}`, 20, 52);
    doc.text(`Fecha: ${new Date().toLocaleString()}`, 20, 59);
    doc.text(`Tipo: ${transactionType}`, 20, 66);
    doc.text(`Monto: $${amount.toFixed(2)}`, 20, 73);
    doc.text(`Saldo actual: $${balance.toFixed(2)}`, 20, 80);
    doc.text("─────────────────────────", 20, 87);
    doc.text("¡Gracias por usar Pokémon Bank!", 20, 97);

    doc.save(`comprobante_${Date.now()}.pdf`);
}

// Actualizar gráfico
function updateChart() {
    const transactions = JSON.parse(localStorage.getItem('transactions')) || [];
    const counts = { Depósito: 0, Retiro: 0, 'Pago servicio': 0 };

    transactions.forEach(trans => {
        if (trans.type === 'Depósito') counts['Depósito']++;
        else if (trans.type === 'Retiro') counts['Retiro']++;
        else if (trans.type === 'Pago servicio') counts['Pago servicio']++;
    });

    const ctx = document.getElementById('transactionsChart').getContext('2d');

    if (window.myChart) {
        window.myChart.destroy();
    }

    window.myChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Depósitos', 'Retiros', 'Pagos'],
            datasets: [{
                label: 'Cantidad de transacciones',
                data: [counts['Depósito'], counts['Retiro'], counts['Pago servicio']],
                backgroundColor: ['#36a2eb', '#ff6384', '#ffce56'],
                borderColor: ['#1e6f9f', '#cc2233', '#cc9900'],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });
}

// Validar monto (positivo y número)
function validateAmount(amount) {
    if (!amount || isNaN(amount) || amount <= 0) {
        swal("Error", "Por favor, ingrese un monto válido mayor a cero", "error");
        return false;
    }
    return true;
}

// ============================================
// FUNCIONES DE LAS ACCIONES
// ============================================

// Depositar
function deposit() {
    swal({
        title: "Depositar dinero",
        text: "Ingrese el monto a depositar:",
        content: {
            element: "input",
            attributes: {
                placeholder: "Ej: 100",
                type: "number",
                step: "0.01",
                min: "0.01"
            }
        },
        buttons: ["Cancelar", "Depositar"],
    }).then((amount) => {
        if (amount && validateAmount(parseFloat(amount))) {
            const amountNum = parseFloat(amount);
            const currentBalance = getCurrentBalance();
            const newBalance = currentBalance + amountNum;

            updateBalance(newBalance);
            addTransaction('Depósito', amountNum);
            generatePDF('Depósito', amountNum);

            swal("¡Depósito exitoso!", `Se depositaron $${amountNum.toFixed(2)}. Nuevo saldo: $${newBalance.toFixed(2)}`, "success");
        }
    });
}

// Retirar
function withdraw() {
    swal({
        title: "Retirar dinero",
        text: "Ingrese el monto a retirar:",
        content: {
            element: "input",
            attributes: {
                placeholder: "Ej: 50",
                type: "number",
                step: "0.01",
                min: "0.01"
            }
        },
        buttons: ["Cancelar", "Retirar"],
    }).then((amount) => {
        if (amount && validateAmount(parseFloat(amount))) {
            const amountNum = parseFloat(amount);
            const currentBalance = getCurrentBalance();

            if (amountNum > currentBalance) {
                swal("Saldo insuficiente", `No tiene suficiente saldo. Su saldo actual es $${currentBalance.toFixed(2)}`, "error");
                return;
            }

            const newBalance = currentBalance - amountNum;
            updateBalance(newBalance);
            addTransaction('Retiro', amountNum);
            generatePDF('Retiro', amountNum);

            swal("¡Retiro exitoso!", `Se retiraron $${amountNum.toFixed(2)}. Nuevo saldo: $${newBalance.toFixed(2)}`, "success");
        }
    });
}

// Consultar saldo
function checkBalance() {
    const balance = getCurrentBalance();
    swal("Saldo actual", `Su saldo actual es: $${balance.toFixed(2)}`, "info");
}
// Pagar servicios
function payServices() {
    swal({
        title: "Pagar servicio",
        text: "Seleccione el servicio a pagar:",
        buttons: {
            electricidad: "Energía eléctrica",
            internet: "Internet",
            telefonia: "Telefonía",
            agua: "Agua potable",
            cancel: "Cancelar"
        },
    }).then((service) => {
        if (service && service !== 'cancel') {
            let serviceName = '';
            switch (service) {
                case 'electricidad':
                    serviceName = 'Energía eléctrica';
                    break;
                case 'internet':
                    serviceName = 'Internet';
                    break;
                case 'telefonia':
                    serviceName = 'Telefonía';
                    break;
                case 'agua':
                    serviceName = 'Agua potable';
                    break;
                default:
                    return;
            }

            swal({
                title: `Pagar ${serviceName}`,
                text: "Ingrese el monto a pagar:",
                content: {
                    element: "input",
                    attributes: {
                        placeholder: "Ej: 50",
                        type: "number",
                        step: "0.01",
                        min: "0.01"
                    }
                },
                buttons: ["Cancelar", "Pagar"],
            }).then((amount) => {
                if (amount && validateAmount(parseFloat(amount))) {
                    const amountNum = parseFloat(amount);
                    const currentBalance = getCurrentBalance();

                    if (amountNum > currentBalance) {
                        swal("Saldo insuficiente", `No tiene suficiente saldo. Su saldo actual es $${currentBalance.toFixed(2)}`, "error");
                        return;
                    }

                    const newBalance = currentBalance - amountNum;
                    updateBalance(newBalance);
                    addTransaction('Pago servicio', amountNum);
                    generatePDF(`Pago de ${serviceName}`, amountNum);

                    swal("¡Pago realizado!", `Se pagaron $${amountNum.toFixed(2)} de ${serviceName}. Nuevo saldo: $${newBalance.toFixed(2)}`, "success");
                }
            });
        }
    });
}

// Cerrar sesión
function logout() {
    sessionStorage.removeItem('loggedIn');
    window.location.href = 'index.html';
}

// ============================================
// INICIALIZACIÓN
// ============================================

document.addEventListener('DOMContentLoaded', function () {
    initializeStorage();
    document.getElementById('userName').innerText = userData.name;
    document.getElementById('accountNumber').innerText = userData.account;
    document.getElementById('balance').innerText = getCurrentBalance().toFixed(2);

    updateHistoryTable();
    updateChart();

    document.getElementById('depositBtn').addEventListener('click', deposit);
    document.getElementById('withdrawBtn').addEventListener('click', withdraw);
    document.getElementById('balanceBtn').addEventListener('click', checkBalance);
    document.getElementById('servicesBtn').addEventListener('click', payServices);
    document.getElementById('logoutBtn').addEventListener('click', logout);
});