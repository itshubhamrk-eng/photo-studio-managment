import { EventType } from './order.models';

export interface PhotographyPackage {
  id: number;
  name: string;
  eventType?: EventType;
  description?: string;
  deliverables?: string;
  durationLabel?: string;
  price: number;
  advanceAmount?: number;
  active: boolean;
  sortOrder: number;
  createdAt?: string;
}
