export interface BillingAddress {
  id: number;
  user_id: number;
  full_name: string;
  company_name?: string;
  email: string;
  phone: string;
  address_line_1: string;
  address_line_2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  gstin?: string;
  pan?: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  user_id: number;
  billing_address_id: number;
  payment_request_id?: number;
  wallet_transaction_id?: number;
  type: 'payment' | 'purchase' | 'refund';
  status: 'draft' | 'sent' | 'paid' | 'cancelled';
  invoice_date: string;
  due_date: string;
  points_purchased: number;
  bonus_points: number;
  subtotal: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  currency: string;
  cgst_rate: number;
  sgst_rate: number;
  igst_rate: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  payment_method?: string;
  payment_reference?: string;
  paid_at?: string;
  notes?: string;
  metadata?: any;
  created_at: string;
  updated_at: string;
  billing_address?: BillingAddress;
  items?: InvoiceItem[];
  formatted_total?: string;
}

export interface InvoiceItem {
  id: number;
  invoice_id: number;
  item_type: string;
  description: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  metadata?: any;
  created_at: string;
  updated_at: string;
}

export interface BillingSummary {
  total_invoices: number;
  total_paid: number;
  total_pending: number;
  recent_invoices: {
    id: number;
    invoice_number: string;
    date: string;
    amount: string;
    status: string;
  }[];
}
