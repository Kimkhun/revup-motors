export type Body = "Sedan" | "SUV" | "Hatchback" | "Wagon" | "Pickup";
export type Powertrain = "Electric" | "Plug-in Hybrid" | "Range Extender" | "Hybrid" | "Petrol" | "Diesel";

export interface Trim {
  id: string;
  name: string;
  price: number;
  hp: number;
  accel: number;
  rangeKm?: number; // electric range (EV / PHEV / EREV)
  economy?: string; // fuel economy for anything with an engine
  drive: string;
  features: string[];
}

export interface Model {
  id: string;
  brand: string;
  model: string;
  body: Body;
  powertrain: Powertrain;
  seats: number;
  luxury?: boolean;
  offroad?: boolean;
  tagline: string;
  description: string;
  specs: [string, string][];
  trims: Trim[];
}

export interface Photo {
  src: string;
  kind: "exterior" | "interior";
  color?: string;
  cut?: string; // background-removed WebP
}

export interface Review {
  name: string;
  rating: number;
  date: string;
  title: string;
  text: string;
  scores: { comfort: number; value: number; performance: number };
}

export type ListingStatus = "available" | "incoming" | "reserved" | "sold";

/** One physical car on the lot (or on its way). */
export interface Listing {
  id: string;
  stock: number;
  modelId: string;
  trimId: string;
  condition: "new" | "used";
  year: number;
  mileage: number;
  color: string;
  photo: number; // index into the model's exterior photos
  price: number;
  was?: number; // original price when discounted
  status: ListingStatus;
  location: "Phnom Penh" | "Siem Reap";
  listedAt: string;
  owners?: number;
  notes?: string[];
}

/** A listing joined with its model/trim/photo, ready to render. */
export interface ListingView extends Listing {
  title: string; // "BYD Seal"
  brand: string;
  model: string;
  trim: Trim;
  body: Body;
  powertrain: Powertrain;
  seats: number;
  luxury: boolean;
  offroad: boolean;
  image: string; // cut-out
  photoSrc: string; // original photo
}

export interface Accessory {
  id: string;
  name: string;
  price: number;
  icon: string;
  tagline: string;
  description: string;
}

export interface CartLine {
  id: string;
  kind: "listing" | "accessory";
  qty: number;
}

export type OrderStatus = "new" | "confirmed" | "ready" | "completed" | "cancelled";
export type Fulfilment = "pickup" | "delivery";
export type Payment = "cash" | "bank" | "installment";

export interface OrderLine {
  id: string;
  kind: "listing" | "accessory";
  name: string;
  detail?: string;
  price: number;
  qty: number;
}

export interface Order {
  id: string;
  createdAt: string;
  updatedAt?: string;
  status: OrderStatus;
  channel: "telegram" | "web";
  customer: {
    name: string;
    phone: string;
    fulfilment: Fulfilment;
    address?: string;
    payment: Payment;
    note?: string;
  };
  telegram?: { id: number; username?: string; firstName?: string };
  lines: OrderLine[];
  total: number;
}
