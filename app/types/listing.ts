export type Listing = {
  id: string;
  title: string;
  price: number;
  location: string;
  image?: string;
  images?: string[];
  status?: string;
  description?: string;
  category?: { id: string; name: string } | null;
};

export type Category = {
  id: string;
  name: string;
  description?: string | null;
  image?: string;
  images?: string[];
};
