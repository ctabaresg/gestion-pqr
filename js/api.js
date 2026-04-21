// Funciones API

async function hacerFetch(url, opciones = {}) {
    const defaults = {
        headers: {
            'Content-Type': 'application/json'
        },
        timeout: CONFIG.TIMEOUT
    };

    const config = { ...defaults, ...opciones };

    try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), config.timeout);

        const response = await fetch(url, {
            ...config,
            signal: controller.signal
        });

        clearTimeout(timeout);

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || `Error ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        throw new Error(error.message);
    }
}

// CASOS - APIs que se utilizan
const casoAPI = {
    crear: (datos) => hacerFetch(`${CONFIG.API_URL}/casos`, {
        method: 'POST',
        body: JSON.stringify(datos)
    }),

    listar: (params = {}) => {
        const query = new URLSearchParams();
        if (params.page) query.append('page', params.page);
        if (params.limit) query.append('limit', params.limit);
        if (params.estado) query.append('estado', params.estado);
        if (params.cobertura_pqr) query.append('cobertura_pqr', params.cobertura_pqr);

        const url = `${CONFIG.API_URL}/casos?${query.toString()}`;
        return hacerFetch(url);
    }
};

// REPORTES - APIs que se utilizan
const reporteAPI = {
    metricas: () => hacerFetch(`${CONFIG.API_URL}/reportes/metricas`),

    casosPorTipo: (params = {}) => {
        const query = new URLSearchParams();
        if (params.fechaInicio) query.append('fechaInicio', params.fechaInicio);
        if (params.fechaFin) query.append('fechaFin', params.fechaFin);
        const url = `${CONFIG.API_URL}/reportes/tipos?${query.toString()}`;
        return hacerFetch(url);
    },

    casosPorEstado: (params = {}) => {
        const query = new URLSearchParams();
        if (params.fechaInicio) query.append('fechaInicio', params.fechaInicio);
        if (params.fechaFin) query.append('fechaFin', params.fechaFin);
        const url = `${CONFIG.API_URL}/reportes/estados?${query.toString()}`;
        return hacerFetch(url);
    },

    casosPorCobertura: (params = {}) => {
        const query = new URLSearchParams();
        if (params.fechaInicio) query.append('fechaInicio', params.fechaInicio);
        if (params.fechaFin) query.append('fechaFin', params.fechaFin);
        const url = `${CONFIG.API_URL}/reportes/coberturas?${query.toString()}`;
        return hacerFetch(url);
    }
};

// AUDITORÍA - APIs que se utilizan
const auditoriaAPI = {
    listar: (params = {}) => {
        const query = new URLSearchParams();
        if (params.page) query.append('page', params.page);
        if (params.limit) query.append('limit', params.limit);
        if (params.tabla_afectada) query.append('tabla_afectada', params.tabla_afectada);
        const url = `${CONFIG.API_URL}/auditoria?${query.toString()}`;
        return hacerFetch(url);
    }
};

// UTILIDADES
function mostrarMensaje(elemento, mensaje, tipo = 'success') {
    const msgElement = document.getElementById(elemento);
    msgElement.textContent = mensaje;
    msgElement.className = `message show ${tipo}`;
    setTimeout(() => {
        msgElement.classList.remove('show');
    }, 4000);
}

function limpiarMensaje(elemento) {
    const msgElement = document.getElementById(elemento);
    msgElement.textContent = '';
    msgElement.className = 'message';
}

function manejarError(error, elemento) {
    console.error('Error:', error);
    mostrarMensaje(elemento, error.message || 'Ocurrió un error', 'error');
}
