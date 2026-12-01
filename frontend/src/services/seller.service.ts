import { api } from '@/lib/api'

export interface SellerApplicationData {
  id: number
  user_id: number
  store_name: string
  slug: string
  category?: string
  description?: string
  phone: string
  telegram_username?: string
  city?: string
  address?: string
  latitude?: number | string | null
  longitude?: number | string | null
  bank_name?: string
  bakong_account_id?: string
  logo_url?: string
  banner_url?: string
  status: 'pending' | 'approved' | 'rejected' | 'suspended'
  rejection_reason?: string
  approved_at?: string
  rejected_at?: string
  created_at?: string
  updated_at?: string
  user?: {
    id: number
    name: string
    email: string
    created_at?: string
  }
}

export interface SellerApplyPayload {
  store_name: string
  phone: string
  category?: string
  description?: string
  telegram_username?: string
  city?: string
  address?: string
  bank_name?: string
  bakong_account_id?: string
  logo_url?: string
  banner_url?: string
  // For guest users applying inline
  email?: string
  name?: string
  password?: string
}

export interface AdminSellersResponse {
  data: SellerApplicationData[]
  stats: {
    total: number
    pending: number
    approved: number
    rejected: number
  }
  meta: {
    total: number
    current_page: number
    last_page: number
  }
}

export interface SellerDashboardData {
  application: SellerApplicationData | null
  store: {
    name?: string | null
    slug?: string | null
    status: string
  }
  stats: {
    gross_revenue: number
    expenses: number
    cost_of_goods: number
    net_income: number
    financial_date?: string | null
    pending_orders: number
    active_listings: number
    total_listings: number
    payout_balance: number
  }
  orders: Array<{
    id: number
    order_number: string
    status: string
    total_amount: number | string
    created_at?: string
    customer?: { id: number; name: string; email: string }
    items?: Array<{
      product_name: string
      quantity: number
      total_price: number | string
      product?: { name: string; image_url?: string | null }
    }>
  }>
}

export interface SellerStaffMember {
  id: number
  staff_user_id: number
  name: string
  email: string
  phone_number?: string | null
  status: 'active' | 'suspended' | string
  user_status?: string
  permissions?: string[]
  roles?: string[]
  created_at?: string
}

export interface SellerLocation {
  id: number
  store_name: string
  city: string
  address: string | null
  latitude: number | string | null
  longitude: number | string | null
  google_maps_url: string | null
}

export const sellerService = {
  async getDashboard(date?: string): Promise<{ data: SellerDashboardData }> {
    return api.get('/seller/dashboard', { params: date ? { date } : undefined })
  },

  async getStaff(): Promise<{ data: SellerStaffMember[]; seller_user_id: number }> {
    return api.get('/seller/staff')
  },

  async createStaff(payload: { name: string; email: string; password: string; phone_number?: string; permissions?: string[] }): Promise<{ data: SellerStaffMember; message: string }> {
    return api.post('/seller/staff', payload)
  },

  async updateStaff(staffId: number, payload: { name?: string; phone_number?: string; status?: 'active' | 'suspended'; permissions?: string[] }): Promise<{ data: SellerStaffMember; message: string }> {
    return api.patch(`/seller/staff/${staffId}`, payload)
  },

  async removeStaff(staffId: number): Promise<{ message: string }> {
    return api.delete(`/seller/staff/${staffId}`)
  },

  async getLocation(): Promise<{ data: SellerLocation }> {
    return api.get('/seller/location')
  },

  async updateLocation(payload: { city: string; address: string; latitude?: number | string | null; longitude?: number | string | null }): Promise<{ data: SellerLocation; message: string }> {
    return api.patch('/seller/location', payload)
  },

  /**
   * Submit seller application
   */
  async apply(payload: SellerApplyPayload): Promise<{ data: SellerApplicationData; message: string }> {
    return api.post('/sellers/apply', payload)
  },

  /**
   * Get current user's seller application
   */
  async getMyApplication(): Promise<{ data: SellerApplicationData | null; is_seller: boolean }> {
    return api.get('/sellers/my-application')
  },

  /**
   * Get public approved seller stores
   */
  async getPublicStores(): Promise<{ data: SellerApplicationData[] }> {
    return api.get('/sellers/stores')
  },

  /**
   * Admin: List all seller member applications with stats
   */
  async getAdminSellers(params?: { status?: string; search?: string; page?: number }): Promise<AdminSellersResponse> {
    const searchParams = new URLSearchParams()
    if (params?.status && params.status !== 'all') searchParams.set('status', params.status)
    if (params?.search) searchParams.set('search', params.search)
    if (params?.page) searchParams.set('page', String(params.page))
    const query = searchParams.toString() ? `?${searchParams.toString()}` : ''
    return api.get(`/admin/sellers${query}`)
  },

  /**
   * Admin: Create and activate a seller account and store directly.
   */
  async createSeller(payload: SellerApplyPayload): Promise<{ data: SellerApplicationData; message: string }> {
    return api.post('/admin/sellers', payload)
  },

  /**
   * Admin: Approve seller application
   */
  async approveSeller(id: number): Promise<{ data: SellerApplicationData; message: string }> {
    return api.post(`/admin/sellers/${id}/approve`)
  },

  /**
   * Admin: Reject seller application
   */
  async rejectSeller(id: number, reason: string): Promise<{ data: SellerApplicationData; message: string }> {
    return api.post(`/admin/sellers/${id}/reject`, { reason })
  },

  /**
   * Admin: Update seller status
   */
  async updateStatus(id: number, status: 'approved' | 'suspended' | 'pending'): Promise<{ data: SellerApplicationData; message: string }> {
    return api.patch(`/admin/sellers/${id}/status`, { status })
  },

  /**
   * Admin: Edit seller store and settlement details
   */
  async updateSeller(id: number, payload: SellerApplyPayload): Promise<{ data: SellerApplicationData; message: string }> {
    return api.patch(`/admin/sellers/${id}`, payload)
  },

  /**
   * Admin: Delete seller application and revoke SELLER access
   */
  async deleteSeller(id: number): Promise<{ message: string }> {
    return api.delete(`/admin/sellers/${id}`)
  },
}
