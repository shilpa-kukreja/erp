const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

let refreshPromise = null;

async function tryRefresh() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_URL}/api/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => { refreshPromise = null; });
  }
  return refreshPromise;
}

async function request(path, options = {}, retry = true) {
  const res = await fetch(`${API_URL}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  if (res.status === 401 && retry && !path.startsWith('/api/auth/refresh') && !path.startsWith('/api/auth/login')) {
    const ok = await tryRefresh();
    if (ok) return request(path, options, false);
  }

  let body = null;
  try { body = await res.json(); } catch {}
  if (!res.ok) {
    const err = new Error(body?.message || `Request failed: ${res.status}`);
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body;
}

export const api = {
  get: (p) => request(p, { method: 'GET' }),

  post: (p, data) =>
    request(p, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    }),

  patch: (p, data) =>
    request(p, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    }),

  // NEW: Delete request
  del: (p) =>
    request(p, { method: 'DELETE' }),
};

export const authApi = {
  status: () => api.get('/api/auth/status'),
  register: (data) => api.post('/api/auth/register', data),
  login: (data) => api.post('/api/auth/login', data),
  logout: () => api.post('/api/auth/logout'),
  me: () => api.get('/api/auth/me'),
  refresh: () => api.post('/api/auth/refresh'),
};

export const usersApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
    ).toString();
    return api.get(`/api/users${qs ? `?${qs}` : ''}`);
  },
  get: (id) => api.get(`/api/users/${id}`),
  create: (data) => api.post('/api/users', data),
  update: (id, data) => api.patch(`/api/users/${id}`, data),
  resetPassword: (id, newPassword) => api.post(`/api/users/${id}/reset-password`, { newPassword }),
};





const qsFrom = (params = {}) =>
  new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
  ).toString();

export const masterdataApi = {
  units: {
    list: (p = {}) => {
      const qs = qsFrom(p);
      return api.get(
        `/api/masterdata/units${qs ? `?${qs}` : ''}`
      );
    },
    create: (data) => api.post('/api/masterdata/units', data),
    update: (id, data) =>
      api.patch(`/api/masterdata/units/${id}`, data),
    delete: (id) => api.del(`/api/masterdata/units/${id}`),
  },

  godowns: {
    list: (p = {}) => {
      const qs = qsFrom(p);
      return api.get(
        `/api/masterdata/godowns${qs ? `?${qs}` : ''}`
      );
    },
    create: (data) => api.post('/api/masterdata/godowns', data),
    update: (id, data) =>
      api.patch(`/api/masterdata/godowns/${id}`, data),
    delete: (id) => api.del(`/api/masterdata/godowns/${id}`),
  },

  products: {
    list: (p = {}) => {
      const qs = qsFrom(p);
      return api.get(
        `/api/masterdata/products${qs ? `?${qs}` : ''}`
      );
    },
    get: (id) => api.get(`/api/masterdata/products/${id}`),
    create: (data) => api.post('/api/masterdata/products', data),
    update: (id, data) =>
      api.patch(`/api/masterdata/products/${id}`, data),
    delete: (id) => api.del(`/api/masterdata/products/${id}`),
  },

  parties: {
    list: (p = {}) => {
      const qs = qsFrom(p);
      return api.get(
        `/api/masterdata/parties${qs ? `?${qs}` : ''}`
      );
    },
    get: (id) => api.get(`/api/masterdata/parties/${id}`),
    create: (data) => api.post('/api/masterdata/parties', data),
    update: (id, data) =>
      api.patch(`/api/masterdata/parties/${id}`, data),
    delete: (id) => api.del(`/api/masterdata/parties/${id}`),

    effectivePrice: (partyId, productId) =>
      api.get(
        `/api/masterdata/parties/${partyId}/effective-price/${productId}`
      ),
  },

  seedDefaults: () =>
    api.post('/api/masterdata/seed-defaults'),
};


//#stock api

export const stockApi = {
  listBalances: (p = {}) => { const qs = qsFrom(p); return api.get(`/api/stock/balance${qs ? `?${qs}` : ''}`); },
  listLedger: (p = {}) => { const qs = qsFrom(p); return api.get(`/api/stock/ledger${qs ? `?${qs}` : ''}`); },
  listReservations: (p = {}) => { const qs = qsFrom(p); return api.get(`/api/stock/reservations${qs ? `?${qs}` : ''}`); },
  adjust: (data) => api.post('/api/stock/adjust', data),
  transfer: (data) => api.post('/api/stock/transfer', data),
  reserve: (data) => api.post('/api/stock/reserve', data),
  release: (orderId) => api.post('/api/stock/release', { orderId }),
  consume: (orderId) => api.post('/api/stock/consume', { orderId }),
};


//#purchase api

export const purchaseApi = {
  list: (p = {}) => { const qs = qsFrom(p); return api.get(`/api/purchase${qs ? `?${qs}` : ''}`); },
  get: (id) => api.get(`/api/purchase/${id}`),
  create: (data) => api.post('/api/purchase', data),
  confirm: (id) => api.post(`/api/purchase/${id}/confirm`),
};



//#production api 

export const productionApi = {
  boms: {
    list: (p = {}) => { const qs = qsFrom(p); return api.get(`/api/production/boms${qs ? `?${qs}` : ''}`); },
    get: (id) => api.get(`/api/production/boms/${id}`),
    create: (data) => api.post('/api/production/boms', data),
    update: (id, data) => api.patch(`/api/production/boms/${id}`, data),
  },
  batches: {
    list: (p = {}) => { const qs = qsFrom(p); return api.get(`/api/production/batches${qs ? `?${qs}` : ''}`); },
    get: (id) => api.get(`/api/production/batches/${id}`),
    create: (data) => api.post('/api/production/batches', data),
    complete: (id, data) => api.post(`/api/production/batches/${id}/complete`, data),
    cancel: (id) => api.post(`/api/production/batches/${id}/cancel`),
  },
}
export const supplierPaymentsApi = {
  create: (data) => api.post('/api/supplier-payments', data),
  aging: () => api.get('/api/supplier-payments/aging'),
  get: (id) => api.get(`/api/supplier-payments/${id}`),
};

export const purchaseReturnsApi = {
  create: (data) => api.post('/api/purchase-returns', data),
  list: (p = {}) => { const qs = qsFrom(p); return api.get(`/api/purchase-returns${qs ? `?${qs}` : ''}`); },
};




//#orders api 

export const ordersApi = {
  list: (p = {}) => { const qs = qsFrom(p); return api.get(`/api/orders${qs ? `?${qs}` : ''}`); },
  get: (id) => api.get(`/api/orders/${id}`),
  create: (data) => api.post('/api/orders', data),
  confirm: (id) => api.post(`/api/orders/${id}/confirm`),
  pack: (id) => api.post(`/api/orders/${id}/pack`),
  dispatch: (id) => api.post(`/api/orders/${id}/dispatch`),
  deliver: (id) => api.post(`/api/orders/${id}/deliver`),
  cancel: (id) => api.post(`/api/orders/${id}/cancel`),
};



//#invoices api 

export const invoicesApi = {
  list: (p = {}) => { const qs = qsFrom(p); return api.get(`/api/invoices${qs ? `?${qs}` : ''}`); },
  get: (id) => api.get(`/api/invoices/${id}`),
  create: (data) => api.post('/api/invoices', data),
  updateEway: (id, data) => api.patch(`/api/invoices/${id}/eway`, data),
  // Use window.open for direct downloads
  downloadPdfUrl: (id) => `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/invoices/${id}/pdf`,
};



//#payments api 
export const paymentsApi = {
  list: (p = {}) => { const qs = qsFrom(p); return api.get(`/api/payments${qs ? `?${qs}` : ''}`); },
  create: (data) => api.post('/api/payments', data),
  aging: () => api.get('/api/payments/aging'),
  partyLedger: (partyId) => api.get(`/api/payments/party/${partyId}`),
};



//#dashboard api 

export const dashboardApi = {
  getStats: () => api.get('/api/dashboard'),
};


//#reports api

export const reportsApi = {
  getProfit: () => api.get('/api/reports/profit'),
  getDealerSales: () => api.get('/api/reports/dealers'),
};



// #barcodes api
export const barcodeApi = {
  getCode128Url: (text) => `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/barcodes/code128/${encodeURIComponent(text)}`,
};


// #tally api

export const tallyApi = {
  getExportUrl: (type, from, to, format) => 
    `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/tally/${type}?from=${from}&to=${to}&format=${format}`,
};


// #shiprocket api
export const shiprocketApi = {
  createShipment: (orderId) => api.post(`/api/integrations/shiprocket/create/${orderId}`),
};





//##whatsapp api

export const whatsappApi = {
  getStatus: () => api.get('/api/integrations/whatsapp/status'),
  getLogs: () => api.get('/api/integrations/whatsapp/logs'),
};



//##email api

export const emailApi = {
  getLogs: () => api.get('/api/integrations/email/logs'),
};



//##stock audit api
export const auditApi = {
  list: () => api.get('/api/stock-audits'),
  start: (data) => api.post('/api/stock-audits', data),
  get: (id) => api.get(`/api/stock-audits/${id}`),
  updateCount: (id, data) => api.patch(`/api/stock-audits/${id}/count`, data),
  complete: (id) => api.post(`/api/stock-audits/${id}/complete`),
};


//##reorder api
export const reorderApi = {
  trigger: () => api.post('/api/reports/reorder/trigger'),
};






//##chat api

export const chatApi = {
  getContacts: () => api.get('/api/chat/contacts'),
  getMessages: (userId) => api.get(`/api/chat/messages?userId=${userId}`),
  deleteMessage: (id) => api.del(`/api/chat/messages/${id}`),
  uploadFile: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/chat/upload`, {
      method: 'POST', credentials: 'include', body: formData,
    });
    if (!res.ok) throw new Error('Upload failed');
    return res.json();
  }
};


//##ai api
export const aiApi = {
  chat: (question) => api.post('/api/ai/chat', { question }),
};




//##blinkit api

export const blinkitApi = {
  upload: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/integrations/blinkit/upload`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });
    if (!res.ok) throw new Error('Upload failed');
    return res.json();
  },
  getUploads: () => api.get('/api/integrations/blinkit/uploads'),
  deleteUpload: (uploadBatchId) => api.del(`/api/integrations/blinkit/uploads/${encodeURIComponent(uploadBatchId)}`),
  getReports: (params) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '')).toString();
    return api.get(`/api/integrations/blinkit/reports?${qs}`);
  },
  getSummary: (groupByCol, sumCol, uploadBatchId, sheetName, extra = {}) => {
    const qs = new URLSearchParams(
      Object.entries({ groupByCol, sumCol, uploadBatchId, sheetName, ...extra }).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return api.get(`/api/integrations/blinkit/summary?${qs}`);
  },
  getExportUrl: (filters) => {
    const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v !== undefined && v !== '')).toString();
    return `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/integrations/blinkit/export?${qs}`;
  },
  getDistinctValues: (uploadBatchId, sheetName, column, extra = {}) => {
    const qs = new URLSearchParams(
      Object.entries({ uploadBatchId, sheetName, column, ...extra }).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return api.get(`/api/integrations/blinkit/distinct?${qs}`);
  },
  getFacets: (uploadBatchId, sheetName, extra = {}) => {
    const qs = new URLSearchParams(
      Object.entries({ uploadBatchId, sheetName, ...extra }).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return api.get(`/api/integrations/blinkit/facets?${qs}`);
  },
};


