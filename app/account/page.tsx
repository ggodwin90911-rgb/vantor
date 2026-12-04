
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "../../lib/supabase";

type Order = {
  id: number;
  total: number;
  status: string;
  payment_method: string;
  created_at: string;
};

type Address = {
  id: number;
  full_name: string;
  phone: string;
  house_number: string;
  street: string;
  city: string;
  state: string;
  pin_code: string;
};

type WishlistItem = {
  id: number;
  product_id: number;
  product: {
    id: number;
    name: string;
    price: number;
    image_url: string | null;
    category: string;
  } | null;
};

const emptyAddress = {
  full_name: "",
  phone: "",
  house_number: "",
  street: "",
  city: "",
  state: "",
  pin_code: "",
};

export default function AccountPage() {
  const [activeTab, setActiveTab] = useState("My Profile");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState("");

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressLoading, setAddressLoading] = useState(false);
  const [addressMessage, setAddressMessage] = useState("");
  const [editingAddress, setEditingAddress] = useState<number | null>(null);
  const [addressForm, setAddressForm] = useState(emptyAddress);

  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  // Load customer profile
  useEffect(() => {
    async function loadProfile() {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        window.location.href = "/login";
        return;
      }

      setFullName(data.user.user_metadata?.full_name || "");
      setEmail(data.user.email || "");
      setPhone(data.user.user_metadata?.phone || "");
      setLoading(false);
    }

    loadProfile();
  }, []);

  // Load customer orders
  useEffect(() => {
    if (activeTab !== "My Orders") return;

    async function loadOrders() {
      setOrdersLoading(true);
      setOrdersError("");

      try {
        const { data: userData, error: userError } =
          await supabase.auth.getUser();

        if (userError || !userData.user) {
          throw new Error("Please log in to view your orders.");
        }

        const { data, error } = await supabase
          .from("orders")
          .select("id, total, status, payment_method, created_at")
          .eq("user_id", userData.user.id)
          .order("created_at", { ascending: false });

        if (error) throw error;

        setOrders(data || []);
      } catch (error) {
        setOrdersError(
          error instanceof Error
            ? error.message
            : "Unable to load your orders."
        );
      } finally {
        setOrdersLoading(false);
      }
    }

    loadOrders();
  }, [activeTab]);

  // Load saved addresses
  useEffect(() => {
    if (activeTab !== "Saved Addresses") return;

    async function loadAddresses() {
      setAddressLoading(true);
      setAddressMessage("");

      try {
        const { data: userData, error: userError } =
          await supabase.auth.getUser();

        if (userError || !userData.user) {
          throw new Error("Please log in to view your addresses.");
        }

        const { data, error } = await supabase
          .from("customer_addresses")
          .select("*")
          .eq("user_id", userData.user.id)
          .order("created_at", { ascending: false });

        if (error) throw error;

        setAddresses(data || []);
      } catch (error) {
        setAddressMessage(
          error instanceof Error
            ? error.message
            : "Unable to load addresses."
        );
      } finally {
        setAddressLoading(false);
      }
    }

    loadAddresses();
  }, [activeTab]);

  // Load wishlist products
  useEffect(() => {
    if (activeTab !== "Wishlist") return;

    async function loadWishlist() {
      setWishlistLoading(true);

      try {
        const { data, error } = await supabase
          .from("wishlist")
          .select(`
            id,
            product_id,
            product:products (
              id,
              name,
              price,
              image_url,
              category
            )
          `);

        if (error) throw error;

        setWishlist((data || []) as unknown as WishlistItem[]);
      } catch (error) {
        console.error("Wishlist error:", error);
      } finally {
        setWishlistLoading(false);
      }
    }

    loadWishlist();
  }, [activeTab]);

  // Save profile
  async function saveProfile() {
    setSaving(true);
    setMessage("");

    const { error } = await supabase.auth.updateUser({
      data: {
        full_name: fullName,
        phone: phone,
      },
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Profile updated successfully!");
    }

    setSaving(false);
  }

  // Save or update address
  async function handleAddressSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setAddressLoading(true);
    setAddressMessage("");

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        throw new Error("Please log in first.");
      }

      if (editingAddress !== null) {
        const { data, error } = await supabase
          .from("customer_addresses")
          .update(addressForm)
          .eq("id", editingAddress)
          .eq("user_id", userData.user.id)
          .select()
          .single();

        if (error) throw error;

        setAddresses((previous) =>
          previous.map((address) =>
            address.id === editingAddress ? data as Address : address
          )
        );

        setAddressMessage("Address updated successfully!");
      } else {
        const { data, error } = await supabase
          .from("customer_addresses")
          .insert({
            ...addressForm,
            user_id: userData.user.id,
          })
          .select()
          .single();

        if (error) throw error;

        setAddresses((previous) => [data as Address, ...previous]);
        setAddressMessage("Address saved successfully!");
      }

      setAddressForm({ ...emptyAddress });
      setEditingAddress(null);
    } catch (error) {
      setAddressMessage(
        error instanceof Error
          ? error.message
          : "Unable to save address."
      );
    } finally {
      setAddressLoading(false);
    }
  }

  // Edit address
  function editAddress(address: Address) {
    setAddressForm({
      full_name: address.full_name,
      phone: address.phone,
      house_number: address.house_number,
      street: address.street,
      city: address.city,
      state: address.state,
      pin_code: address.pin_code,
    });

    setEditingAddress(address.id);
    setAddressMessage("");
  }

  // Cancel address editing
  function cancelAddressEdit() {
    setEditingAddress(null);
    setAddressForm({ ...emptyAddress });
    setAddressMessage("");
  }

  // Delete address
  async function deleteAddress(id: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this address?"
    );

    if (!confirmed) return;

    setAddressLoading(true);
    setAddressMessage("");

    try {
      const { data: userData } = await supabase.auth.getUser();

      if (!userData.user) {
        throw new Error("Please log in first.");
      }

      const { error } = await supabase
        .from("customer_addresses")
        .delete()
        .eq("id", id)
        .eq("user_id", userData.user.id);

      if (error) throw error;

      setAddresses((previous) =>
        previous.filter((address) => address.id !== id)
      );

      if (editingAddress === id) {
        cancelAddressEdit();
      }

      setAddressMessage("Address deleted successfully!");
    } catch (error) {
      setAddressMessage(
        error instanceof Error
          ? error.message
          : "Unable to delete address."
      );
    } finally {
      setAddressLoading(false);
    }
  }

  // Remove wishlist item
  async function removeFromWishlist(id: number) {
    const { data: userData } = await supabase.auth.getUser();

    if (!userData.user) {
      alert("Please log in first.");
      return;
    }

    const { error } = await supabase
      .from("wishlist")
      .delete()
      .eq("id", id)
      .eq("user_id", userData.user.id);

    if (error) {
      alert(error.message);
      return;
    }

    setWishlist((previous) =>
      previous.filter((item) => item.id !== id)
    );
  }

  // Logout
  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage(error.message);
      return;
    }

    window.location.href = "/login";
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F0E8] text-[#30251F]">
        Loading your account...
      </main>
    );
  }

  const menuItems = [
    "My Orders",
    "My Profile",
    "Saved Addresses",
    "Wishlist",
    "Account Settings",
  ];

  return (
    <main className="min-h-screen bg-[#F5F0E8] px-6 py-12 text-[#30251F]">
      <div className="mx-auto max-w-7xl">

        <h1 className="text-3xl font-bold md:text-4xl">
          MY ACCOUNT
        </h1>

        <p className="mt-3 text-sm text-[#74665C]">
          Welcome to your VANTOR account.
        </p>

        <div className="mt-12 grid gap-8 md:grid-cols-4">

          {/* Sidebar */}
          <aside className="h-fit border border-[#D5C6B7] bg-[#FAF7F2] p-6">

            <div className="border-b border-[#D5C6B7] pb-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#E9DFD2] text-xl font-bold">
                V
              </div>

              <h2 className="mt-4 font-semibold">
                {fullName || "VANTOR Customer"}
              </h2>

              <p className="mt-1 break-all text-xs text-[#74665C]">
                {email}
              </p>
            </div>

            <nav className="mt-6 space-y-2">
              {menuItems.map((item) => (
                <button
                  key={item}
                  onClick={() => {
                    setActiveTab(item);
                    setMessage("");
                    setAddressMessage("");
                  }}
                  className={`w-full px-4 py-3 text-left text-sm ${
                    activeTab === item
                      ? "bg-[#30251F] text-white"
                      : "hover:bg-[#E9DFD2]"
                  }`}
                >
                  {item}
                </button>
              ))}
            </nav>

            <button
              onClick={handleLogout}
              className="mt-6 w-full border border-[#B9A28E] px-4 py-3 text-sm hover:bg-[#E9DFD2]"
            >
              LOG OUT
            </button>
          </aside>

          {/* Main Content */}
          <section className="border border-[#D5C6B7] bg-[#FAF7F2] p-6 md:col-span-3 md:p-10">

            <h2 className="text-2xl font-semibold">
              {activeTab}
            </h2>

            {/* My Profile */}
            {activeTab === "My Profile" && (
              <div className="mt-8 space-y-5">

                <div>
                  <label className="mb-2 block text-sm">
                    Full Name
                  </label>

                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full border border-[#B9A28E] bg-transparent p-4 outline-none"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm">
                    Email Address
                  </label>

                  <input
                    type="email"
                    value={email}
                    readOnly
                    className="w-full border border-[#B9A28E] bg-[#EFE8DE] p-4 outline-none"
                  />

                  <p className="mt-2 text-xs text-[#74665C]">
                    Your registered email address cannot be changed here.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm">
                    Phone Number
                  </label>

                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter your phone number"
                    className="w-full border border-[#B9A28E] bg-transparent p-4 outline-none"
                  />
                </div>

                {message && (
                  <p className="text-sm text-[#74665C]">
                    {message}
                  </p>
                )}

                <button
                  onClick={saveProfile}
                  disabled={saving}
                  className="bg-[#30251F] px-8 py-4 text-sm font-semibold text-white hover:bg-[#5A4536] disabled:opacity-50"
                >
                  {saving ? "SAVING..." : "SAVE CHANGES"}
                </button>
              </div>
            )}

            {/* My Orders */}
            {activeTab === "My Orders" && (
              <div className="mt-8">

                {ordersLoading && (
                  <p className="text-sm text-[#74665C]">
                    Loading your orders...
                  </p>
                )}

                {ordersError && (
                  <p className="border border-red-300 p-4 text-sm text-red-700">
                    {ordersError}
                  </p>
                )}

                {!ordersLoading &&
                  !ordersError &&
                  orders.length === 0 && (
                    <div className="border border-[#D5C6B7] p-8 text-center">
                      <h3 className="text-lg font-semibold">
                        No Orders Yet
                      </h3>

                      <p className="mt-2 text-sm text-[#74665C]">
                        Your VANTOR purchases will appear here.
                      </p>

                      <a
                        href="/shop"
                        className="mt-6 inline-block bg-[#30251F] px-6 py-3 text-sm text-white"
                      >
                        START SHOPPING
                      </a>
                    </div>
                  )}

                {!ordersLoading &&
                  !ordersError &&
                  orders.length > 0 && (
                    <div className="space-y-5">

                      <p className="text-sm text-[#74665C]">
                        You have {orders.length} order(s).
                      </p>

                      {orders.map((order) => (
                        <div
                          key={order.id}
                          className="border border-[#D5C6B7] p-6"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <div>
                              <p className="text-xs text-[#8B735F]">
                                ORDER ID
                              </p>

                              <h3 className="mt-1 font-semibold">
                                #{order.id}
                              </h3>
                            </div>

                            <span className="border border-[#B9A28E] px-4 py-2 text-xs font-semibold">
                              {order.status}
                            </span>
                          </div>

                          <div className="mt-6 grid gap-4 sm:grid-cols-3">

                            <div>
                              <p className="text-xs text-[#8B735F]">
                                ORDER DATE
                              </p>

                              <p className="mt-2 text-sm">
                                {new Date(
                                  order.created_at
                                ).toLocaleDateString("en-IN")}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-[#8B735F]">
                                PAYMENT METHOD
                              </p>

                              <p className="mt-2 text-sm">
                                {order.payment_method}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-[#8B735F]">
                                TOTAL AMOUNT
                              </p>

                              <p className="mt-2 font-semibold">
                                ₹{Number(order.total).toLocaleString("en-IN")}
                              </p>
                            </div>

                          </div>
                        </div>
                      ))}
                    </div>
                  )}

              </div>
            )}

            {/* Saved Addresses */}
            {activeTab === "Saved Addresses" && (
              <div className="mt-8 space-y-10">

                <div>
                  <h3 className="text-xl font-semibold">
                    {editingAddress !== null
                      ? "EDIT ADDRESS"
                      : "ADD NEW ADDRESS"}
                  </h3>

                  <form
                    onSubmit={handleAddressSubmit}
                    className="mt-6 grid gap-4 sm:grid-cols-2"
                  >
                    <input
                      placeholder="Full Name"
                      required
                      value={addressForm.full_name}
                      onChange={(e) =>
                        setAddressForm({
                          ...addressForm,
                          full_name: e.target.value,
                        })
                      }
                      className="border border-[#B9A28E] bg-transparent p-4 outline-none"
                    />

                    <input
                      placeholder="Phone Number"
                      type="tel"
                      pattern="[0-9]{10}"
                      maxLength={10}
                      required
                      value={addressForm.phone}
                      onChange={(e) =>
                        setAddressForm({
                          ...addressForm,
                          phone: e.target.value,
                        })
                      }
                      className="border border-[#B9A28E] bg-transparent p-4 outline-none"
                    />

                    <input
                      placeholder="House / Flat Number"
                      required
                      value={addressForm.house_number}
                      onChange={(e) =>
                        setAddressForm({
                          ...addressForm,
                          house_number: e.target.value,
                        })
                      }
                      className="border border-[#B9A28E] bg-transparent p-4 outline-none sm:col-span-2"
                    />

                    <input
                      placeholder="Street / Area"
                      required
                      value={addressForm.street}
                      onChange={(e) =>
                        setAddressForm({
                          ...addressForm,
                          street: e.target.value,
                        })
                      }
                      className="border border-[#B9A28E] bg-transparent p-4 outline-none sm:col-span-2"
                    />

                    <input
                      placeholder="City"
                      required
                      value={addressForm.city}
                      onChange={(e) =>
                        setAddressForm({
                          ...addressForm,
                          city: e.target.value,
                        })
                      }
                      className="border border-[#B9A28E] bg-transparent p-4 outline-none"
                    />

                    <input
                      placeholder="State"
                      required
                      value={addressForm.state}
                      onChange={(e) =>
                        setAddressForm({
                          ...addressForm,
                          state: e.target.value,
                        })
                      }
                      className="border border-[#B9A28E] bg-transparent p-4 outline-none"
                    />

                    <input
                      placeholder="PIN Code"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      required
                      value={addressForm.pin_code}
                      onChange={(e) =>
                        setAddressForm({
                          ...addressForm,
                          pin_code: e.target.value,
                        })
                      }
                      className="border border-[#B9A28E] bg-transparent p-4 outline-none"
                    />

                    <div className="flex flex-wrap gap-3 sm:col-span-2">
                      <button
                        type="submit"
                        disabled={addressLoading}
                        className="bg-[#30251F] px-6 py-3 text-sm font-semibold text-white hover:bg-[#5A4536] disabled:opacity-50"
                      >
                        {addressLoading
                          ? "SAVING..."
                          : editingAddress !== null
                            ? "UPDATE ADDRESS"
                            : "SAVE ADDRESS"}
                      </button>

                      {editingAddress !== null && (
                        <button
                          type="button"
                          onClick={cancelAddressEdit}
                          className="border border-[#B9A28E] px-6 py-3 text-sm"
                        >
                          CANCEL
                        </button>
                      )}
                    </div>
                  </form>

                  {addressMessage && (
                    <p className="mt-4 text-sm text-[#74665C]">
                      {addressMessage}
                    </p>
                  )}
                </div>

                <div>
                  <h3 className="text-xl font-semibold">
                    SAVED ADDRESSES
                  </h3>

                  {addressLoading && (
                    <p className="mt-4 text-sm text-[#74665C]">
                      Loading addresses...
                    </p>
                  )}

                  {!addressLoading && addresses.length === 0 && (
                    <p className="mt-4 text-sm text-[#74665C]">
                      No saved addresses yet. Add your first address above.
                    </p>
                  )}

                  <div className="mt-6 grid gap-4">
                    {addresses.map((address) => (
                      <div
                        key={address.id}
                        className="border border-[#D5C6B7] p-5"
                      >
                        <h4 className="font-semibold">
                          {address.full_name}
                        </h4>

                        <p className="mt-2 text-sm">
                          {address.phone}
                        </p>

                        <p className="mt-2 text-sm">
                          {address.house_number}, {address.street}
                        </p>

                        <p className="text-sm">
                          {address.city}, {address.state} - {address.pin_code}
                        </p>

                        <div className="mt-4 flex gap-4 text-sm font-semibold">
                          <button
                            type="button"
                            onClick={() => editAddress(address)}
                            className="underline"
                          >
                            EDIT
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteAddress(address.id)}
                            disabled={addressLoading}
                            className="text-red-700 underline disabled:opacity-50"
                          >
                            DELETE
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            )}

            {/* Wishlist */}
            {activeTab === "Wishlist" && (
              <div className="mt-8">

                {wishlistLoading && (
                  <p className="text-sm text-[#74665C]">
                    Loading your wishlist...
                  </p>
                )}

                {!wishlistLoading && wishlist.length === 0 && (
                  <div className="border border-[#D5C6B7] p-8 text-center">
                    <h3 className="text-lg font-semibold">
                      Your Wishlist Is Empty
                    </h3>

                    <p className="mt-2 text-sm text-[#74665C]">
                      Save your favourite products to see them here.
                    </p>

                    <a
                      href="/shop"
                      className="mt-6 inline-block bg-[#30251F] px-6 py-3 text-sm text-white"
                    >
                      EXPLORE PRODUCTS
                    </a>
                  </div>
                )}

                {!wishlistLoading && wishlist.length > 0 && (
                  <div className="grid gap-6 sm:grid-cols-2">

                    {wishlist.map((item) => (
                      <div
                        key={item.id}
                        className="border border-[#D5C6B7] p-4"
                      >
                        {item.product?.image_url && (
                          <img
                            src={item.product.image_url}
                            alt={item.product.name}
                            className="h-64 w-full object-cover"
                          />
                        )}

                        <h3 className="mt-4 font-semibold">
                          {item.product?.name || "Product unavailable"}
                        </h3>

                        {item.product && (
                          <>
                            <p className="mt-2 text-sm text-[#74665C]">
                              {item.product.category}
                            </p>

                            <p className="mt-2 font-semibold">
                              ₹{Number(item.product.price).toLocaleString("en-IN")}
                            </p>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => removeFromWishlist(item.id)}
                          className="mt-4 border border-[#B9A28E] px-5 py-3 text-sm hover:bg-[#E9DFD2]"
                        >
                          REMOVE FROM WISHLIST
                        </button>
                      </div>
                    ))}

                  </div>
                )}

              </div>
            )}

            {/* Account Settings */}
            {activeTab === "Account Settings" && (
              <div className="mt-8">
                <p className="text-sm text-[#74665C]">
                  More account settings are coming soon.
                </p>
              </div>
            )}

          </section>
        </div>
      </div>
    </main>
  );
}
