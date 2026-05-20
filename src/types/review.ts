export interface Review {
  productId: string;
  userId: string;
  orderId?: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt?: string;
}