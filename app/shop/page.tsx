
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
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

type CartItem = {
  id: number;
  name: string;
  price: number;
  image_url: string | null;
  quantity: number;
};

export default function ShopPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("default");
  const [message, setMessage] = useState("");

  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [wishlistSavingId, setWishlistSavingId] = useState<number | null>(null);

  // Load products
  useEffect(() => {
    async function getProducts() {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("id", { ascending: true });

      if (error) {
        setError(error.message);
      } else {
        setProducts(data ?? []);
      }

      setLoading(false);
    }

    getProducts();
  }, []);

  // Load logged-in user's wishlist
  useEffect(() => {
    async function loadWishlist() {
      const { data: userData } = await supabase.auth.getUser();

      if (!userData.user) return;

      const { data, error } = await supabase
        .from("wishlist")
        .select("product_id")
        .eq("user_id", userData.user.id);

      if (error) {
        console.error("Wishlist loading error:", error);
        return;
      }

      setWishlistIds((data || []).map((item) => item.product_id));
    }

    loadWishlist();
  }, []);

  const categories = [
    "All",
    ...Array.from(new Set(products.map((p) => p.category))),
  ];

  const filteredProducts = useMemo(() => {
    let result = products.filter((product) => {
      const matchesSearch = product.name
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesCategory =
        category === "All" || product.category === category;

      return matchesSearch && matchesCategory;
    });

    if (sort === "low") {
      result = [...result].sort((a, b) => a.price - b.price);
    } else if (sort === "high") {
      result = [...result].sort((a, b) => b.price - a.price);
    } else if (sort === "name") {
      result = [...result].sort((a, b) =>
        a.name.localeCompare(b.name)
      );
    }

    return result;
  }, [products, search, category, sort]);

  // Add product to bag
  function addToBag(product: Product) {
    if (product.stock <= 0) return;

    try {
      const savedCart = localStorage.getItem("vantor-cart");
      const cart: CartItem[] = savedCart ? JSON.parse(savedCart) : [];

      const existingItem = cart.find(
        (item) => item.id === product.id
      );

      if (existingItem) {
        existingItem.quantity += 1;
      } else {
        cart.push({
          id: product.id,
          name: product.name,
          price: Number(product.price),
          image_url: product.image_url,
          quantity: 1,
        });
      }

      localStorage.setItem("vantor-cart", JSON.stringify(cart));
      window.dispatchEvent(new Event("vantor-cart-updated"));

      setMessage(`${product.name} added to your bag!`);
      window.setTimeout(() => setMessage(""), 2500);
    } catch (error) {
      console.error("Cart error:", error);
      setMessage("Unable to update your bag. Please try again.");
    }
  }

  // Add product to wishlist
  async function addToWishlist(product: Product) {
    if (wishlistIds.includes(product.id)) {
      setMessage("This product is already in your wishlist.");
      window.setTimeout(() => setMessage(""), 2500);
      return;
    }

    setWishlistSavingId(product.id);

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        setMessage("Please log in to add products to your wishlist.");
        window.setTimeout(() => setMessage(""), 3000);
        return;
      }

      const { error } = await supabase
        .from("wishlist")
        .insert({
          user_id: userData.user.id,
          product_id: product.id,
        });

      if (error) throw error;

      setWishlistIds((previous) => [...previous, product.id]);

      setMessage(`${product.name} added to your wishlist!`);
      window.setTimeout(() => setMessage(""), 2500);
    } catch (error) {
      console.error("Wishlist error:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to add product to wishlist."
      );

      window.setTimeout(() => setMessage(""), 3000);
    } finally {
      setWishlistSavingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f0e8] text-[#3b2a20]">
      {/* Header */}
      <section className="px-6 py-16 text-center">
        <p className="mb-3 text-xs tracking-[0.4em] text-[#92765e]">
          THE VANTOR COLLECTION
        </p>

        <h1 className="text-4xl font-semibold tracking-[0.15em] sm:text-5xl">
          SHOP ALL
        </h1>

        <p className="mt-4 text-sm text-[#806d5b]">
          Discover your everyday style.
        </p>
      </section>

      {/* Search and Filters */}
      <section className="mx-auto max-w-7xl px-6">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full border border-[#d5c6b5] bg-white px-4 py-3 text-sm outline-none focus:border-[#725239] md:max-w-xs"
          />

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="border border-[#d5c6b5] bg-white px-4 py-3 text-sm outline-none"
          >
            <option value="default">Sort: Featured</option>
            <option value="low">Price: Low to High</option>
            <option value="high">Price: High to Low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </div>

        {/* Category Buttons */}
        <div className="mb-8 flex flex-wrap gap-3">
          {categories.map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={`border px-5 py-2 text-xs tracking-wider transition ${
                category === item
                  ? "border-[#3b2a20] bg-[#3b2a20] text-white"
                  : "border-[#cbbba9] bg-transparent hover:bg-[#e9dfd1]"
              }`}
            >
              {item.toUpperCase()}
            </button>
          ))}
        </div>

        {/* Product Count */}
        <div className="mb-5 flex justify-between border-b border-[#d8cbbd] pb-4 text-sm">
          <p>OUR PRODUCTS</p>
          <p>{filteredProducts.length} PRODUCTS</p>
        </div>

        {loading && (
          <p className="py-16 text-center">Loading products...</p>
        )}

        {error && (
          <p className="py-16 text-center text-red-700">
            Could not load products: {error}
          </p>
        )}

        {!loading && !error && filteredProducts.length === 0 && (
          <p className="py-16 text-center">
            No products found. Try another search.
          </p>
        )}

        {/* Product Grid */}
        <div className="grid grid-cols-1 gap-x-6 gap-y-12 pb-20 sm:grid-cols-2 lg:grid-cols-4">
          {filteredProducts.map((product) => (
            <article key={product.id} className="group">
              {/* Clickable Product Image */}
              <Link
                href={`/product?id=${product.id}`}
                className="relative block overflow-hidden bg-[#e9dfd1]"
              >
                {product.image_url ? (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="h-[350px] w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-[350px] items-center justify-center tracking-[0.3em]">
                    VANTOR
                  </div>
                )}

                <span className="absolute left-3 top-3 bg-[#f5f0e8] px-3 py-1 text-[10px] tracking-widest">
                  VANTOR
                </span>
              </Link>

              <div className="pt-4">
                <p className="text-xs uppercase tracking-widest text-[#92765e]">
                  {product.category}
                </p>

                {/* Clickable Product Name */}
                <Link
                  href={`/product?id=${product.id}`}
                  className="mt-2 block text-base font-medium hover:underline"
                >
                  {product.name}
                </Link>

                <p className="mt-2 font-semibold">
                  ₹{Number(product.price).toLocaleString("en-IN")}
                </p>

                <p className="mt-2 text-xs text-[#806d5b]">
                  {product.stock > 0
                    ? "In Stock"
                    : "Currently Unavailable"}
                </p>

                {/* Add to Wishlist */}
                <button
                  onClick={() => addToWishlist(product)}
                  disabled={
                    wishlistSavingId === product.id ||
                    wishlistIds.includes(product.id)
                  }
                  className="mt-4 w-full border border-[#3b2a20] px-4 py-3 text-xs tracking-[0.15em] transition hover:bg-[#e9dfd1] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {wishlistSavingId === product.id
                    ? "ADDING..."
                    : wishlistIds.includes(product.id)
                      ? "♥ SAVED TO WISHLIST"
                      : "♡ ADD TO WISHLIST"}
                </button>

                {/* Add to Bag */}
                <button
                  onClick={() => addToBag(product)}
                  disabled={product.stock <= 0}
                  className="mt-3 w-full bg-[#3b2a20] px-4 py-3 text-xs tracking-[0.15em] text-white transition hover:bg-[#725239] disabled:cursor-not-allowed disabled:bg-gray-400"
                >
                  {product.stock > 0 ? "ADD TO BAG" : "OUT OF STOCK"}
                </button>
              </div>
            </article>
          ))}
        </div>

        {message && (
          <div className="fixed bottom-6 right-6 z-50 bg-[#3b2a20] px-6 py-4 text-sm text-white shadow-lg">
            {message}
          </div>
        )}
      </section>
    </main>
  );
}
