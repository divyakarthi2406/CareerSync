const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '');

async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error('Cannot reach CareerSync API. Check the backend connection and VITE_API_URL.');
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(payload?.message || `Request failed with status ${response.status}.`);
  }

  return payload;
}

function toQueryString(filters = {}) {
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(filters)) {
    if (typeof value === 'string' && value.trim()) {
      query.set(key, value.trim());
    }
  }

  const serialized = query.toString();
  return serialized ? `?${serialized}` : '';
}

export const taskApi = {
  async list(filters) {
    const { tasks } = await request(`/tasks${toQueryString(filters)}`);
    return tasks;
  },
  async get(id) {
    const { task } = await request(`/tasks/${encodeURIComponent(id)}`);
    return task;
  },
  async create(task) {
    const { task: created } = await request('/tasks', {
      method: 'POST',
      body: JSON.stringify(task),
    });
    return created;
  },
  async update(id, task) {
    const { task: updated } = await request(`/tasks/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(task),
    });
    return updated;
  },
  async remove(id) {
    return request(`/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
  async stats() {
    return request('/stats');
  },
};

export const categoryApi = {
  async list() {
    const { categories } = await request('/categories');
    return categories;
  },
  async create(category) {
    const { category: created } = await request('/categories', {
      method: 'POST',
      body: JSON.stringify(category),
    });
    return created;
  },
  async update(id, category) {
    const { category: updated } = await request(`/categories/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(category),
    });
    return updated;
  },
  async remove(id) {
    return request(`/categories/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};

export { API_BASE_URL };
