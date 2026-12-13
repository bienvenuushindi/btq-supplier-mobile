import {Platform} from 'react-native';
import {File as ExpoFile} from 'expo-file-system';
import type {PaginationMeta} from '@/types';
import type {PhotoAsset} from '@/components/photo-attachments';

const fallbackHost = Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1';
export const BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || `http://${fallbackHost}:3001`;
export const API_URL = `${BASE_URL}/api/v1`;

let authToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;
export const setApiToken = (token: string | null) => { authToken = token; };
export const setUnauthorizedHandler = (handler: (() => void) | null) => { unauthorizedHandler = handler; };

const errorMessage = (body: any) => {
  if (body?.error || body?.message || body?.meta?.message) return body.error || body.message || body.meta.message;
  if (Array.isArray(body?.errors)) return body.errors.join(', ');
  if (body?.errors && typeof body.errors === 'object') return Object.values(body.errors).flat().join(', ');
  return 'Something went wrong';
};

async function requestBody(path: string, options: RequestInit = {}) {
  const url = path.startsWith('http') ? path : `${API_URL}${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body instanceof FormData ? {} : {'Content-Type': 'application/json'}),
      ...(authToken ? {Authorization: authToken} : {}),
      ...options.headers,
    },
  });
  if (response.status === 204) return undefined;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) unauthorizedHandler?.();
    throw new Error(errorMessage(body));
  }
  return body;
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const body = await requestBody(path, options);
  return (body?.data ?? body) as T;
}

export async function apiCollectionRequest<T>(path: string, options: RequestInit = {}) {
  const body = await requestBody(path, options);
  return {data: (body?.data ?? []) as T[], meta: (body?.meta ?? {}) as PaginationMeta};
}

export function imageUrl(value?: string) {
  if (!value) return undefined;
  if (value.startsWith('http') || value.startsWith('data:')) return value;
  return `${BASE_URL}${value.startsWith('/') ? '' : '/'}${value}`;
}

export function productImageUrl(value?: string) {
  return imageUrl(value?.trim() || '/images/product-placeholder.png') as string;
}

export function withQuery(path: string, params: Record<string, string | number | undefined>) {
  const query = Object.entries(params).filter(([, value]) => value !== undefined && value !== '').map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`).join('&');
  return query ? `${path}${path.includes('?') ? '&' : '?'}${query}` : path;
}

export async function login(email: string, password: string) {
  const response = await fetch(`${BASE_URL}/login`, {
    method: 'POST',
    headers: {Accept: 'application/json', 'Content-Type': 'application/json'},
    body: JSON.stringify({user: {email, password}}),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(errorMessage(body));
  const token = response.headers.get('Authorization');
  if (!token) throw new Error('The server did not return an authentication token');
  return {token, user: body?.data};
}

export const endpoints = {
  categories: '/categories', category: (id: string | number) => `/categories/${id}`, categoryCatalog: '/categories/catalog', shopCategories: '/categories/shop', shopCategory: (id: string | number) => `/categories/shop/${id}`,
  currentUser: '/current_user', acceptTerms: '/current_user/accept_terms', checkAuth: '/check_auth', products: '/products', productSearch: (query: string) => withQuery('/products/search', {q: query}), product: (id: string | number) => `/products/${id}`,
  productDetail: (productId: string | number, detailId: string | number) => `/products/${productId}/product_details/${detailId}`,
  productDetailSuppliers: (detailId: string | number) => `/product_details/${detailId}/available_suppliers`,
  productMarket: '/products/market', productMarketSearch: '/products/market/search', addShopVariants: '/supplier_product_details/bulk',
  removeShopProduct: (id: string | number) => `/supplier_product_details/product/${id}`,
  removeShopVariant: (id: string | number) => `/supplier_product_details/product_detail/${id}`,
  pricing: (id: string | number) => `/product_details/${id}/price_details`,
  requisitions: '/requisitions', recentRequisitions: '/requisitions/recent', requisition: (id: string | number) => `/requisitions/${id}`,
  groupPurchases: '/group_purchases', groupPurchase: (id: string | number) => `/group_purchases/${id}`,
  suppliers: '/suppliers', supplier: (id: string | number) => `/suppliers/${id}`, supplierProducts: (id: string | number, query?: string) => withQuery(`/suppliers/${id}/products`, {q: query}), supplierSearch: (productDetailId: string | number, query: string) => withQuery(`/suppliers/search/filter/${productDetailId}`, {q: query, selling: 'true'}), productStats: '/products/stats', shelfLifeStats: '/product_details/shelf_life_stats', expiringSoon: (pageSize?: number) => withQuery('/product_details/expiring_soon', {'page[size]': pageSize}), expired: (pageSize?: number) => withQuery('/product_details/expired', {'page[size]': pageSize}),
};

async function entityFormData(entity: string, values: Record<string, string | number | boolean | undefined>, photos: (PhotoAsset | string)[] = []) {
  const body = new FormData();
  Object.entries(values).forEach(([key, value]) => { if (value !== undefined) body.append(`${entity}[${key}]`, String(value)); });
  for (const [index, photo] of photos.entries()) {
    const field = `${entity}[images][]`;
    if (typeof photo === 'string') {
      body.append(field, photo);
    } else if (Platform.OS === 'web') {
      const blob = await fetch(photo.uri).then((response) => {
        if (!response.ok) throw new Error('Could not read the selected photo');
        return response.blob();
      });
      body.append(field, blob, photo.fileName || `photo-${index + 1}.${blob.type === 'image/png' ? 'png' : 'jpg'}`);
    } else {
      // Expo's fetch FormData converter accepts Blob-like File objects with
      // bytes(), but rejects React Native's {uri, name, type} file-part shape.
      const file = new ExpoFile(photo.uri);
      body.append(field, file, photo.fileName || file.name || `photo-${index + 1}.jpg`);
    }
  }
  return body;
}

export async function createProduct(values: {name: string; short_description: string; description?: string; country_origin: string; expirable: boolean; catalog_scope: 'public_catalog' | 'private_catalog'; categories?: string}, photos: PhotoAsset[] = []) {
  return apiRequest<{id: string | number}>('/products', {method: 'POST', body: await entityFormData('product', values, photos)});
}

export async function updateProduct(id: string | number, values: Record<string, string>, photos: PhotoAsset[] = [], retainedPhotos: string[] = []) { return apiRequest(endpoints.product(id), {method: 'PUT', body: await entityFormData('product', values, [...retainedPhotos, ...photos])}); }

export async function createSupplier(values: Record<string, string | boolean>, photos: PhotoAsset[] = []) { return apiRequest<{id: string | number; temporary_password?: string}>('/suppliers', {method: 'POST', body: await entityFormData('supplier', values, photos)}); }
export async function updateSupplier(id: string | number, values: Record<string, string | boolean>, photos: PhotoAsset[] = [], retainedPhotos: string[] = []) { return apiRequest(`/suppliers/${id}`, {method: 'PUT', body: await entityFormData('supplier', values, [...retainedPhotos, ...photos])}); }

export async function createProductDetail(productId: string | number, values: {size: string; expired_date?: string; dozen_units?: number; box_units?: number}, photos: PhotoAsset[] = []) {
  return apiRequest<ProductDetailResponse>(`/products/${productId}/product_details`, {method: 'POST', body: await entityFormData('product_detail', values, photos)});
}

export async function updateProductDetail(productId: string | number, detailId: string | number, values: Record<string, string | number>, photos: PhotoAsset[] = [], retainedPhotos: string[] = []) {
  return apiRequest<ProductDetailResponse>(endpoints.productDetail(productId, detailId), {method: 'PUT', body: await entityFormData('product_detail', values, [...retainedPhotos, ...photos])});
}

export function deleteProductDetail(productId: string | number, detailId: string | number) {
  return apiRequest<void>(`/products/${productId}/product_details/${detailId}`, {method: 'DELETE'});
}

type ProductDetailResponse = {id: string | number};

export function addRequisitionItems(requisitionId: string | number, productDetailIds: (string | number)[]) {
  return apiRequest<unknown>(`/requisitions/${requisitionId}/add_products`, {
    method: 'POST',
    body: JSON.stringify({requisition: {product_detail_ids: productDetailIds}}),
  });
}

export function createRequisition(date: string, currency: string) {
  return apiRequest<{id: string | number}>('/requisitions', {
    method: 'POST',
    body: JSON.stringify({requisition: {date, currency}}),
  });
}

export function updateRequisitionStatus(requisitionId: string | number, processed: boolean) {
  return apiRequest(`/requisitions/${requisitionId}`, {
    method: 'PUT',
    body: JSON.stringify({requisition: {archived: processed}}),
  });
}

export function updateRequisitionExchangeRates(requisitionId: string | number, exchangeRates: Record<string, string | number>) {
  return apiRequest(`/requisitions/${requisitionId}`, {
    method: 'PUT',
    body: JSON.stringify({requisition: {exchange_rates: exchangeRates}}),
  });
}

export function removeRequisitionItem(requisitionId: string | number, productDetailId: string | number) {
  return apiRequest<void>(`/requisitions/${requisitionId}/product_details/${productDetailId}/remove_item`, {
    method: 'DELETE',
  });
}

export function updateRequisitionItem(requisitionId: string | number, productDetailId: string | number, values: Record<string, string | number | boolean>) {
  return apiRequest<unknown>(`/requisitions/${requisitionId}/update_products/${productDetailId}`, {
    method: 'PUT',
    body: JSON.stringify({requisition_product: values}),
  });
}

export function addVariantsToShop(details: {product_detail_id: string | number; currency: string; supplier_status?: boolean; prices?: Record<string, string | number>}[]) {
  return apiRequest(endpoints.addShopVariants, {method: 'POST', body: JSON.stringify({shop_selection: {product_details: details}})});
}

export function removeShopProduct(id: string | number) { return apiRequest(endpoints.removeShopProduct(id), {method: 'DELETE'}); }
export function removeShopVariant(id: string | number) { return apiRequest(endpoints.removeShopVariant(id), {method: 'DELETE'}); }

export function saveVariantPricing(productDetailId: string | number, supplierId: string | number, currency: string, prices: Record<string, string | number>, supplierStatus = true, expiredDate?: string) {
  return apiRequest(endpoints.pricing(productDetailId), {method: 'POST', body: JSON.stringify({price_detail: {supplier_id: supplierId, product_detail_id: productDetailId, currency, supplier_status: supplierStatus, expired_date: expiredDate, prices}})});
}
