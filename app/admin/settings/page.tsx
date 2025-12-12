"use client";

import { useEffect, useState } from "react";
import DashboardLayoutAdmin from "@/components/dashboard/DashboardLayoutAdmin";

interface Listing {
  id: string;
  title: string;
  location: string;
  price: number;
  status: string;
  isPopular?: boolean;
  image?: string;
  images?: string[];
  owner?: { email?: string };
  category?: { id: string; name: string } | null;
  categoryId?: string | null;
  mapUrl?: string | null;
  pricePeriod?: string | null;
  availability?: boolean;
  createdAt: string;
  description?: string;
  amenities?: string[];
  
}



interface User {
  id: string;
  email: string;
  role: "USER" | "LANDLORD" | "ADMIN";
  createdAt: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  updatedAt?: string;
  userLocation?: string;
  isAmbassador?: boolean;
  ambassadorSince?: string;
  referralCode?: string;
  _count?: {
    units: number;
    reservations: number;
    favorites: number;
  };
}

interface UserDetails extends User {
  _count: {
    units: number;
    reservations: number;
    favorites: number;
  };
}

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<"listings" | "users" | "categories">("listings");

  const [listings, setListings] = useState<Listing[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [searchListings, setSearchListings] = useState("");
  const [searchUsers, setSearchUsers] = useState("");
  const [searchCategories, setSearchCategories] = useState("");
  const [debouncedSearchListings, setDebouncedSearchListings] = useState("");
  const [debouncedSearchUsers, setDebouncedSearchUsers] = useState("");
  const [debouncedSearchCategories, setDebouncedSearchCategories] = useState("");
  // pagination state (10 rows per page)
  const [currentPageListings, setCurrentPageListings] = useState(1);
  const [currentPageUsers, setCurrentPageUsers] = useState(1);
  const [currentPageCategories, setCurrentPageCategories] = useState(1);


  const [loadingListings, setLoadingListings] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(true);

  // User action state
  const [viewingUser, setViewingUser] = useState<UserDetails | null>(null);
  const [loadingUserDetails, setLoadingUserDetails] = useState(false);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [deleteConfirmEmail, setDeleteConfirmEmail] = useState("");

  // Fetch all listings
  const fetchListings = async () => {
    setLoadingListings(true);
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = {};
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch("/api/listings", {
        credentials: "include", // Include cookies
        headers,
      });
      const data = await res.json();
      setListings(data.listings || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingListings(false);
    }
  };

  // Fetch users
  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch("/api/admin/users", { credentials: "include", headers });
      const data = await res.json();
      setUsers(data.users || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingUsers(false);
    }
  };

  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [editingAmenities, setEditingAmenities] = useState<string[]>([]);
  const [amenityInputEdit, setAmenityInputEdit] = useState("");
  // Image edit helpers for the Edit Listing modal
  const [removedImages, setRemovedImages] = useState<string[]>([]);
  const [addedFilesForEdit, setAddedFilesForEdit] = useState<File[]>([]);
  const [addedPreviewsForEdit, setAddedPreviewsForEdit] = useState<string[]>([]);
  const [categories, setCategories] = useState<Array<{ id: string; name: string; description?: string; image?: string; images?: string[]; order?: number }>>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [editingCategory, setEditingCategory] = useState<{ id: string; name: string; description?: string; image?: string } | null>(null);
  
  // Drag and drop state for categories
  const [draggedCategoryId, setDraggedCategoryId] = useState<string | null>(null);
  const [dragOverCategoryId, setDragOverCategoryId] = useState<string | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);

  const PAGE_SIZE = 10;

  // Debounce search inputs so we don't filter on every keystroke
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearchListings(searchListings.trim()), 300);
    return () => clearTimeout(t);
  }, [searchListings]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearchUsers(searchUsers.trim()), 300);
    return () => clearTimeout(t);
  }, [searchUsers]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearchCategories(searchCategories.trim()), 300);
    return () => clearTimeout(t);
  }, [searchCategories]);

  // Apply search filters before pagination (use debounced values)
  const filteredListings = listings.filter((l) => {
    const q = debouncedSearchListings.toLowerCase();
    if (!q) return true;
    return (
      (l.title || "").toString().toLowerCase().includes(q) ||
      (l.location || "").toString().toLowerCase().includes(q) ||
      ((l.owner && (l.owner as any).email) || "").toString().toLowerCase().includes(q)
    );
  });

  const filteredUsers = users.filter((u) => {
    const q = debouncedSearchUsers.toLowerCase();
    if (!q) return true;
    return (
      (u.email || "").toLowerCase().includes(q) ||
      (u.role || "").toLowerCase().includes(q)
    );
  });

  const filteredCategories = categories.filter((c) => {
    const q = debouncedSearchCategories.toLowerCase();
    if (!q) return true;
    return (
      (c.name || "").toLowerCase().includes(q) ||
      ((c.description || "") as string).toLowerCase().includes(q)
    );
  });

  const totalPagesListings = Math.max(1, Math.ceil(filteredListings.length / PAGE_SIZE));
  const totalPagesUsers = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const totalPagesCategories = Math.max(1, Math.ceil(filteredCategories.length / PAGE_SIZE));

  const displayedListings = filteredListings.slice((currentPageListings - 1) * PAGE_SIZE, currentPageListings * PAGE_SIZE);
  const displayedUsers = filteredUsers.slice((currentPageUsers - 1) * PAGE_SIZE, currentPageUsers * PAGE_SIZE);
  const displayedCategories = filteredCategories.slice((currentPageCategories - 1) * PAGE_SIZE, currentPageCategories * PAGE_SIZE);

  useEffect(() => {
    fetchListings();
    fetchUsers();
    fetchCategories();
    // reset pagination
    setCurrentPageListings(1);
    setCurrentPageUsers(1);
    setCurrentPageCategories(1);
  }, []);

  // ensure current page is within bounds when data changes
  useEffect(() => {
    if (currentPageListings > totalPagesListings) setCurrentPageListings(totalPagesListings);
  }, [listings.length]);
  useEffect(() => {
    if (currentPageUsers > totalPagesUsers) setCurrentPageUsers(totalPagesUsers);
  }, [users.length]);
  useEffect(() => {
    if (currentPageCategories > totalPagesCategories) setCurrentPageCategories(totalPagesCategories);
  }, [categories.length]);

  const fetchCategories = async () => {
    setLoadingCategories(true);
    try {
      const res = await fetch("/api/categories");
      const data = await res.json();
      setCategories(data.categories || []);
    } catch (err) {
      console.error("Failed to fetch categories:", err);
    } finally {
      setLoadingCategories(false);
    }
  };

  // Open edit modal by fetching full listing details (includes images + mapUrl)
  const openEditListing = async (id: string) => {
    try {
      const res = await fetch(`/api/listings/${id}`);
      if (!res.ok) return alert('Failed to load listing details');
      const data = await res.json();
      const listing = data.listing;
      // Ensure categoryId normalized
      const normalized = {
        ...listing,
        categoryId: listing?.category?.id ?? listing?.categoryId ?? null,
      };
      setEditingListing(normalized as any);
      // initialize amenities editing state
      setEditingAmenities((listing?.amenities as string[]) || []);
      // reset image edit state
      setRemovedImages([]);
      setAddedFilesForEdit([]);
      addedPreviewsForEdit.forEach((u) => { try { URL.revokeObjectURL(u); } catch {} });
      setAddedPreviewsForEdit([]);
    } catch (err) {
      console.error('openEditListing error', err);
      alert('Failed to load listing details');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm("Are you sure you want to delete this category? This will remove the category and its images.")) return;
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = {};
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch(`/api/categories/${id}`, { method: "DELETE", credentials: "include", headers });
      if (res.ok) {
        fetchCategories();
      } else {
        // Try to surface server error to the user
        let msg = `Failed to delete category (status ${res.status})`;
        try {
          const data = await res.json();
          if (data?.error) msg = data.error;
        } catch (e) {
          // ignore
        }
        console.warn('DELETE /api/categories failed', res.status, res.statusText);
        alert(msg);
      }
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : "Failed to delete category");
    }
  };

  // Drag and drop handlers for category reordering
  const handleDragStart = (e: React.DragEvent, categoryId: string) => {
    setDraggedCategoryId(categoryId);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", categoryId);
  };

  const handleDragOver = (e: React.DragEvent, categoryId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (draggedCategoryId !== categoryId) {
      setDragOverCategoryId(categoryId);
    }
  };

  const handleDragLeave = () => {
    setDragOverCategoryId(null);
  };

  const handleDrop = async (e: React.DragEvent, targetCategoryId: string) => {
    e.preventDefault();
    setDragOverCategoryId(null);
    
    if (!draggedCategoryId || draggedCategoryId === targetCategoryId) {
      setDraggedCategoryId(null);
      return;
    }

    // Reorder categories locally first for immediate feedback
    const oldIndex = categories.findIndex(c => c.id === draggedCategoryId);
    const newIndex = categories.findIndex(c => c.id === targetCategoryId);
    
    if (oldIndex === -1 || newIndex === -1) {
      setDraggedCategoryId(null);
      return;
    }

    const newCategories = [...categories];
    const [movedItem] = newCategories.splice(oldIndex, 1);
    newCategories.splice(newIndex, 0, movedItem);
    setCategories(newCategories);
    setDraggedCategoryId(null);

    // Save the new order to the server
    await saveCategoryOrder(newCategories.map(c => c.id));
  };

  const handleDragEnd = () => {
    setDraggedCategoryId(null);
    setDragOverCategoryId(null);
  };

  const saveCategoryOrder = async (orderedIds: string[]) => {
    setSavingOrder(true);
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch("/api/categories/reorder", {
        method: "PATCH",
        credentials: "include",
        headers,
        body: JSON.stringify({ orderedIds }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        console.error("Failed to save category order:", data);
        // Refresh categories to get the actual order from server
        fetchCategories();
      }
    } catch (err) {
      console.error("Error saving category order:", err);
      fetchCategories();
    } finally {
      setSavingOrder(false);
    }
  };

  const handleUpdateCategory = async (id: string, form: HTMLFormElement) => {
    try {
      const fileInput = form.querySelector('input[type=file][name="image"]') as HTMLInputElement | null;
      const hasFile = !!(fileInput && fileInput.files && fileInput.files.length > 0);

      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = {};
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      let res: Response;
      if (hasFile) {
        // Use FormData when uploading an image
        const formData = new FormData(form);
        res = await fetch(`/api/categories/${id}`, { method: "PATCH", credentials: "include", headers, body: formData } as any);
      } else {
        // No file: send JSON (more reliable for simple edits)
        const body: Record<string, any> = {};
        const name = (form.elements.namedItem("name") as HTMLInputElement | null)?.value;
        const description = (form.elements.namedItem("description") as HTMLTextAreaElement | null)?.value;
        if (typeof name === "string") body.name = name;
        if (typeof description === "string") body.description = description;

        headers["Content-Type"] = "application/json";
        res = await fetch(`/api/categories/${id}`, { method: "PATCH", credentials: "include", headers, body: JSON.stringify(body) } as any);
      }
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setEditingCategory(null);
        fetchCategories();
      } else {
        alert(data?.error || "Failed to update category");
      }
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : "Failed to update category");
    }
  };

  const handleListingAction = async (id: string, action: "APPROVED" | "REJECTED" | "DELETED") => {
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const method = action === "DELETED" ? "DELETE" : "PATCH";
      const body = action === "DELETED" ? undefined : JSON.stringify({ status: action });

      const res = await fetch(`/api/admin/listings/${id}`, {
        method,
        credentials: "include",
        headers,
        body,
      });
      if (res.ok) {
        fetchListings();
      } else {
        let msg = `Failed to ${action} listing (status ${res.status})`;
        try {
          const data = await res.json();
          if (data?.error) msg = data.error;
        } catch (e) {}
        console.warn(`Listing action ${action} failed`, res.status, res.statusText);
        alert(msg);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleTogglePopular = async (id: string, currentPopular: boolean) => {
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch(`/api/admin/listings/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers,
        body: JSON.stringify({ isPopular: !currentPopular }),
      });
      if (res.ok) fetchListings();
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateListing = async (id: string, updates: Record<string, any>) => {
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch(`/api/admin/listings/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers,
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        fetchListings();
        setEditingListing(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    // Clear edit-image state when modal closes
    if (!editingListing) {
      setRemovedImages([]);
      setAddedFilesForEdit([]);
      addedPreviewsForEdit.forEach((u) => { try { URL.revokeObjectURL(u); } catch(_){} });
      setAddedPreviewsForEdit([]);
    }
  }, [editingListing]);

  async function handleSaveListingAndImages(id: string) {
    try {
      // first update basic fields
      await handleUpdateListing(id, {
        title: editingListing?.title,
        location: editingListing?.location,
        price: editingListing?.price,
        categoryId: editingListing?.categoryId ?? editingListing?.category?.id ?? null,
        mapUrl: (editingListing as any)?.mapUrl ?? null,
        availability: (editingListing as any)?.availability,
        pricePeriod: (editingListing as any)?.pricePeriod,
        description: (editingListing as any)?.description,
        amenities: editingAmenities,
        workingDays: (editingListing as any)?.workingDays,
        workingHours: (editingListing as any)?.workingHours,
        availabilityCount: (editingListing as any)?.availabilityCount,
        userId: (editingListing as any)?.owner?.id ?? (editingListing as any)?.userId ?? undefined,
      });

      // then if there are image changes, submit them
      if (removedImages.length > 0 || addedFilesForEdit.length > 0) {
        const fd = new FormData();
        if (removedImages.length > 0) {
          fd.append('remove', JSON.stringify(removedImages));
        }
        for (const f of addedFilesForEdit.slice(0, 10)) fd.append('images', f);

        const clientToken = typeof window !== 'undefined' ? localStorage.getItem('rh_token_client') : null;
        const headers: Record<string,string> = {};
        if (clientToken) headers['Authorization'] = `Bearer ${clientToken}`;

        const res = await fetch(`/api/admin/listings/${id}/images`, { method: 'PATCH', credentials: 'include', headers, body: fd } as any);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          alert(data?.error || 'Failed to update listing images');
        }
      }

      // finalize
      setEditingListing(null);
      fetchListings();
    } catch (e) {
      console.error('Failed to save listing and images', e);
      alert(e instanceof Error ? e.message : 'Failed to save');
    }
  }

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        credentials: "include",
        headers,
        body: JSON.stringify({ role: newRole }),
      });
      if (res.ok) fetchUsers();
    } catch (err) {
      console.error(err);
    }
  };

  // View user details
  const handleViewUser = async (userId: string) => {
    setLoadingUserDetails(true);
    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch(`/api/admin/users/${userId}`, {
        credentials: "include",
        headers,
      });
      if (res.ok) {
        const data = await res.json();
        setViewingUser(data.user);
      } else {
        alert("Failed to fetch user details");
      }
    } catch (err) {
      console.error(err);
      alert("Error fetching user details");
    } finally {
      setLoadingUserDetails(false);
    }
  };

  // Delete user
  const handleDeleteUser = async (userId: string, userEmail: string) => {
    if (deleteConfirmEmail !== userEmail) {
      alert("Please type the user's email to confirm deletion");
      return;
    }

    try {
      const clientToken = typeof window !== "undefined" ? localStorage.getItem("rh_token_client") : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientToken) headers["Authorization"] = `Bearer ${clientToken}`;

      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "DELETE",
        credentials: "include",
        headers,
      });

      if (res.ok) {
        setDeletingUserId(null);
        setDeleteConfirmEmail("");
        fetchUsers();
        alert("User deleted successfully");
      } else {
        const data = await res.json();
        alert(data.error || "Failed to delete user");
      }
    } catch (err) {
      console.error(err);
      alert("Error deleting user");
    }
  };

  const roles = ["USER", "LANDLORD", "ADMIN"];

  return (
    <DashboardLayoutAdmin>
      <div className="space-y-6 w-full max-w-full overflow-hidden">
        <h1 className="text-2xl font-bold">Admin Settings</h1>

        <div className="bg-white rounded-lg shadow w-full max-w-full overflow-hidden">
          {/* Tab Navigation - fixed, not scrollable with content */}
          <div className="flex items-center border-b p-4 overflow-x-auto">
            <div className="flex space-x-4 min-w-max">
              <button
                type="button"
                className={`px-4 py-2 rounded min-w-[120px] text-center whitespace-nowrap ${activeTab === "listings" ? "bg-blue-600 text-white" : "bg-gray-100"}`}
                onClick={() => setActiveTab("listings")}
              >
                Listings
              </button>
              <button
                type="button"
                className={`px-4 py-2 rounded min-w-[120px] text-center whitespace-nowrap ${activeTab === "users" ? "bg-blue-600 text-white" : "bg-gray-100"}`}
                onClick={() => setActiveTab("users")}
              >
                Users
              </button>
              <button
                type="button"
                className={`px-4 py-2 rounded min-w-[120px] text-center whitespace-nowrap ${activeTab === "categories" ? "bg-blue-600 text-white" : "bg-gray-100"}`}
                onClick={() => setActiveTab("categories")}
              >
                Categories
              </button>
            </div>
          </div>

          {/* Listings Management */}
          {activeTab === "listings" && (
            <div className="p-4 overflow-hidden">
              <div className="w-full">
                {loadingListings ? (
                  <p className="text-center py-4">Loading listings...</p>
                ) : (
                  <>
                    <div className="w-full">
                      {/* Pagination on top for mobile so the scrollbar appears beneath it */}
                      <div className="mb-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                        <div className="w-full sm:flex-1 sm:mr-4">
                          <input
                            type="search"
                            value={searchListings}
                            onChange={(e) => { setSearchListings(e.target.value); setCurrentPageListings(1); }}
                            placeholder="Search listings by title, location or owner..."
                            className="w-full max-w-md p-2 border rounded"
                          />
                        </div>

                        <div className="flex items-center gap-2 overflow-x-auto">
                          <button
                            type="button"
                            onClick={() => setCurrentPageListings((p) => Math.max(1, p - 1))}
                            className="px-3 py-1 bg-gray-100 rounded whitespace-nowrap"
                            disabled={currentPageListings === 1}
                          >
                            Prev
                          </button>

                          {Array.from({ length: Math.min(2, totalPagesListings) }).map((_, idx) => {
                            const pageNum = idx + 1;
                            return (
                              <button
                                key={pageNum}
                                type="button"
                                onClick={() => setCurrentPageListings(pageNum)}
                                className={`px-3 py-1 rounded ${currentPageListings === pageNum ? "bg-blue-600 text-white" : "bg-gray-100"}`}
                              >
                                {pageNum}
                              </button>
                            );
                          })}

                          {totalPagesListings > 2 && <span className="px-2">...</span>}

                          <button
                            type="button"
                            onClick={() => setCurrentPageListings((p) => Math.min(totalPagesListings, p + 1))}
                            className="px-3 py-1 bg-gray-100 rounded whitespace-nowrap"
                            disabled={currentPageListings === totalPagesListings}
                          >
                            Next
                          </button>
                        </div>
                      </div>

                      {/* Scrollable table area - contained horizontal scroll on mobile */}
                      <div className="w-full overflow-x-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
                        <table className="min-w-[900px] w-full table-auto">
                      <thead>
                        <tr className="bg-gray-50">
                          <th className="px-4 py-2 text-left whitespace-nowrap">Title</th>
                          <th className="px-4 py-2 text-left whitespace-nowrap">Location</th>
                          <th className="px-4 py-2 text-left whitespace-nowrap">Price</th>
                          <th className="px-4 py-2 text-left whitespace-nowrap">Status</th>
                          <th className="px-4 py-2 text-left whitespace-nowrap">Owner</th>
                          <th className="px-4 py-2 text-left whitespace-nowrap">Featured</th>
                          <th className="px-4 py-2 text-left whitespace-nowrap">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {displayedListings.map((listing) => (
                          <tr key={listing.id} className="border-t">
                            <td className="px-4 py-2 whitespace-nowrap">{listing.title}</td>
                            <td className="px-4 py-2 whitespace-nowrap">{listing.location}</td>
                            <td className="px-4 py-2 whitespace-nowrap">GH₵{listing.price}</td>
                            <td className="px-4 py-2 whitespace-nowrap">
                              <span className={`px-2 py-1 rounded text-sm ${
                                listing.status === "APPROVED"
                                  ? "bg-green-100 text-green-800"
                                  : listing.status === "REJECTED"
                                  ? "bg-red-100 text-red-800"
                                  : "bg-yellow-100 text-yellow-800"
                              }`}>
                                {listing.status}
                              </span>
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap">{listing.owner?.email ?? "-"}</td>
                            <td className="px-4 py-2 whitespace-nowrap">
                              {listing.isPopular ? (
                                <span className="px-2 py-1 text-sm bg-yellow-100 text-yellow-800 rounded">
                                  Featured
                                </span>
                              ) : "-"}
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap">
                              <div className="flex space-x-2">
                                {listing.status === "PENDING" ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleListingAction(listing.id, "APPROVED")}
                                      className="px-2 py-1 bg-green-500 text-white rounded hover:bg-green-600"
                                    >
                                      Approve
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleListingAction(listing.id, "REJECTED")}
                                      className="px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                                    >
                                      Reject
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => openEditListing(listing.id)}
                                      className="px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleTogglePopular(listing.id, !!listing.isPopular)}
                                      className={`px-2 py-1 rounded ${
                                        listing.isPopular
                                          ? "bg-yellow-500 hover:bg-yellow-600"
                                          : "bg-gray-500 hover:bg-gray-600"
                                      } text-white`}
                                    >
                                      {listing.isPopular ? "Un-Feature" : "Feature"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleListingAction(listing.id, "DELETED")}
                                      className="px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                                    >
                                      Delete
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Edit Listing Modal */}
                    {editingListing && (
                      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                        <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[calc(100vh-4rem)] overflow-y-auto">
                          <h3 className="text-lg font-bold mb-4">Edit Listing</h3>
                          <div className="space-y-4">
                            <div>
                              <label className="block text-sm font-medium mb-1">Title</label>
                              <input
                                type="text"
                                value={editingListing.title}
                                onChange={(e) =>
                                  setEditingListing({
                                    ...editingListing,
                                    title: e.target.value,
                                  })
                                }
                                className="w-full p-2 border rounded"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-1">Location</label>
                              <input
                                type="text"
                                value={editingListing.location}
                                onChange={(e) =>
                                  setEditingListing({
                                    ...editingListing,
                                    location: e.target.value,
                                  })
                                }
                                className="w-full p-2 border rounded"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-1">Price (GH₵)</label>
                              <input
                                type="number"
                                value={editingListing.price}
                                onChange={(e) =>
                                  setEditingListing({
                                    ...editingListing,
                                    price: parseFloat(e.target.value),
                                  })
                                }
                                className="w-full p-2 border rounded"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-1">Category</label>
                              <select
                                value={editingListing.categoryId ?? editingListing.category?.id ?? ""}
                                onChange={(e) =>
                                  setEditingListing({
                                    ...editingListing,
                                    categoryId: e.target.value || null,
                                    category:
                                      categories.find((c) => c.id === e.target.value) || null,
                                  })
                                }
                                className="w-full p-2 border rounded"
                              >
                                <option value="">(None)</option>
                                {categories.map((cat) => (
                                  <option key={cat.id} value={cat.id}>
                                    {cat.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-sm font-medium mb-1">Map URL (embed)</label>
                              <input
                                type="text"
                                value={(editingListing as any).mapUrl || ""}
                                onChange={(e) => setEditingListing({ ...editingListing, mapUrl: e.target.value })}
                                placeholder="https://www.google.com/maps/embed?pb=..."
                                className="w-full p-2 border rounded"
                              />
                            </div>

                            <div className="flex gap-4">
                              <div className="flex-1">
                                <label className="block text-sm font-medium mb-1">Price Period</label>
                                <select value={(editingListing as any).pricePeriod || "PER_MONTH"} onChange={(e) => setEditingListing({ ...editingListing, pricePeriod: e.target.value })} className="w-full p-2 border rounded">
                                  <option value="PER_NIGHT">Per night</option>
                                  <option value="PER_MONTH">Per month</option>
                                  <option value="ANNUALLY">Annually</option>
                                  <option value="WEEKLY">Weekly</option>
                                  <option value="DAILY">Daily</option>
                                </select>
                              </div>
                              <div className="flex-1">
                                <label className="block text-sm font-medium mb-1">Availability</label>
                                <div className="flex items-center gap-2">
                                  <input type="checkbox" checked={(editingListing as any).availability ?? true} onChange={(e) => setEditingListing({ ...editingListing, availability: e.target.checked })} />
                                  <span className="text-sm">Available</span>
                                </div>
                              </div>
                            </div>

                            <div>
                              <label className="block text-sm font-medium mb-1">Description</label>
                              <textarea
                                value={(editingListing as any)?.description || ""}
                                onChange={(e) => setEditingListing({ ...(editingListing as any), description: e.target.value })}
                                className="w-full p-2 border rounded"
                                rows={4}
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-medium mb-1">Amenities</label>
                              <div className="flex gap-2 mb-2 flex-wrap">
                                {editingAmenities.map((a, i) => (
                                  <span key={i} className="px-2 py-1 bg-gray-100 text-sm rounded flex items-center gap-2">
                                    {a}
                                    <button type="button" onClick={() => setEditingAmenities(prev => prev.filter((_, idx) => idx !== i))} className="text-xs text-red-500">×</button>
                                  </span>
                                ))}
                              </div>
                              <input value={amenityInputEdit} onChange={(e) => setAmenityInputEdit(e.target.value)} onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ',') {
                                  e.preventDefault();
                                  const val = amenityInputEdit.trim().replace(/,$/, '');
                                  if (val) {
                                    setEditingAmenities(prev => Array.from(new Set([...prev, val])));
                                    setAmenityInputEdit('');
                                  }
                                }
                              }} placeholder="Type an amenity and press Enter or comma" className="w-full p-2 border rounded" />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-sm font-medium mb-1">Working Days</label>
                                <input type="text" value={(editingListing as any)?.workingDays || ""} onChange={(e) => setEditingListing({ ...(editingListing as any), workingDays: e.target.value })} className="w-full p-2 border rounded" />
                              </div>
                              <div>
                                <label className="block text-sm font-medium mb-1">Working Hours</label>
                                <input type="text" value={(editingListing as any)?.workingHours || ""} onChange={(e) => setEditingListing({ ...(editingListing as any), workingHours: e.target.value })} className="w-full p-2 border rounded" />
                              </div>
                            </div>

                            <div>
                              <label className="block text-sm font-medium mb-1">Availability Count</label>
                              <input type="number" value={(editingListing as any)?.availabilityCount ?? 1} onChange={(e) => setEditingListing({ ...(editingListing as any), availabilityCount: parseInt(e.target.value || '0') })} className="w-full p-2 border rounded" />
                            </div>

                            <div>
                              <label className="block text-sm font-medium mb-1">Owner</label>
                              <select value={(editingListing as any)?.owner?.id ?? (editingListing as any)?.userId ?? ""} onChange={(e) => setEditingListing({ ...(editingListing as any), owner: users.find(u => u.id === e.target.value) ?? null })} className="w-full p-2 border rounded">
                                <option value="">(Unassigned)</option>
                                {users.filter(u => u.role === 'LANDLORD' || u.role === 'ADMIN').map(u => (
                                  <option key={u.id} value={u.id}>{u.email} — {u.role}</option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-sm font-medium mb-1">Images</label>
                              <div className="flex gap-2 mb-2">
                                {/* existing images */}
                                {(() => {
                                  const existing = [ (editingListing as any).image, ...((editingListing as any).images || []) ].filter(Boolean) as string[];
                                  return existing.length ? (
                                    existing.map((img: string, idx: number) => {
                                    const removed = removedImages.includes(img);
                                    return (
                                      <div key={idx} className="relative w-20 h-14 rounded overflow-hidden border">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={img} alt={`img-${idx}`} className={`w-full h-full object-cover ${removed ? 'opacity-40' : ''}`} />
                                        <button type="button" onClick={() => {
                                          setRemovedImages((prev) => prev.includes(img) ? prev.filter(x => x !== img) : [...prev, img]);
                                        }} className="absolute top-1 right-1 bg-black/60 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs">{removed ? '↺' : '×'}</button>
                                      </div>
                                    );
                                    })
                                  ) : (
                                    <div className="text-sm text-gray-500">No uploaded images</div>
                                  );
                                })()}
                              </div>

                              <div>
                                <label className="block text-sm font-medium mb-1">Add Images</label>
                                <input type="file" accept="image/*" multiple onChange={(e) => {
                                  const files = e.target.files ? Array.from(e.target.files).slice(0,10) : [];
                                  setAddedFilesForEdit(files);
                                  // create previews
                                  addedPreviewsForEdit.forEach(u => { try{ URL.revokeObjectURL(u); }catch{} });
                                  const urls = files.map(f => URL.createObjectURL(f));
                                  setAddedPreviewsForEdit(urls);
                                }} />
                                {addedPreviewsForEdit.length > 0 && (
                                  <div className="mt-2 flex gap-2">
                                    {addedPreviewsForEdit.map((p, i) => (
                                      <div key={i} className="w-20 h-14 rounded overflow-hidden border">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={p} className="w-full h-full object-cover" />
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex justify-end space-x-3 mt-6">
                            <button
                              onClick={() => setEditingListing(null)}
                              className="px-4 py-2 bg-gray-100 rounded hover:bg-gray-200"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => editingListing && handleSaveListingAndImages(editingListing.id)}
                              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                            >
                              Save Changes
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* Users Management */}
          {activeTab === "users" && (
            <div className="p-4 overflow-hidden">
              <div className="w-full">
                {loadingUsers ? (
                  <p className="text-center py-4">Loading users...</p>
                ) : (
                  <>
                      <div className="w-full">
                        {/* Pagination on top for mobile so the scrollbar appears beneath it */}
                        <div className="mb-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                          <div className="w-full sm:flex-1 sm:mr-4">
                            <input
                              type="search"
                              value={searchUsers}
                              onChange={(e) => { setSearchUsers(e.target.value); setCurrentPageUsers(1); }}
                              placeholder="Search users by email or role..."
                              className="w-full max-w-md p-2 border rounded"
                            />
                          </div>

                          <div className="flex items-center gap-2 overflow-x-auto">
                            <button
                              type="button"
                              onClick={() => setCurrentPageUsers((p) => Math.max(1, p - 1))}
                              className="px-3 py-1 bg-gray-100 rounded whitespace-nowrap"
                              disabled={currentPageUsers === 1}
                            >
                              Prev
                            </button>

                            {Array.from({ length: Math.min(2, totalPagesUsers) }).map((_, idx) => {
                              const pageNum = idx + 1;
                              return (
                                <button
                                  key={pageNum}
                                  type="button"
                                  onClick={() => setCurrentPageUsers(pageNum)}
                                  className={`px-3 py-1 rounded ${currentPageUsers === pageNum ? "bg-blue-600 text-white" : "bg-gray-100"}`}
                                >
                                  {pageNum}
                                </button>
                              );
                            })}

                            {totalPagesUsers > 2 && <span className="px-2">...</span>}

                            <button
                              type="button"
                              onClick={() => setCurrentPageUsers((p) => Math.min(totalPagesUsers, p + 1))}
                              className="px-3 py-1 bg-gray-100 rounded whitespace-nowrap"
                              disabled={currentPageUsers === totalPagesUsers}
                            >
                              Next
                            </button>
                          </div>
                        </div>

                        <div className="w-full overflow-x-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
                          <table className="min-w-[700px] w-full table-auto">
                        <thead>
                          <tr className="bg-gray-50">
                            <th className="px-4 py-2 text-left whitespace-nowrap">Email</th>
                            <th className="px-4 py-2 text-left whitespace-nowrap">Role</th>
                            <th className="px-4 py-2 text-left whitespace-nowrap">Joined</th>
                            <th className="px-4 py-2 text-left whitespace-nowrap">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {displayedUsers.map((user) => (
                            <tr key={user.id} className="border-t">
                              <td className="px-4 py-2 whitespace-nowrap">{user.email}</td>
                              <td className="px-4 py-2">
                                <select
                                  value={user.role}
                                  onChange={(e) => handleRoleChange(user.id, e.target.value)}
                                  className="p-1 border rounded"
                                >
                                  {roles.map((role) => (
                                    <option key={role} value={role}>
                                      {role}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="px-4 py-2">
                                {new Date(user.createdAt).toLocaleDateString()}
                              </td>
                              <td className="px-4 py-2">
                                <div className="flex space-x-2">
                                  <button
                                    type="button"
                                    onClick={() => handleViewUser(user.id)}
                                    className="px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
                                  >
                                    View
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeletingUserId(user.id)}
                                    className="px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600 text-sm"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                          </table>
                        </div>

                        {/* View User Modal */}
                        {viewingUser && (
                          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                            <div className="bg-white rounded-lg p-6 max-w-lg w-full max-h-[calc(100vh-4rem)] overflow-y-auto">
                              <div className="flex justify-between items-center mb-4">
                                <h3 className="text-lg font-bold">User Details</h3>
                                <button
                                  type="button"
                                  onClick={() => setViewingUser(null)}
                                  className="text-gray-500 hover:text-gray-700"
                                >
                                  ✕
                                </button>
                              </div>
                              
                              {loadingUserDetails ? (
                                <p className="text-center py-4">Loading...</p>
                              ) : (
                                <div className="space-y-4">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <label className="block text-sm font-medium text-gray-500">Email</label>
                                      <p className="text-gray-900">{viewingUser.email}</p>
                                    </div>
                                    <div>
                                      <label className="block text-sm font-medium text-gray-500">Role</label>
                                      <span className={`inline-block px-2 py-1 rounded text-sm ${
                                        viewingUser.role === "ADMIN"
                                          ? "bg-purple-100 text-purple-800"
                                          : viewingUser.role === "LANDLORD"
                                          ? "bg-blue-100 text-blue-800"
                                          : "bg-gray-100 text-gray-800"
                                      }`}>
                                        {viewingUser.role}
                                      </span>
                                    </div>
                                  </div>

                                  {(viewingUser.firstName || viewingUser.lastName) && (
                                    <div>
                                      <label className="block text-sm font-medium text-gray-500">Name</label>
                                      <p className="text-gray-900">
                                        {[viewingUser.firstName, viewingUser.lastName].filter(Boolean).join(" ") || "-"}
                                      </p>
                                    </div>
                                  )}

                                  {viewingUser.phone && (
                                    <div>
                                      <label className="block text-sm font-medium text-gray-500">Phone</label>
                                      <p className="text-gray-900">{viewingUser.phone}</p>
                                    </div>
                                  )}

                                  {viewingUser.userLocation && (
                                    <div>
                                      <label className="block text-sm font-medium text-gray-500">Location</label>
                                      <p className="text-gray-900">{viewingUser.userLocation}</p>
                                    </div>
                                  )}

                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <label className="block text-sm font-medium text-gray-500">Joined</label>
                                      <p className="text-gray-900">
                                        {new Date(viewingUser.createdAt).toLocaleDateString()}
                                      </p>
                                    </div>
                                    {viewingUser.updatedAt && (
                                      <div>
                                        <label className="block text-sm font-medium text-gray-500">Last Updated</label>
                                        <p className="text-gray-900">
                                          {new Date(viewingUser.updatedAt).toLocaleDateString()}
                                        </p>
                                      </div>
                                    )}
                                  </div>

                                  {viewingUser.isAmbassador && (
                                    <div className="bg-yellow-50 p-3 rounded">
                                      <label className="block text-sm font-medium text-yellow-800">Ambassador</label>
                                      <p className="text-yellow-700">
                                        Code: {viewingUser.referralCode || "-"}
                                        {viewingUser.ambassadorSince && (
                                          <span className="ml-2">
                                            (since {new Date(viewingUser.ambassadorSince).toLocaleDateString()})
                                          </span>
                                        )}
                                      </p>
                                    </div>
                                  )}

                                  {viewingUser._count && (
                                    <div className="border-t pt-4">
                                      <label className="block text-sm font-medium text-gray-500 mb-2">Statistics</label>
                                      <div className="grid grid-cols-3 gap-4 text-center">
                                        <div className="bg-gray-50 p-3 rounded">
                                          <p className="text-2xl font-bold text-gray-900">{viewingUser._count.units}</p>
                                          <p className="text-sm text-gray-500">Listings</p>
                                        </div>
                                        <div className="bg-gray-50 p-3 rounded">
                                          <p className="text-2xl font-bold text-gray-900">{viewingUser._count.reservations}</p>
                                          <p className="text-sm text-gray-500">Reservations</p>
                                        </div>
                                        <div className="bg-gray-50 p-3 rounded">
                                          <p className="text-2xl font-bold text-gray-900">{viewingUser._count.favorites}</p>
                                          <p className="text-sm text-gray-500">Favorites</p>
                                        </div>
                                      </div>
                                    </div>
                                  )}

                                  <div className="flex justify-end pt-4">
                                    <button
                                      type="button"
                                      onClick={() => setViewingUser(null)}
                                      className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
                                    >
                                      Close
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Delete User Confirmation Modal */}
                        {deletingUserId && (
                          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                            <div className="bg-white rounded-lg p-6 max-w-md w-full">
                              <h3 className="text-lg font-bold text-red-600 mb-4">Delete User</h3>
                              <p className="text-gray-700 mb-4">
                                This action cannot be undone. All user data including their listings, 
                                reservations, and favorites will be permanently deleted.
                              </p>
                              <p className="text-gray-700 mb-2">
                                To confirm, type the user&apos;s email:{" "}
                                <strong>{users.find(u => u.id === deletingUserId)?.email}</strong>
                              </p>
                              <input
                                type="text"
                                value={deleteConfirmEmail}
                                onChange={(e) => setDeleteConfirmEmail(e.target.value)}
                                placeholder="Type email to confirm"
                                className="w-full p-2 border rounded mb-4"
                              />
                              <div className="flex justify-end space-x-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDeletingUserId(null);
                                    setDeleteConfirmEmail("");
                                  }}
                                  className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const user = users.find(u => u.id === deletingUserId);
                                    if (user) handleDeleteUser(deletingUserId, user.email);
                                  }}
                                  className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
                                >
                                  Delete User
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Categories Management */}
          {activeTab === "categories" && (
            <div className="p-4 overflow-hidden">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Categories</h3>
                <div>
                  {/* There's a separate category create form elsewhere; if desired add create here later */}
                </div>
              </div>

              <div className="w-full">
                {loadingCategories ? (
                  <p className="text-center py-4">Loading categories...</p>
                ) : (
                  <div className="w-full">
                    <div className="mb-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                      <div className="w-full sm:flex-1 sm:mr-4">
                        <input
                          type="search"
                          value={searchCategories}
                          onChange={(e) => { setSearchCategories(e.target.value); setCurrentPageCategories(1); }}
                          placeholder="Search categories by name or description..."
                          className="w-full max-w-md p-2 border rounded"
                        />
                      </div>

                      <div className="flex items-center gap-2 overflow-x-auto">
                        <button
                          type="button"
                          onClick={() => setCurrentPageCategories((p) => Math.max(1, p - 1))}
                          className="px-3 py-1 bg-gray-100 rounded whitespace-nowrap"
                          disabled={currentPageCategories === 1}
                        >
                          Prev
                        </button>

                        {Array.from({ length: Math.min(2, totalPagesCategories) }).map((_, idx) => {
                          const pageNum = idx + 1;
                          return (
                            <button
                              key={pageNum}
                              type="button"
                              onClick={() => setCurrentPageCategories(pageNum)}
                              className={`px-3 py-1 rounded ${currentPageCategories === pageNum ? "bg-blue-600 text-white" : "bg-gray-100"}`}
                            >
                              {pageNum}
                            </button>
                          );
                        })}

                        {totalPagesCategories > 2 && <span className="px-2">...</span>}

                        <button
                          type="button"
                          onClick={() => setCurrentPageCategories((p) => Math.min(totalPagesCategories, p + 1))}
                          className="px-3 py-1 bg-gray-100 rounded whitespace-nowrap"
                          disabled={currentPageCategories === totalPagesCategories}
                        >
                          Next
                        </button>
                      </div>
                    </div>

                    <div className="w-full overflow-x-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
                      {savingOrder && (
                        <div className="mb-2 text-sm text-blue-600 flex items-center gap-2">
                          <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Saving order...
                        </div>
                      )}
                      <p className="text-xs text-gray-500 mb-2">💡 Drag and drop rows to reorder categories. The order here determines how categories appear on the homepage.</p>
                      <table className="min-w-[700px] w-full table-auto">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="px-2 py-2 text-left whitespace-nowrap w-10"></th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Image</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Name</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Description</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayedCategories.map((cat, index) => (
                        <tr 
                          key={cat.id} 
                          className={`border-t cursor-move transition-colors ${
                            draggedCategoryId === cat.id ? "opacity-50 bg-blue-50" : ""
                          } ${
                            dragOverCategoryId === cat.id ? "bg-blue-100 border-t-2 border-blue-500" : ""
                          }`}
                          draggable
                          onDragStart={(e) => handleDragStart(e, cat.id)}
                          onDragOver={(e) => handleDragOver(e, cat.id)}
                          onDragLeave={handleDragLeave}
                          onDrop={(e) => handleDrop(e, cat.id)}
                          onDragEnd={handleDragEnd}
                        >
                          <td className="px-2 py-2 text-gray-400">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
                            </svg>
                          </td>
                          <td className="px-4 py-2 whitespace-nowrap">
                            {/* Try to show a thumbnail if available; API may include image property */}
                            {/* categories array may be simple {id,name} — if you extend API to include image, use it here */}
                              <div className="w-12 h-8 bg-gray-100 rounded overflow-hidden flex items-center justify-center">
                                {cat.image ? (
                                  <img 
                                    src={cat.image} 
                                    alt={cat.name} 
                                    className="object-cover w-full h-full"
                                    onError={(e) => {
                                      console.warn(`Failed to load category image: ${cat.image}`);
                                      (e.target as HTMLImageElement).style.display = 'none';
                                    }}
                                  />
                                ) : (
                                  <span className="text-gray-400 text-sm">No image</span>
                                )}
                              </div>
                          </td>
                          <td className="px-3 py-1">{cat.name}</td>
                          <td className="px-3 py-1">{cat.description || '-'}</td>
                          <td className="px-3 py-1">
                            <div className="flex space-x-2">
                              <button
                                type="button"
                                onClick={() => setEditingCategory({ 
                                  id: cat.id, 
                                  name: cat.name,
                                  description: cat.description,
                                  image: cat.image 
                                })}
                                className="px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCategory(cat.id)}
                                className="px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              {/* Edit Category Modal */}
              {editingCategory && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                  <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[calc(100vh-4rem)] overflow-y-auto">
                    <h3 className="text-lg font-bold mb-4">Edit Category</h3>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const form = e.currentTarget as HTMLFormElement;
                        if (!editingCategory?.id) return;
                        handleUpdateCategory(editingCategory.id, form);
                      }}
                    >
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium mb-1">Name</label>
                          <input
                            name="name"
                            defaultValue={editingCategory.name}
                            onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                            className="w-full p-2 border rounded"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-1">Description</label>
                          <textarea name="description" defaultValue={editingCategory.description ?? ""} onChange={(e) => setEditingCategory({ ...editingCategory, description: e.target.value })} className="w-full p-2 border rounded" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-1">Image</label>
                          <input type="file" name="image" accept="image/*" className="w-full" />
                        </div>
                      </div>

                      <div className="flex justify-end space-x-3 mt-6">
                        <button onClick={() => setEditingCategory(null)} type="button" className="px-4 py-2 bg-gray-100 rounded hover:bg-gray-200">Cancel</button>
                        <button type="submit" className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600">Save Changes</button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </DashboardLayoutAdmin>
  );
}
