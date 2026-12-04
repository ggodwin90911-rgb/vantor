
"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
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
  stock?: number;
};

function ProductContent() {
  const searchParams = useSearchParams();
  const productId = searchParams.get("id");

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    async function getProduct() {
      if (!productId) {
        setError("Product ID is missing.");
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", productId)
        .single();

      if (error) {
        setError("Unable to load this product.");
      } else {
        setProduct(data);
        setQuantity(1);
      }

      setLoading(false);
    }

    getProduct();
  }, [productId]);

  function addToBag() {
    if (!product || product.stock <= 0) return;

    try {
      const savedCart = localStorage.getItem("vantor-cart");
      const cart: CartItem[] = savedCart ? JSON.parse(savedCart) : [];

      const existingItem = cart.find(
        (item) => item.id === product.id
      );

      if (existingItem) {
  if (existingItem.quantity + quantity > product.stock) {
    setMessage("Sorry! Only limited stock is available.");
    return;
  }

  existingItem.quantity += quantity;
}else {
        cart.push({
  id: product.id,
  name: product.name,
  price: Number(product.price),
  image_url: product.image_url,
  quantity: quantity,
  stock: product.stock,
});
      }

      localStorage.setItem("vantor-cart", JSON.stringify(cart));
      window.dispatchEvent(new Event("vantor-cart-updated"));

      setMessage("Product added to your bag!");
      window.setTimeout(() => setMessage(""), 2500);
    } catch {
      setMessage("Unable to add product. Please try again.");
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F0E8] text-[#30251F]">
        Loading product...
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#F5F0E8] px-6 text-[#30251F]">
        <h1 className="text-2xl font-bold">PRODUCT NOT FOUND</h1>
        <p className="mt-4">{error || "This product is unavailable."}</p>
        <Link
          href="/shop"
          className="mt-6 bg-[#30251F] px-8 py-3 text-white"
        >
          BACK TO SHOP
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F0E8] px-6 py-12 text-[#30251F]">
      <div className="mx-auto max-w-6xl">
        <Link href="/shop" className="text-sm text-[#8B735F] hover:underline">
          ← BACK TO SHOP
        </Link>

        <div className="mt-10 grid gap-12 md:grid-cols-2">
          <div className="bg-[#E9DFD1]">
            {product.image_url ? (
              <img
                src={product.image_url}
                alt={product.name}
                className="h-[500px] w-full object-cover"
              />
            ) : (
              <div className="flex h-[500px] items-center justify-center tracking-[0.3em]">
                VANTOR
              </div>
            )}
          </div>

          <div className="flex flex-col justify-center">
            <p className="text-xs tracking-[0.3em] text-[#92765E]">
              {product.category.toUpperCase()}
            </p>

            <h1 className="mt-4 text-3xl font-semibold sm:text-4xl">
              {product.name}
            </h1>

            <p className="mt-6 text-2xl font-semibold">
              ₹{Number(product.price).toLocaleString("en-IN")}
            </p>

            <div className="my-8 border-y border-[#D8CCBD] py-6">
              <h2 className="text-sm font-semibold tracking-widest">
                PRODUCT DESCRIPTION
              </h2>

              <p className="mt-4 leading-7 text-[#78675A]">
                {product.description ||
                  "Discover your everyday style with VANTOR."}
              </p>
            </div>

            <p className="text-sm">
              {product.stock > 0
                ? `${product.stock} items available`
                : "Currently out of stock"}
            </p>

            <div className="mt-6 flex items-center gap-5">
              <span className="text-sm font-semibold tracking-widest">
                QUANTITY
              </span>

              <div className="flex h-12 items-center border-2 border-[#30251F] bg-white">
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.max(1, q - 1))
                  }
                  disabled={quantity <= 1}
                  className="h-full w-12 text-2xl font-bold text-[#30251F] hover:bg-[#E9DFD1] disabled:opacity-40"
                >
                  −
                </button>

                <span className="flex h-full w-12 items-center justify-center border-x-2 border-[#30251F] text-lg font-semibold text-[#30251F]">
                  {quantity}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(product.stock, q + 1))
                  }
                  disabled={quantity >= product.stock}
                  className="h-full w-12 text-2xl font-bold text-[#30251F] hover:bg-[#E9DFD1] disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>

            <button
              onClick={addToBag}
              disabled={product.stock <= 0}
              className="mt-8 w-full bg-[#30251F] px-8 py-4 text-sm font-semibold tracking-widest text-white transition hover:bg-[#5A4032] disabled:bg-gray-400"
            >
              {product.stock > 0 ? "ADD TO BAG" : "OUT OF STOCK"}
            </button>

            {message && (
              <p className="mt-4 text-sm text-green-700">{message}</p>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
export default function ProductPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#F5F0E8]">
          Loading VANTOR...
        </main>
      }
    >
      <ProductContent />
    </Suspense>
  );
}