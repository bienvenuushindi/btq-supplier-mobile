export type User = {
  id: number | string;
  name?: string;
  email?: string;
  role?: string | {name?: string};
  supplier?: Supplier;
  default_currency?: string;
  terms_accepted_at?: string | null;
  terms_version?: string | null;
};

export type PriceDetail = {id?: number | string; price: number | string; currency?: string; quantity_type?: string};
export type ProductDetail = {id: number | string; product_id?: number | string; product_name?: string; expirable?: boolean; size?: string; status?: boolean; supplier_status?: boolean; shop_prices?: PriceDetail[]; expired_date?: string; box_units?: number; dozen_units?: number; approval_status?: string; image_urls?: string[]; can_delete?: boolean};
export type Product = {id: number | string; name: string; active?: boolean; expirable?: boolean; short_description?: string; description?: string; country_origin?: string; image_urls?: string[]; categories?: {id?: number | string; name?: string}[]; supplier_status?: 'active' | 'inactive'; approval_status?: string; catalog_scope?: 'public_catalog' | 'private_catalog'; product_details?: ProductDetail[]; details?: {id: number | string; name: string}[]};
export type Supplier = {id: number | string; shop_name?: string; name?: string; image_urls?: string[]; registered_prices?: PriceDetail[]; user?: {id?: number | string; name?: string; email?: string; phone_number?: string; role?: string; active?: boolean}; address?: {address1?: string; address2?: string; city?: string; country?: string; code?: string; tel1?: string; tel2?: string}};
export type RequisitionItem = Omit<ProductDetail, 'status'> & {requisition_item_id?: number | string; product_detail_id?: number | string; product_expirable?: boolean; name?: string; quantity?: number; quantity_type?: string; price?: number | string; converted_price?: number | string; requisition_currency?: string; exchange_rate?: number | string; currency?: string; status?: boolean | number | string; note?: string; supplier_id?: number | string; supplier_name?: string; buyer_supplier_name?: string};
export type Requisition = {id: number | string; date?: string; archived?: boolean; price_currency?: string; exchange_rates?: Record<string, number | string>; count_products?: number; count_products_bought?: number; product_items?: RequisitionItem[]; total_price?: number | string};
export type GroupPurchaseOrder = {requisition_item_id: number | string; shop_name: string; quantity: number; quantity_type?: string; base_units: number};
export type GroupPurchase = {id: number | string; product_detail_id: number | string; product_name?: string; product_size?: string; image_urls?: string[]; supplier_id: number | string; supplier_name?: string; total_base_units: number; shops_count: number; qualified_quantity_type?: string; qualified_pack_units?: number; qualified_pack_count: number; next_quantity_type?: string; next_pack_units?: number; orders: GroupPurchaseOrder[]};
export type ProductStats = {active?: number; inactive?: number; total?: number; active_variants?: number; inactive_variants?: number; total_variants?: number; market?: number; market_total?: number};
export type ShelfLifeStats = {expiring_soon?: number; expired?: number};
export type PaginationMeta = {current_page?: number; total_pages?: number; total_count?: number; count?: number; pages?: number; total?: number};
export type ApiEnvelope<T> = {data: T; meta?: Record<string, unknown>; links?: Record<string, unknown>};

export type Category = {id: number | string; name: string; description?: string; active?: boolean; selected_variants_count?: number; market_variants_count?: number};
