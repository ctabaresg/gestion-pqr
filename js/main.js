// APLICACIÓN PRINCIPAL

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
    console.log('Aplicación iniciada');
    cargarCasos();
    generarReportes();
    cargarAuditoria();

    // Evento del formulario
    document.getElementById('formPQR').addEventListener('submit', guardarCaso);
});

// NAVEGACIÓN DE PÁGINAS
function mostrarPagina(pagina) {
    // Ocultar todas las páginas
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

    // Mostrar página seleccionada
    document.getElementById(pagina).classList.add('active');

    // Actualizar botones de navegación
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    // Recargar datos según la página
    if (pagina === 'casos') {
        cargarCasos();
    } else if (pagina === 'reportes') {
        generarReportes();
    } else if (pagina === 'auditoria') {
        cargarAuditoria();
    }
}

// FORMULARIO - CASOS
function guardarCaso(e) {
    e.preventDefault();

    limpiarMensaje('mensajeForm');

    const formData = new FormData(document.getElementById('formPQR'));
    const datos = {
        tipo_solicitud: formData.get('tipo_solicitud'),
        medio_recepcion: formData.get('medio_recepcion'),
        cobertura_pqr: formData.get('cobertura_pqr'),
        numero_reclamo_atr: formData.get('numero_reclamo_atr'),
        tipo_documento_cliente: formData.get('tipo_documento_cliente'),
        numero_documento: formData.get('numero_documento'),
        numero_salesforce: formData.get('numero_salesforce'),
        fecha_vencimiento: formData.get('fecha_vencimiento'),
        probabilidad_tutela: formData.get('probabilidad_tutela') === 'Si',
        requiere_caratula_poliza: formData.get('requiere_caratula_poliza') === 'Si',
        comentarios: formData.get('comentarios'),
        id_usuario_ajustador: 1 // Por ahora hardcodeado
    };

    // Validaciones
    if (!datos.numero_salesforce || !datos.numero_documento || !datos.fecha_vencimiento) {
        mostrarMensaje('mensajeForm', 'Por favor completa los campos requeridos', 'error');
        return;
    }

    if (datos.numero_reclamo_atr && datos.numero_reclamo_atr.length > 13) {
        mostrarMensaje('mensajeForm', 'El número de reclamo no puede exceder 13 caracteres', 'error');
        return;
    }

    if (datos.numero_documento.length > 20) {
        mostrarMensaje('mensajeForm', 'El número de documento no puede exceder 20 caracteres', 'error');
        return;
    }

    if (datos.numero_salesforce.length > 14) {
        mostrarMensaje('mensajeForm', 'El número de SalesForce no puede exceder 14 caracteres', 'error');
        return;
    }

    // Enviar
    casoAPI.crear(datos)
        .then(respuesta => {
            mostrarMensaje('mensajeForm', 'Caso ingresado correctamente', 'success');

            // Mostrar modal
            abrirModal(respuesta.data);

            // Limpiar formulario
            limpiarFormulario();

            // Recargar casos
            setTimeout(() => cargarCasos(), 1000);
        })
        .catch(error => manejarError(error, 'mensajeForm'));
}

function limpiarFormulario() {
    document.getElementById('formPQR').reset();
}

// CASOS - LISTAR
function cargarCasos(pagina = 1) {
    const params = {
        page: pagina,
        limit: CONFIG.PAGE_SIZE,
        estado: document.getElementById('filtroEstado')?.value || '',
        cobertura_pqr: document.getElementById('filtroCobertura')?.value || ''
    };

    casoAPI.listar(params)
        .then(respuesta => {
            casosActuales = respuesta.data;
            paginaActual = pagina;
            renderizarTablaCasos(respuesta.data);
            renderizarPaginacion(respuesta.pagination);
        })
        .catch(error => {
            console.error('Error cargando casos:', error);
            const tbody = document.getElementById('tablaCasosBody');
            if (tbody) {
                tbody.innerHTML = '<tr><td colspan="8" class="texto-centro">Error al cargar casos</td></tr>';
            }
        });
}

function renderizarTablaCasos(casos) {
    const tbody = document.getElementById('tablaCasosBody');

    if (casos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="texto-centro">No hay casos registrados</td></tr>';
        return;
    }

    tbody.innerHTML = casos.map(caso => `
        <tr>
            <td><strong>${caso.numero_reclamo_atr}</strong></td>
            <td>${caso.tipo_solicitud}</td>
            <td>${caso.numero_documento}</td>
            <td>${caso.cobertura_pqr}</td>
            <td><span class="badge badge-${caso.estado.toLowerCase().replace(' ', '-')}">${caso.estado}</span></td>
            <td>${formatearFecha(caso.fecha_ingreso)}</td>
            <td>${formatearFecha(caso.fecha_vencimiento)}</td>
            <td>
                <button onclick="verDetalles(${caso.id_caso})" class="btn-primary" style="padding: 0.4rem 0.8rem; font-size: 0.85rem;">Ver</button>
            </td>
        </tr>
    `).join('');
}

function renderizarPaginacion(pagination) {
    const container = document.getElementById('paginacion');

    let html = '';

    // Botón anterior
    if (pagination.page > 1) {
        html += `<button onclick="cargarCasos(${pagination.page - 1})">← Anterior</button>`;
    }

    // Números de página
    const inicio = Math.max(1, pagination.page - 2);
    const fin = Math.min(pagination.totalPages, pagination.page + 2);

    if (inicio > 1) {
        html += `<button onclick="cargarCasos(1)">1</button>`;
        if (inicio > 2) html += `<span>...</span>`;
    }

    for (let i = inicio; i <= fin; i++) {
        html += `<button onclick="cargarCasos(${i})" class="${i === pagination.page ? 'active' : ''}">${i}</button>`;
    }

    if (fin < pagination.totalPages) {
        if (fin < pagination.totalPages - 1) html += `<span>...</span>`;
        html += `<button onclick="cargarCasos(${pagination.totalPages})">${pagination.totalPages}</button>`;
    }

    // Botón siguiente
    if (pagination.page < pagination.totalPages) {
        html += `<button onclick="cargarCasos(${pagination.page + 1})">Siguiente →</button>`;
    }

    container.innerHTML = html;
}

function buscarCasos() {
    cargarCasos(1);
}

function verDetalles(idCaso) {
    const caso = casosActuales.find(c => c.id_caso === idCaso);
    if (caso) {
        const detalles = `
            <p><strong>Número Reclamo:</strong> ${caso.numero_reclamo_atr}</p>
            <p><strong>Tipo:</strong> ${caso.tipo_solicitud}</p>
            <p><strong>Documento Cliente:</strong> ${caso.numero_documento}</p>
            <p><strong>Cobertura:</strong> ${caso.cobertura_pqr}</p>
            <p><strong>Estado:</strong> ${caso.estado}</p>
            <p><strong>Fecha Ingreso:</strong> ${formatearFecha(caso.fecha_ingreso)}</p>
            <p><strong>Vencimiento:</strong> ${formatearFecha(caso.fecha_vencimiento)}</p>
            <p><strong>Comentarios:</strong> ${caso.comentarios || 'Sin comentarios'}</p>
        `;
        abrirModalDetalles('Detalles del Caso', detalles);
    }
}

// REPORTES
function generarReportes() {
    reporteAPI.metricas()
        .then(respuesta => {
            document.getElementById('totalCasos').textContent = respuesta.data.totalCasos;
            document.getElementById('casosHoy').textContent = respuesta.data.casosHoy;
            document.getElementById('casosIngresados').textContent = respuesta.data.porEstado.ingresados;
            document.getElementById('casosAsignados').textContent = respuesta.data.porEstado.asignados;
            document.getElementById('casosEnProceso').textContent = respuesta.data.porEstado.enProceso;
            document.getElementById('casosCerrados').textContent = respuesta.data.porEstado.cerrados;

            // Cargar reportes por tipo
            cargarReportes();
        })
        .catch(error => console.error('Error en métricas:', error));
}

function cargarReportes() {
    const fechaInicio = document.getElementById('fechaInicio')?.value;
    const fechaFin = document.getElementById('fechaFin')?.value;

    const params = {
        fechaInicio,
        fechaFin
    };

    Promise.all([
        reporteAPI.casosPorTipo(params),
        reporteAPI.casosPorEstado(params),
        reporteAPI.casosPorCobertura(params)
    ])
        .then(([reporteTipo, reporteEstado, reporteCobertura]) => {
            let html = '';

            // Reporte por Tipo
            html += `
                <div class="reporte-card">
                    <h4>Casos por Tipo de Solicitud</h4>
                    ${reporteTipo.data.map(item => `
                        <div class="reporte-item">
                            <span>${item.tipo_solicitud || 'N/A'}</span>
                            <strong>${item.total}</strong>
                        </div>
                    `).join('')}
                </div>
            `;

            // Reporte por Estado
            html += `
                <div class="reporte-card">
                    <h4>Casos por Estado</h4>
                    ${reporteEstado.data.map(item => `
                        <div class="reporte-item">
                            <span>${item.estado || 'N/A'}</span>
                            <strong>${item.total}</strong>
                        </div>
                    `).join('')}
                </div>
            `;

            // Reporte por Cobertura
            html += `
                <div class="reporte-card">
                    <h4>Top 5 Coberturas</h4>
                    ${reporteCobertura.data.slice(0, 5).map(item => `
                        <div class="reporte-item">
                            <span>${item.cobertura_pqr || 'N/A'}</span>
                            <strong>${item.total}</strong>
                        </div>
                    `).join('')}
                </div>
            `;

            document.getElementById('contenedorReportes').innerHTML = html;
        })
        .catch(error => console.error('Error cargando reportes:', error));
}

// AUDITORÍA
function cargarAuditoria(pagina = 1) {
    const params = {
        page: pagina,
        limit: CONFIG.PAGE_SIZE,
        tabla_afectada: document.getElementById('filtroTabla')?.value || ''
    };

    auditoriaAPI.listar(params)
        .then(respuesta => {
            auditoriaActual = respuesta.data;
            auditoriaPaginaActual = pagina;
            renderizarTablaAuditoria(respuesta.data);
            renderizarPaginacionAuditoria(respuesta.pagination);
        })
        .catch(error => console.error('Error cargando auditoría:', error));
}

function renderizarTablaAuditoria(auditorias) {
    const tbody = document.getElementById('tablaAuditoriaBody');

    if (auditorias.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="texto-centro">No hay registros de auditoría</td></tr>';
        return;
    }

    tbody.innerHTML = auditorias.map(registro => `
        <tr>
            <td>${registro.usuario?.nombre || 'Sistema'}</td>
            <td>${registro.tabla_afectada}</td>
            <td><span class="badge">${registro.tipo_accion}</span></td>
            <td>${formatearFecha(registro.fecha_cambio)}</td>
            <td>
                <button onclick="verDetallesAuditoria(${registro.id_auditoria})" class="btn-primary" style="padding: 0.4rem 0.8rem; font-size: 0.85rem;">Ver</button>
            </td>
        </tr>
    `).join('');
}

function renderizarPaginacionAuditoria(pagination) {
    const container = document.getElementById('paginacionAuditoria');

    let html = '';

    if (pagination.page > 1) {
        html += `<button onclick="cargarAuditoria(${pagination.page - 1})">← Anterior</button>`;
    }

    const inicio = Math.max(1, pagination.page - 2);
    const fin = Math.min(pagination.totalPages, pagination.page + 2);

    if (inicio > 1) {
        html += `<button onclick="cargarAuditoria(1)">1</button>`;
        if (inicio > 2) html += `<span>...</span>`;
    }

    for (let i = inicio; i <= fin; i++) {
        html += `<button onclick="cargarAuditoria(${i})" class="${i === pagination.page ? 'active' : ''}">${i}</button>`;
    }

    if (fin < pagination.totalPages) {
        if (fin < pagination.totalPages - 1) html += `<span>...</span>`;
        html += `<button onclick="cargarAuditoria(${pagination.totalPages})">${pagination.totalPages}</button>`;
    }

    if (pagination.page < pagination.totalPages) {
        html += `<button onclick="cargarAuditoria(${pagination.page + 1})">Siguiente →</button>`;
    }

    container.innerHTML = html;
}

function verDetallesAuditoria(idAuditoria) {
    const registro = auditoriaActual.find(a => a.id_auditoria === idAuditoria);
    if (registro) {
        const detalles = `
            <p><strong>Usuario:</strong> ${registro.usuario?.nombre || 'Sistema'}</p>
            <p><strong>Tabla:</strong> ${registro.tabla_afectada}</p>
            <p><strong>Acción:</strong> ${registro.tipo_accion}</p>
            <p><strong>Fecha:</strong> ${formatearFecha(registro.fecha_cambio)}</p>
            ${registro.datos_anterior ? `<p><strong>Antes:</strong> <pre>${JSON.stringify(registro.datos_anterior, null, 2)}</pre></p>` : ''}
            ${registro.datos_nuevo ? `<p><strong>Después:</strong> <pre>${JSON.stringify(registro.datos_nuevo, null, 2)}</pre></p>` : ''}
        `;
        abrirModalDetalles('Detalles de Auditoría', detalles);
    }
}

// MODALES
function abrirModal(caso) {
    const modal = document.getElementById('modal');
    const titulo = document.getElementById('modalTitulo');
    const body = document.getElementById('modalBody');

    titulo.textContent = '✓ Caso Ingresado Exitosamente';
    body.innerHTML = `
        <p><strong>Número de Reclamo:</strong> ${caso.numero_reclamo_atr}</p>
        <p><strong>Tipo:</strong> ${caso.tipo_solicitud}</p>
        <p><strong>Estado:</strong> ${caso.estado}</p>
        <p><strong>Documento Cliente:</strong> ${caso.numero_documento}</p>
        <p><strong>Cobertura:</strong> ${caso.cobertura_pqr}</p>
    `;

    modal.classList.add('show');
}

function abrirModalDetalles(titulo, contenido) {
    const modal = document.getElementById('modal');
    document.getElementById('modalTitulo').textContent = titulo;
    document.getElementById('modalBody').innerHTML = contenido;
    modal.classList.add('show');
}

function cerrarModal() {
    document.getElementById('modal').classList.remove('show');
}

function irAlDashboard() {
    cerrarModal();
    mostrarPagina('casos');
}

// UTILIDADES
function formatearFecha(fecha) {
    if (!fecha) return '-';
    return new Date(fecha).toLocaleDateString('es-CO');
}

window.onclick = function (event) {
    const modal = document.getElementById('modal');
    if (event.target === modal) {
        cerrarModal();
    }
}
