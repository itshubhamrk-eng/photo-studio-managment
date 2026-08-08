export interface Invoice {
  id: number;
  orderId: number;
  orderNumber: string;
  clientName: string;
  eventType: string;
  invoiceNumber: string;
  invoiceDate: string;
  gstPercent: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalAmount: number;
  createdAt?: string;
}

export interface GenerateInvoiceRequest {
  gstPercent?: number;
}
