import axios from "axios";
import type {CommercialTerms, CustomerContactInput, CustomerInput, RateOwner} from "@/lib/customers";
import type {DocumentOwner, DocumentScope} from "@/lib/documents";
import type {VehicleInput} from "@/lib/vehicles";
import type {CatalogKind, WorkerInput} from "@/lib/workers";

export type ListParams = {page?: number; limit?: number; search?: string; [filter: string]: unknown};

const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {"Content-Type": "application/json"},
});

// --- Token management ---
let authToken: string | null = localStorage.getItem("authToken");
let refreshToken: string | null = localStorage.getItem("refreshToken");

export function setTokens(auth: string, refresh: string) {
  authToken = auth;
  refreshToken = refresh;
  localStorage.setItem("authToken", auth);
  localStorage.setItem("refreshToken", refresh);
}

export function clearTokens() {
  authToken = null;
  refreshToken = null;
  localStorage.removeItem("authToken");
  localStorage.removeItem("refreshToken");
}

export function getAuthToken() {
  return authToken;
}

export function getRefreshToken() {
  return refreshToken;
}

// --- Axios interceptors ---

// Attach auth token to requests
api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-refresh on 401
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach((p) => {
    if (error) {
      p.reject(error);
    } else {
      p.resolve(token!);
    }
  });
  failedQueue = [];
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      // If it's a login/refresh request, don't retry
      if (
        originalRequest.url?.includes("/auth/login") ||
        originalRequest.url?.includes("/auth/refresh")
      ) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: (token: string) => {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              resolve(api(originalRequest));
            },
            reject,
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const currentRefreshToken = getRefreshToken();
      if (!currentRefreshToken) {
        clearTokens();
        window.location.href = "/login";
        return Promise.reject(error);
      }

      try {
        const res = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refreshToken: currentRefreshToken,
        });
        const newAuthToken = res.data.authToken;
        setTokens(newAuthToken, currentRefreshToken);
        processQueue(null, newAuthToken);
        originalRequest.headers.Authorization = `Bearer ${newAuthToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        clearTokens();
        window.location.href = "/login";
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

// --- Auth API ---
export const authApi = {
  login: (data: {email: string; password: string}) =>
    axios
      .post(`${API_BASE_URL}/auth/login`, data)
      .then((r) => r.data),
  refresh: (refreshTokenValue: string) =>
    axios
      .post(`${API_BASE_URL}/auth/refresh`, {refreshToken: refreshTokenValue})
      .then((r) => r.data),
  logout: () => api.post("/auth/logout").then((r) => r.data),
  me: () => api.get("/auth/me").then((r) => r.data),
  forgotPassword: (email: string) =>
    axios
      .post(`${API_BASE_URL}/auth/forgot-password`, {email})
      .then((r) => r.data),
  resetPassword: (token: string, password: string) =>
    axios
      .post(`${API_BASE_URL}/auth/reset-password`, {token, password})
      .then((r) => r.data),
};

// Customers
export const customersApi = {
  getAll: (params?: ListParams) => api.get("/customers", {params}).then((r) => r.data),
  getById: (id: string) => api.get(`/customers/${id}`).then((r) => r.data),
  create: (data: Partial<CustomerInput>) => api.post("/customers", data).then((r) => r.data),
  update: (id: string, data: Partial<CustomerInput> & {active?: boolean}) =>
    api.put(`/customers/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/customers/${id}`).then((r) => r.data),
  createContact: (id: string, data: CustomerContactInput) =>
    api.post(`/customers/${id}/contacts`, data).then((r) => r.data),
  updateContact: (id: string, contactId: string, data: CustomerContactInput) =>
    api.put(`/customers/${id}/contacts/${contactId}`, data).then((r) => r.data),
  deleteContact: (id: string, contactId: string) =>
    api.delete(`/customers/${id}/contacts/${contactId}`).then((r) => r.data),
};

/** Condiciones de un cliente o de una obra, según `path`. */
export const termsApi = {
  get: (path: string) => api.get(`${path}/terms`).then((r) => r.data),
  save: (path: string, data: CommercialTerms) =>
    api.put(`${path}/terms`, data).then((r) => r.data),
};

export const ratesApi = {
  getAll: (params: RateOwner) => api.get("/rates", {params}).then((r) => r.data),
  create: (data: unknown) => api.post("/rates", data).then((r) => r.data),
  update: (id: string, data: unknown) => api.put(`/rates/${id}`, data).then((r) => r.data),
  changePrice: (id: string, data: {price: number; validFrom: string}) =>
    api.post(`/rates/${id}/price`, data).then((r) => r.data),
  suggest: (data: unknown) => api.post("/rates/suggest", data).then((r) => r.data),
};

// Projects
export const projectsApi = {
  getAll: (params?: {page?: number; limit?: number; search?: string}) =>
    api.get("/projects", {params}).then((r) => r.data),
  getById: (id: string) => api.get(`/projects/${id}`).then((r) => r.data),
  create: (data: {name: string; customerId: string}) =>
    api.post("/projects", data).then((r) => r.data),
  update: (id: string, data: Partial<{name: string; customerId: string}>) =>
    api.put(`/projects/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/projects/${id}`).then((r) => r.data),
  setContacts: (id: string, contactIds: string[]) =>
    api.put(`/projects/${id}/contacts`, {contactIds}).then((r) => r.data),
  getBillingCheck: (id: string) =>
    api.get(`/projects/${id}/billing-check`).then((r) => r.data),
  getLabor: (id: string) => api.get(`/projects/${id}/labor`).then((r) => r.data),
};

// Materials
export const materialsApi = {
  getAll: (params?: {page?: number; limit?: number; search?: string}) =>
    api.get("/materials", {params}).then((r) => r.data),
  getById: (id: string) => api.get(`/materials/${id}`).then((r) => r.data),
  create: (data: {name: string}) =>
    api.post("/materials", data).then((r) => r.data),
  update: (id: string, data: {name: string}) =>
    api.put(`/materials/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/materials/${id}`).then((r) => r.data),
};

// Services
export const servicesApi = {
  getAll: (params?: {page?: number; limit?: number; search?: string}) =>
    api.get("/services", {params}).then((r) => r.data),
  getById: (id: string) => api.get(`/services/${id}`).then((r) => r.data),
  create: (data: {name: string}) =>
    api.post("/services", data).then((r) => r.data),
  update: (id: string, data: {name: string}) =>
    api.put(`/services/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/services/${id}`).then((r) => r.data),
};

// Vehicles
export const vehiclesApi = {
  getAll: (params?: {page?: number; limit?: number; search?: string}) =>
    api.get("/vehicles", {params}).then((r) => r.data),
  getById: (id: string) => api.get(`/vehicles/${id}`).then((r) => r.data),
  create: (data: VehicleInput) => api.post("/vehicles", data).then((r) => r.data),
  update: (id: string, data: Partial<VehicleInput>) =>
    api.put(`/vehicles/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/vehicles/${id}`).then((r) => r.data),
};

// Vehicle maintenances (ficha de mantenimiento)
export type VehicleMaintenanceInput = {
  date: string;
  reading: number | null;
  performedBy: string | null;
  notes: string | null;
};

export const vehicleMaintenancesApi = {
  getByVehicle: (vehicleId: string) =>
    api.get("/vehicle-maintenances", {params: {vehicleId}}).then((r) => r.data),
  create: (data: VehicleMaintenanceInput & {vehicleId: string}) =>
    api.post("/vehicle-maintenances", data).then((r) => r.data),
  update: (id: string, data: VehicleMaintenanceInput) =>
    api.put(`/vehicle-maintenances/${id}`, data).then((r) => r.data),
  delete: (id: string) =>
    api.delete(`/vehicle-maintenances/${id}`).then((r) => r.data),
};

// Workers
export const workersApi = {
  getAll: (params?: ListParams) => api.get("/workers", {params}).then((r) => r.data),
  getById: (id: string) => api.get(`/workers/${id}`).then((r) => r.data),
  create: (data: WorkerInput) => api.post("/workers", data).then((r) => r.data),
  update: (id: string, data: Partial<WorkerInput>) =>
    api.put(`/workers/${id}`, data).then((r) => r.data),
  setStatus: (id: string, data: {active: boolean; date: string}) =>
    api.post(`/workers/${id}/status`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/workers/${id}`).then((r) => r.data),
  getHistory: (id: string, params: {from?: string; to?: string; projectId?: string}) =>
    api.get(`/workers/${id}/history`, {params}).then((r) => r.data),
  getYear: (id: string, year: number) =>
    api.get(`/workers/${id}/absences`, {params: {year}}).then((r) => r.data),
  setAllowance: (id: string, data: {year: number; days: number}) =>
    api.put(`/workers/${id}/absences/allowance`, data).then((r) => r.data),
  createAbsence: (id: string, data: unknown) =>
    api.post(`/workers/${id}/absences`, data).then((r) => r.data),
  updateAbsence: (id: string, absenceId: string, data: unknown) =>
    api.put(`/workers/${id}/absences/${absenceId}`, data).then((r) => r.data),
  deleteAbsence: (id: string, absenceId: string) =>
    api.delete(`/workers/${id}/absences/${absenceId}`).then((r) => r.data),
  getCosts: (id: string) => api.get(`/workers/${id}/costs`).then((r) => r.data),
  getLabor: (id: string, year: number) =>
    api.get(`/workers/${id}/costs/summary`, {params: {year}}).then((r) => r.data),
  createCost: (id: string, data: unknown) =>
    api.post(`/workers/${id}/costs`, data).then((r) => r.data),
  updateCost: (id: string, costId: string, data: unknown) =>
    api.put(`/workers/${id}/costs/${costId}`, data).then((r) => r.data),
  deleteCost: (id: string, costId: string) =>
    api.delete(`/workers/${id}/costs/${costId}`).then((r) => r.data),
};

// Listas ampliables (funciones, categorías, tipos de contrato)
export const catalogApi = {
  getAll: (kind: CatalogKind) => api.get("/catalog", {params: {kind}}).then((r) => r.data),
  create: (data: {kind: CatalogKind; name: string}) =>
    api.post("/catalog", data).then((r) => r.data),
  update: (id: string, name: string) =>
    api.put(`/catalog/${id}`, {name}).then((r) => r.data),
  delete: (id: string) => api.delete(`/catalog/${id}`).then((r) => r.data),
};

// Documentación de operarios y clientes
function toFormData(fields: Record<string, string | null | undefined>, file: File) {
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value) body.append(key, value);
  }
  body.append("file", file);
  return body;
}

// Sin este header, axios enviaría JSON y el navegador no pondría el boundary.
const multipart = {headers: {"Content-Type": null}};

export const documentsApi = {
  getTypes: (scope: DocumentScope) =>
    api.get("/documents/types", {params: {scope}}).then((r) => r.data),
  createType: (data: unknown) => api.post("/documents/types", data).then((r) => r.data),
  updateType: (id: string, data: unknown) =>
    api.put(`/documents/types/${id}`, data).then((r) => r.data),
  deleteType: (id: string) => api.delete(`/documents/types/${id}`).then((r) => r.data),
  getAll: (owner: DocumentOwner) =>
    api.get("/documents", {params: owner}).then((r) => r.data),
  getAlerts: () => api.get("/documents/alerts").then((r) => r.data),
  create: (fields: Record<string, string | null | undefined>, file: File) =>
    api.post("/documents", toFormData(fields, file), multipart).then((r) => r.data),
  addVersion: (id: string, fields: Record<string, string | null | undefined>, file: File) =>
    api
      .post(`/documents/${id}/versions`, toFormData(fields, file), multipart)
      .then((r) => r.data),
  update: (id: string, data: unknown) => api.put(`/documents/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/documents/${id}`).then((r) => r.data),
  setNotApplicable: (data: DocumentOwner & {typeId: string; notApplicable: boolean}) =>
    api.put("/documents/not-applicable", data).then((r) => r.data),
  getFile: (versionId: string) =>
    api
      .get(`/documents/versions/${versionId}/file`, {responseType: "blob"})
      .then((r) => r.data as Blob),
  getDeliveries: (projectId: string) =>
    api.get("/documents/deliveries", {params: {projectId}}).then((r) => r.data),
  deliver: (data: unknown) => api.post("/documents/deliveries", data).then((r) => r.data),
  deleteDelivery: (id: string) =>
    api.delete(`/documents/deliveries/${id}`).then((r) => r.data),
  zip: (data: unknown) =>
    api.post("/documents/zip", data, {responseType: "blob"}).then((r) => r.data as Blob),
};

// Suppliers
export const suppliersApi = {
  getAll: (params?: {page?: number; limit?: number; search?: string}) =>
    api.get("/suppliers", {params}).then((r) => r.data),
  getById: (id: string) => api.get(`/suppliers/${id}`).then((r) => r.data),
  create: (data: {commercialName: string; legalName: string; cif: string}) =>
    api.post("/suppliers", data).then((r) => r.data),
  update: (
    id: string,
    data: Partial<{commercialName: string; legalName: string; cif: string}>,
  ) => api.put(`/suppliers/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/suppliers/${id}`).then((r) => r.data),
};

// Delivery Notes
export const internalPartsApi = {
  getAll: (params?: Record<string, string>) =>
    api.get("/internal-parts", {params}).then((r) => r.data),
  getById: (id: string) => api.get(`/internal-parts/${id}`).then((r) => r.data),
  create: (data: unknown) => api.post("/internal-parts", data).then((r) => r.data),
  update: (id: string, data: unknown) =>
    api.put(`/internal-parts/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/internal-parts/${id}`).then((r) => r.data),
};

export const proformasApi = {
  getAll: (params?: Record<string, string>) =>
    api.get("/proformas", {params}).then((r) => r.data),
  getById: (id: string) => api.get(`/proformas/${id}`).then((r) => r.data),
  preview: (data: unknown) => api.post("/proformas/preview", data).then((r) => r.data),
  create: (data: unknown) => api.post("/proformas", data).then((r) => r.data),
  update: (id: string, data: unknown) =>
    api.put(`/proformas/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/proformas/${id}`).then((r) => r.data),
  download: (id: string) =>
    api
      .get(`/proformas/${id}/pdf`, {responseType: "blob"})
      .then((r) => r.data as Blob),
};

export const purchaseNotesApi = {
  getAll: () => api.get("/purchase-notes").then((r) => r.data),
  getById: (id: string) => api.get(`/purchase-notes/${id}`).then((r) => r.data),
  update: (id: string, data: unknown) =>
    api.put(`/purchase-notes/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/purchase-notes/${id}`).then((r) => r.data),
};

export const deliveryNotesApi = {
  getAll: (params?: Record<string, string>) =>
    api.get("/delivery-notes", {params}).then((r) => r.data),
  getById: (id: string) =>
    api.get(`/delivery-notes/${id}`).then((r) => r.data),
  create: (data: unknown) =>
    api.post("/delivery-notes", data).then((r) => r.data),
  update: (id: string, data: unknown) =>
    api.put(`/delivery-notes/${id}`, data).then((r) => r.data),
  delete: (id: string) =>
    api.delete(`/delivery-notes/${id}`).then((r) => r.data),
  setPrices: (data: unknown) =>
    api.put("/delivery-notes/prices", data).then((r) => r.data),
};

export type ScanFolder = "delivery-notes" | "purchase-notes";

export const uploadsApi = {
  create: (file: File, folder: ScanFolder) => {
    const body = new FormData();
    body.append("file", file);
    body.append("folder", folder);
    return api
      .post("/uploads", body, {
        // Sin este header, axios enviaría JSON y el navegador no pondría el boundary.
        headers: {"Content-Type": null},
      })
      .then(
        (r) =>
          r.data as {key: string; fileName: string; contentType: string},
      );
  },
  getBlob: (key: string) =>
    api
      .get(`/uploads/${key}`, {responseType: "blob"})
      .then((r) => r.data as Blob),
};

// Users
export const usersApi = {
  getAll: (params?: {page?: number; limit?: number; search?: string}) =>
    api.get("/users", {params}).then((r) => r.data),
  getById: (id: string) => api.get(`/users/${id}`).then((r) => r.data),
  create: (data: {email: string; name: string; role: "ADMIN" | "USER"}) =>
    api.post("/users", data).then((r) => r.data),
  update: (
    id: string,
    data: Partial<{email: string; name: string; role: "ADMIN" | "USER"}>,
  ) => api.put(`/users/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/users/${id}`).then((r) => r.data),
};

export default api;
