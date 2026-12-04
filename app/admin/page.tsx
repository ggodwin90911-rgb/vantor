
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type Product = {
  id: number;
  name: string;
  description: string | null;
  price: number;
  category: string;
  image_url: string | null;
  stock: number;
};

type Order = {
  id: number;
  customer_name: string;
  email: string;
  phone: string;
  house_number: string;
  street: string;
  city: string;
  state: string;
  pin_code: string;
  payment_method: string;
  total: number;
  status: string;
  created_at: string;
  items: unknown;
  user_id: string;
};

type Stats = {
  totalSales: number;
  totalOrders: number;
  totalProducts: number;
  totalCustomers: number;
};

const orderStatuses = [
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

export default function AdminPage() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState("Dashboard");
  const [adminChecking, setAdminChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  const [stats, setStats] = useState<Stats>({
    totalSales: 0,
    totalOrders: 0,
    totalProducts: 0,
    totalCustomers: 0,
  });

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [stockDrafts, setStockDrafts] = useState<Record<number, string>>({});

  const [loading, setLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [error, setError] = useState("");
  const [productError, setProductError] = useState("");
  const [orderError, setOrderError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [orderSuccess, setOrderSuccess] = useState("");

  const [orderSearch, setOrderSearch] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null);
  const [updatingStockId, setUpdatingStockId] = useState<number | null>(null);

  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [stock, setStock] = useState("0");

  const menu = [
    "Dashboard",
    "Products",
    "Orders",
    "Customers",
    "Inventory",
  ];

  // Check admin access
  useEffect(() => {
    async function checkAdmin() {
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
          router.replace("/login");
          return;
        }

        const { data, error } = await supabase
          .from("admin_users")
          .select("user_id")
          .eq("user_id", user.id)
          .maybeSingle();

        if (error || !data) {
          router.replace("/");
          return;
        }

        setIsAdmin(true);
      } catch (err) {
        console.error("Admin check error:", err);
        router.replace("/");
      } finally {
        setAdminChecking(false);
      }
    }

    checkAdmin();
  }, [router]);

  // Load dashboard statistics
  useEffect(() => {
    if (!isAdmin) return;

    async function loadStats() {
      try {
        setLoading(true);
        setError("");

        const [
          { data: ordersData, count: orderCount, error: ordersError },
          { count: productCount, error: productsError },
        ] = await Promise.all([
          supabase
            .from("orders")
            .select("total, user_id", { count: "exact" }),
          supabase
            .from("products")
            .select("id", { count: "exact", head: true }),
        ]);

        if (ordersError) throw ordersError;
        if (productsError) throw productsError;

        const totalSales = (ordersData || []).reduce(
          (sum, order) => sum + Number(order.total || 0),
          0
        );

        const customers = new Set(
          (ordersData || []).map((order) => order.user_id).filter(Boolean)
        );

        setStats({
          totalSales,
          totalOrders: orderCount || 0,
          totalProducts: productCount || 0,
          totalCustomers: customers.size,
        });
      } catch (err) {
        console.error("Dashboard error:", err);
        setError("Unable to load dashboard statistics.");
      } finally {
        setLoading(false);
      }
    }

    loadStats();
  }, [isAdmin]);

  // Load products
  async function loadProducts() {
    try {
      setProductsLoading(true);
      setProductError("");

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("id", { ascending: false });

      if (error) throw error;

      const loadedProducts = (data || []) as Product[];
      setProducts(loadedProducts);

      setStockDrafts(
        Object.fromEntries(
          loadedProducts.map((product) => [
            product.id,
            String(product.stock),
          ])
        )
      );
    } catch (err) {
      console.error("Products loading error:", err);
      setProductError(
        err instanceof Error ? err.message : "Unable to load products."
      );
    } finally {
      setProductsLoading(false);
    }
  }

  // Load orders
  async function loadOrders() {
    try {
      setOrdersLoading(true);
      setOrderError("");

      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setOrders((data || []) as Order[]);
    } catch (err) {
      console.error("Orders loading error:", err);
      setOrderError(
        err instanceof Error ? err.message : "Unable to load orders."
      );
    } finally {
      setOrdersLoading(false);
    }
  }

  useEffect(() => {
    if (!isAdmin) return;

    if (activeTab === "Products" || activeTab === "Inventory") {
      loadProducts();
    }

    if (activeTab === "Orders" || activeTab === "Customers") {
      loadOrders();
    }
  }, [activeTab, isAdmin]);

  // Update inventory stock
  async function handleUpdateStock(productId: number) {
    const newStock = Number(stockDrafts[productId]);

    if (
      stockDrafts[productId] === undefined ||
      stockDrafts[productId].trim() === "" ||
      !Number.isInteger(newStock) ||
      newStock < 0
    ) {
      setProductError("Enter a valid whole-number stock quantity.");
      return;
    }

    try {
      setUpdatingStockId(productId);
      setProductError("");
      setSuccessMessage("");

      const { error } = await supabase
        .from("products")
        .update({ stock: newStock })
        .eq("id", productId);

      if (error) throw error;

      setProducts((previous) =>
        previous.map((product) =>
          product.id === productId
            ? { ...product, stock: newStock }
            : product
        )
      );

      setSuccessMessage("Stock updated successfully!");
    } catch (err) {
      console.error("Stock update error:", err);
      setProductError(
        err instanceof Error ? err.message : "Unable to update stock."
      );
    } finally {
      setUpdatingStockId(null);
    }
  }

  // Reset product form
  function resetProductForm() {
    setName("");
    setDescription("");
    setPrice("");
    setCategory("");
    setImageUrl("");
    setStock("0");
    setEditingProduct(null);
    setShowProductForm(false);
  }

  // Edit product
  function handleEditProduct(product: Product) {
    setEditingProduct(product);
    setName(product.name);
    setDescription(product.description || "");
    setPrice(String(product.price));
    setCategory(product.category);
    setImageUrl(product.image_url || "");
    setStock(String(product.stock));
    setProductError("");
    setSuccessMessage("");
    setShowProductForm(true);
  }

  // Add or update product
  async function handleSaveProduct(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (!name.trim() || !price.trim() || !category.trim()) {
      setProductError("Please fill in product name, price and category.");
      return;
    }

    if (
      !Number.isFinite(Number(price)) ||
      Number(price) <= 0 ||
      !Number.isInteger(Number(stock)) ||
      Number(stock) < 0
    ) {
      setProductError("Enter a valid price and whole-number stock quantity.");
      return;
    }

    try {
      setSavingProduct(true);
      setProductError("");
      setSuccessMessage("");

      const productDetails = {
        name: name.trim(),
        description: description.trim() || null,
        price: Number(price),
        category: category.trim(),
        image_url: imageUrl.trim() || null,
        stock: Number(stock),
      };

      if (editingProduct) {
        const { error } = await supabase
          .from("products")
          .update(productDetails)
          .eq("id", editingProduct.id);

        if (error) throw error;

        setSuccessMessage("Product updated successfully!");
      } else {
        const { error } = await supabase
          .from("products")
          .insert(productDetails);

        if (error) throw error;

        setSuccessMessage("Product added successfully!");
      }

      resetProductForm();
      await loadProducts();

      const { count } = await supabase
        .from("products")
        .select("id", { count: "exact", head: true });

      setStats((previous) => ({
        ...previous,
        totalProducts: count || 0,
      }));
    } catch (err) {
      console.error("Save product error:", err);
      setProductError(
        err instanceof Error ? err.message : "Unable to save product."
      );
    } finally {
      setSavingProduct(false);
    }
  }

  // Delete product
  async function handleDeleteProduct(product: Product) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    try {
      setProductError("");
      setSuccessMessage("");

      const { error } = await supabase
        .from("products")
        .delete()
        .eq("id", product.id);

      if (error) throw error;

      setSuccessMessage("Product deleted successfully!");

      await loadProducts();

      const { count } = await supabase
        .from("products")
        .select("id", { count: "exact", head: true });

      setStats((previous) => ({
        ...previous,
        totalProducts: count || 0,
      }));
    } catch (err) {
      console.error("Delete product error:", err);
      setProductError(
        err instanceof Error ? err.message : "Unable to delete product."
      );
    }
  }

  // Update order status
  async function handleUpdateOrderStatus(
    orderId: number,
    newStatus: string
  ) {
    try {
      setUpdatingOrderId(orderId);
      setOrderError("");
      setOrderSuccess("");

      const { error } = await supabase
        .from("orders")
        .update({ status: newStatus })
        .eq("id", orderId);

      if (error) throw error;

      setOrders((previous) =>
        previous.map((order) =>
          order.id === orderId
            ? { ...order, status: newStatus }
            : order
        )
      );

      setOrderSuccess(`Order #${orderId} status updated to ${newStatus}.`);
    } catch (err) {
      console.error("Order status update error:", err);
      setOrderError(
        err instanceof Error ? err.message : "Unable to update order status."
      );
    } finally {
      setUpdatingOrderId(null);
    }
  }

  if (adminChecking) {
    return <p className="p-10">Checking admin access...</p>;
  }

  if (!isAdmin) {
    return null;
  }

  const cards = [
    ["Total Sales", `₹${stats.totalSales.toLocaleString("en-IN")}`],
    ["Total Orders", String(stats.totalOrders)],
    ["Total Products", String(stats.totalProducts)],
    ["Total Customers", String(stats.totalCustomers)],
  ];

  const filteredOrders = orders.filter((order) => {
    const search = orderSearch.trim().toLowerCase();

    if (!search) return true;

    return (
      String(order.id).includes(search) ||
      order.customer_name?.toLowerCase().includes(search) ||
      order.email?.toLowerCase().includes(search)
    );
  });

  const customerList = Array.from(
    new Map(
      orders.map((order) => [
        order.email,
        {
          ...order,
          orderCount: orders.filter(
            (item) => item.email === order.email
          ).length,
        },
      ])
    ).values()
  );

  return (
    <main className="min-h-screen bg-[#F5F0E8] text-[#30251F]">
      <div className="flex min-h-screen flex-col md:flex-row">

        {/* Sidebar */}
        <aside className="w-full bg-[#30251F] p-6 text-white md:w-64">
          <h1 className="text-2xl font-black tracking-[0.2em]">
            VANTOR
          </h1>

          <p className="mt-2 text-xs tracking-widest text-[#C7B7A7]">
            ADMIN PANEL
          </p>

          <nav className="mt-10 space-y-3">
            {menu.map((item) => (
              <button
                key={item}
                onClick={() => setActiveTab(item)}
                className={`w-full px-4 py-3 text-left text-sm ${
                  activeTab === item
                    ? "bg-[#E9DFD2] text-[#30251F]"
                    : "text-[#E9DFD2] hover:bg-[#5A4536]"
                }`}
              >
                {item}
              </button>
            ))}
          </nav>

          <button
            onClick={() => router.push("/shop")}
            className="mt-10 w-full border border-[#C7B7A7] px-4 py-3 text-sm"
          >
            Back to Shop
          </button>
        </aside>

        {/* Main content */}
        <section className="flex-1 p-6 md:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold">{activeTab}</h2>
              <p className="mt-2 text-sm text-[#74665C]">
                Welcome to your VANTOR store management.
              </p>
            </div>

            <span className="border border-[#B9A28E] px-4 py-2 text-sm">
              Admin
            </span>
          </div>

          {/* Dashboard */}
          {activeTab === "Dashboard" && (
            <>
              {loading ? (
                <p className="mt-10">Loading dashboard...</p>
              ) : error ? (
                <p className="mt-10 text-red-700">{error}</p>
              ) : (
                <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                  {cards.map(([title, value]) => (
                    <div
                      key={title}
                      className="border border-[#D5C6B7] bg-[#FAF7F2] p-6"
                    >
                      <p className="text-sm text-[#74665C]">{title}</p>
                      <h3 className="mt-4 text-3xl font-bold">{value}</h3>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-10 border border-[#D5C6B7] bg-[#FAF7F2] p-6">
                <h3 className="text-xl font-semibold">Store Overview</h3>
                <p className="mt-4 text-sm leading-7 text-[#74665C]">
                  Manage your VANTOR products, orders, customers and inventory.
                </p>
              </div>
            </>
          )}

          {/* Products */}
          {activeTab === "Products" && (
            <div className="mt-10">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-xl font-semibold">
                    Product Management
                  </h3>
                  <p className="mt-1 text-sm text-[#74665C]">
                    Add, edit and delete your products.
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <span className="text-sm text-[#74665C]">
                    {products.length} Products
                  </span>

                  <button
                    onClick={() => {
                      resetProductForm();
                      setProductError("");
                      setSuccessMessage("");
                      setShowProductForm(true);
                    }}
                    className="bg-[#30251F] px-5 py-3 text-sm font-semibold text-white hover:bg-[#5A4536]"
                  >
                    + Add Product
                  </button>
                </div>
              </div>

              {successMessage && (
                <p className="mb-5 text-green-700">{successMessage}</p>
              )}

              {productError && (
                <p className="mb-5 text-red-700">{productError}</p>
              )}

              {showProductForm && (
                <form
                  onSubmit={handleSaveProduct}
                  className="mb-8 space-y-4 border border-[#D5C6B7] bg-[#FAF7F2] p-6"
                >
                  <h3 className="text-xl font-semibold">
                    {editingProduct ? "Edit Product" : "Add New Product"}
                  </h3>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Product Name *
                    </label>
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter product name"
                      className="w-full border border-[#D5C6B7] bg-white p-3"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Product Description
                    </label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Enter product description"
                      rows={3}
                      className="w-full border border-[#D5C6B7] bg-white p-3"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Product Price (₹) *
                      </label>
                      <input
                        required
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder="Enter price"
                        className="w-full border border-[#D5C6B7] bg-white p-3"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Category *
                      </label>
                      <input
                        required
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        placeholder="Example: T-Shirts"
                        className="w-full border border-[#D5C6B7] bg-white p-3"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Product Image URL
                    </label>
                    <input
                      type="url"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="Paste image URL"
                      className="w-full border border-[#D5C6B7] bg-white p-3"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Available Stock *
                    </label>
                    <input
                      required
                      type="number"
                      min="0"
                      step="1"
                      value={stock}
                      onChange={(e) => setStock(e.target.value)}
                      className="w-full border border-[#D5C6B7] bg-white p-3"
                    />
                  </div>

                  {productError && (
                    <p className="text-sm text-red-700">{productError}</p>
                  )}

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={savingProduct}
                      className="bg-[#30251F] px-6 py-3 text-white disabled:opacity-50"
                    >
                      {savingProduct
                        ? "Saving..."
                        : editingProduct
                          ? "Update Product"
                          : "Save Product"}
                    </button>

                    <button
                      type="button"
                      onClick={resetProductForm}
                      className="border border-[#30251F] px-6 py-3"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {productsLoading ? (
                <p>Loading products...</p>
              ) : products.length === 0 ? (
                <div className="border border-[#D5C6B7] bg-[#FAF7F2] p-8 text-center">
                  No products found.
                </div>
              ) : (
                <div className="overflow-x-auto border border-[#D5C6B7] bg-[#FAF7F2]">
                  <table className="w-full min-w-[850px] text-left text-sm">
                    <thead className="bg-[#E9DFD2]">
                      <tr>
                        <th className="p-4">Product</th>
                        <th className="p-4">Category</th>
                        <th className="p-4">Price</th>
                        <th className="p-4">Stock</th>
                        <th className="p-4">Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {products.map((product) => (
                        <tr
                          key={product.id}
                          className="border-t border-[#D5C6B7]"
                        >
                          <td className="p-4 font-medium">{product.name}</td>
                          <td className="p-4">{product.category}</td>
                          <td className="p-4">
                            ₹{Number(product.price).toLocaleString("en-IN")}
                          </td>
                          <td className="p-4">{product.stock}</td>
                          <td className="p-4">
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleEditProduct(product)}
                                className="bg-[#E9DFD2] px-3 py-2 hover:bg-[#D5C6B7]"
                              >
                                Edit
                              </button>

                              <button
                                onClick={() => handleDeleteProduct(product)}
                                className="bg-red-100 px-3 py-2 text-red-800 hover:bg-red-200"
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
              )}
            </div>
          )}

          {/* Orders */}
          {activeTab === "Orders" && (
            <div className="mt-10">
              <div className="mb-6">
                <h3 className="text-xl font-semibold">Order Management</h3>
                <p className="mt-1 text-sm text-[#74665C]">
                  View customer orders and update their status.
                </p>
              </div>

              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search by order ID, customer name or email"
                className="mb-6 w-full border border-[#D5C6B7] bg-white p-3"
              />

              {orderSuccess && (
                <p className="mb-4 text-green-700">{orderSuccess}</p>
              )}

              {orderError && (
                <p className="mb-4 text-red-700">{orderError}</p>
              )}

              {ordersLoading ? (
                <p>Loading orders...</p>
              ) : filteredOrders.length === 0 ? (
                <div className="border border-[#D5C6B7] bg-[#FAF7F2] p-8 text-center">
                  No orders found.
                </div>
              ) : (
                <div className="space-y-6">
                  {filteredOrders.map((order) => (
                    <div
                      key={order.id}
                      className="border border-[#D5C6B7] bg-[#FAF7F2] p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D5C6B7] pb-4">
                        <div>
                          <h4 className="text-lg font-bold">
                            Order #{order.id}
                          </h4>
                          <p className="mt-1 text-sm text-[#74665C]">
                            {new Date(order.created_at).toLocaleString("en-IN")}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-sm font-semibold">Status:</span>
                          <select
                            value={order.status || "Pending"}
                            disabled={updatingOrderId === order.id}
                            onChange={(e) =>
                              handleUpdateOrderStatus(order.id, e.target.value)
                            }
                            className="border border-[#D5C6B7] bg-white p-2"
                          >
                            {orderStatuses.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                            {order.status &&
                              !orderStatuses.includes(order.status) && (
                                <option value={order.status}>
                                  {order.status}
                                </option>
                              )}
                          </select>
                        </div>
                      </div>

                      <div className="mt-5 grid gap-6 md:grid-cols-2">
                        <div>
                          <h5 className="font-semibold">Customer Details</h5>
                          <p className="mt-2 text-sm">{order.customer_name}</p>
                          <p className="text-sm">{order.email}</p>
                          <p className="text-sm">{order.phone}</p>
                        </div>

                        <div>
                          <h5 className="font-semibold">Delivery Address</h5>
                          <p className="mt-2 text-sm">
                            {order.house_number}, {order.street}
                          </p>
                          <p className="text-sm">
                            {order.city}, {order.state} - {order.pin_code}
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 border-t border-[#D5C6B7] pt-4">
                        <h5 className="font-semibold">Order Items</h5>
                        <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words bg-[#F1E9DE] p-4 text-xs">
                          {JSON.stringify(order.items, null, 2) || "No item details"}
                        </pre>
                      </div>

                      <div className="mt-5 flex flex-wrap justify-between gap-3 border-t border-[#D5C6B7] pt-4">
                        <div>
                          <p className="text-sm text-[#74665C]">
                            Payment Method
                          </p>
                          <p className="font-semibold">
                            {order.payment_method}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-sm text-[#74665C]">Order Total</p>
                          <p className="text-xl font-bold">
                            ₹{Number(order.total || 0).toLocaleString("en-IN")}
                          </p>
                        </div>
                      </div>

                      {updatingOrderId === order.id && (
                        <p className="mt-3 text-sm text-[#74665C]">
                          Updating order status...
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Customers */}
          {activeTab === "Customers" && (
            <div className="mt-10">
              <h3 className="mb-6 text-xl font-semibold">
                Customer Management
              </h3>

              {ordersLoading ? (
                <p>Loading customers...</p>
              ) : orderError ? (
                <p className="text-red-700">{orderError}</p>
              ) : (
                <div className="overflow-x-auto border border-[#D5C6B7] bg-[#FAF7F2]">
                  <table className="w-full min-w-[650px] text-left text-sm">
                    <thead className="bg-[#E9DFD2]">
                      <tr>
                        <th className="p-4">Customer</th>
                        <th className="p-4">Email</th>
                        <th className="p-4">Phone</th>
                        <th className="p-4">Orders</th>
                      </tr>
                    </thead>

                    <tbody>
                      {customerList.map((customer) => (
                        <tr
                          key={customer.email}
                          className="border-t border-[#D5C6B7]"
                        >
                          <td className="p-4 font-medium">
                            {customer.customer_name}
                          </td>
                          <td className="p-4">{customer.email}</td>
                          <td className="p-4">{customer.phone}</td>
                          <td className="p-4">{customer.orderCount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Inventory */}
          {activeTab === "Inventory" && (
            <div className="mt-10">
              <div className="mb-6">
                <h3 className="text-xl font-semibold">
                  Inventory Management
                </h3>
                <p className="mt-1 text-sm text-[#74665C]">
                  Update stock quantities and monitor product availability.
                </p>
              </div>

              {successMessage && (
                <p className="mb-4 text-green-700">{successMessage}</p>
              )}

              {productError && (
                <p className="mb-4 text-red-700">{productError}</p>
              )}

              {productsLoading ? (
                <p>Loading inventory...</p>
              ) : products.length === 0 ? (
                <div className="border border-[#D5C6B7] bg-[#FAF7F2] p-8 text-center">
                  No products found.
                </div>
              ) : (
                <>
                  <div className="mb-6 grid gap-4 sm:grid-cols-3">
                    <div className="border border-[#D5C6B7] bg-[#FAF7F2] p-5">
                      <p className="text-sm text-[#74665C]">Total Products</p>
                      <p className="mt-2 text-2xl font-bold">
                        {products.length}
                      </p>
                    </div>

                    <div className="border border-[#D5C6B7] bg-[#FAF7F2] p-5">
                      <p className="text-sm text-[#74665C]">Low Stock</p>
                      <p className="mt-2 text-2xl font-bold">
                        {products.filter(
                          (product) =>
                            product.stock > 0 && product.stock <= 5
                        ).length}
                      </p>
                    </div>

                    <div className="border border-[#D5C6B7] bg-[#FAF7F2] p-5">
                      <p className="text-sm text-[#74665C]">Out of Stock</p>
                      <p className="mt-2 text-2xl font-bold">
                        {products.filter((product) => product.stock <= 0).length}
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto border border-[#D5C6B7] bg-[#FAF7F2]">
                    <table className="w-full min-w-[750px] text-left text-sm">
                      <thead className="bg-[#E9DFD2]">
                        <tr>
                          <th className="p-4">Product</th>
                          <th className="p-4">Category</th>
                          <th className="p-4">Available Stock</th>
                          <th className="p-4">Availability</th>
                          <th className="p-4">Update Stock</th>
                        </tr>
                      </thead>

                      <tbody>
                        {products.map((product) => (
                          <tr
                            key={product.id}
                            className="border-t border-[#D5C6B7]"
                          >
                            <td className="p-4 font-medium">
                              {product.name}
                            </td>

                            <td className="p-4">{product.category}</td>

                            <td className="p-4">{product.stock}</td>

                            <td className="p-4">
                              {product.stock <= 0 ? (
                                <span className="font-semibold text-red-700">
                                  Out of Stock
                                </span>
                              ) : product.stock <= 5 ? (
                                <span className="font-semibold text-orange-700">
                                  Low Stock
                                </span>
                              ) : (
                                <span className="font-semibold text-green-700">
                                  In Stock
                                </span>
                              )}
                            </td>

                            <td className="p-4">
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min="0"
                                  step="1"
                                  value={
                                    stockDrafts[product.id] ??
                                    String(product.stock)
                                  }
                                  onChange={(e) =>
                                    setStockDrafts((previous) => ({
                                      ...previous,
                                      [product.id]: e.target.value,
                                    }))
                                  }
                                  className="w-24 border border-[#D5C6B7] bg-white p-2"
                                />

                                <button
                                  onClick={() =>
                                    handleUpdateStock(product.id)
                                  }
                                  disabled={updatingStockId === product.id}
                                  className="bg-[#30251F] px-3 py-2 text-white disabled:opacity-50"
                                >
                                  {updatingStockId === product.id
                                    ? "Saving..."
                                    : "Save"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
