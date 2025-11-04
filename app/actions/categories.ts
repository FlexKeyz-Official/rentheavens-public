import { Category, Listing } from '@/app/types/listing';

export async function getCategoryWithListings(categoryId: string): Promise<{ 
  category: Category | null;
  listings: Listing[];
}> {
  try {
    // Fetch category details
    const categoryRes = await fetch(`/api/categories/${categoryId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      // Add cache and revalidation options
      next: {
        revalidate: 3600 // Revalidate every hour
      }
    });

    if (!categoryRes.ok) {
      throw new Error(`Failed to fetch category: ${categoryRes.statusText}`);
    }

    const categoryData = await categoryRes.json();

    // Fetch listings for this category
    const listingsRes = await fetch(`/api/listings?categoryId=${categoryId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      next: {
        revalidate: 3600
      }
    });

    if (!listingsRes.ok) {
      throw new Error(`Failed to fetch listings: ${listingsRes.statusText}`);
    }

    const listingsData = await listingsRes.json();

    return {
      category: categoryData.category,
      listings: listingsData.listings || []
    };
  } catch (error) {
    console.error('Error fetching category data:', error);
    throw error;
  }
}