
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type CartItem = {
  id: number;
  name: string;
  price: number;
  image_url: string | null;
  quantity: number;
  stock?: number;
};

export default function CartPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("vantor-cart");

      if (savedCart) {
        setCart(JSON.parse(savedCart));
      }
    } catch {
      setCart([]);
    }

    setLoaded(true);
  }, []);

  function updateCart(updatedCart: CartItem[]) {
    setCart(updatedCart);
    localStorage.setItem("vantor-cart", JSON.stringify(updatedCart));
  }

  function increaseQuantity(id: number) {
  const updatedCart = cart.map((item) =>
    item.id === id
      ? {
          ...item,
          quantity: Math.min(
            item.quantity + 1,
            item.stock ?? item.quantity + 1
          ),
        }
      : item
  );

  updateCart(updatedCart);
}

  function decreaseQuantity(id: number) {
  const updatedCart = cart.map((item) =>
    item.id === id
      ? {
          ...item,
          quantity: Math.max(1, item.quantity - 1),
        }
      : item
  );

  updateCart(updatedCart);
}

  function removeItem(id: number) {
    updateCart(cart.filter((item) => item.id !== id));
  }

  const subtotal = cart.reduce(
    (total, item) => total + Number(item.price) * item.quantity,
    0
  );

  const totalItems = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  if (!loaded) {
    return (
      <main className="min-h-screen bg-[#F5F0E8] p-12 text-center">
        Loading your bag...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F0E8] px-6 py-12 text-[#30251F]">
      <div className="mx-auto max-w-6xl">

        <h1 className="text-3xl font-bold md:text-4xl">
          YOUR SHOPPING BAG
        </h1>

        <p className="mt-3 text-sm text-[#74665C]">
          {totalItems} item(s) in your bag.
        </p>

        {cart.length === 0 ? (
          <div className="py-24 text-center">
            <h2 className="text-2xl font-semibold">
              Your bag is empty
            </h2>

            <p className="mt-3 text-sm text-[#74665C]">
              Discover something you love from VANTOR.
            </p>

            <Link
              href="/shop"
              className="mt-8 inline-block bg-[#30251F] px-8 py-4 text-sm tracking-widest text-white hover:bg-[#5A4536]"
            >
              CONTINUE SHOPPING
            </Link>
          </div>
        ) : (
          <div className="mt-12 grid gap-12 md:grid-cols-3">

            {/* Cart Products */}
            <div className="flex flex-col gap-8 md:col-span-2">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-5 border-b border-[#D5C6B7] pb-8 sm:flex-row"
                >
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="h-64 w-full bg-[#E9DFD1] object-cover sm:w-48"
                    />
                  ) : (
                    <div className="flex h-64 w-full items-center justify-center bg-[#E9DFD1] sm:w-48">
                      VANTOR
                    </div>
                  )}

                  <div className="flex-1">
                    <h2 className="text-xl font-semibold">
                      {item.name}
                    </h2>

                    <p className="mt-4 font-semibold">
                      ₹{Number(item.price).toLocaleString("en-IN")}
                    </p>

                    <div className="mt-6 flex items-center gap-5">
                      <button
  onClick={() => increaseQuantity(item.id)}
  disabled={item.stock !== undefined && item.quantity >= item.stock}
  className="border border-[#B9A28E] px-4 py-2 disabled:cursor-not-allowed disabled:opacity-40"
>
  +
</button>

                      <span>{item.quantity}</span>

                      <button
  type="button"
  onClick={() => decreaseQuantity(item.id)}
  className="border border-[#B9A28E] px-4 py-2 text-[#30251F] hover:bg-[#E9DFD1]"
>
  −
</button>
                    </div>

                    <button
                      onClick={() => removeItem(item.id)}
                      className="mt-5 text-sm text-red-700 underline"
                    >
                      Remove
                    </button>
                  </div>

                  <p className="font-semibold sm:text-right">
                    ₹{(Number(item.price) * item.quantity).toLocaleString("en-IN")}
                  </p>
                </div>
              ))}

              <Link
                href="/shop"
                className="text-sm underline underline-offset-4"
              >
                ← Continue Shopping
              </Link>
            </div>

            {/* Order Summary */}
            <div className="h-fit border border-[#D5C6B7] p-6">
              <h2 className="text-xl font-semibold">
                ORDER SUMMARY
              </h2>

              <div className="mt-8 flex justify-between text-sm">
                <span>Subtotal ({totalItems} items)</span>
                <span>
                  ₹{subtotal.toLocaleString("en-IN")}
                </span>
              </div>

              <div className="mt-5 flex justify-between text-sm">
                <span>Shipping</span>
                <span>Calculated at checkout</span>
              </div>

              <div className="mt-6 border-t border-[#D5C6B7] pt-6">
                <div className="flex justify-between font-semibold">
                  <span>Total</span>
                  <span>
                    ₹{subtotal.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <Link
                href="/checkout"
                className="mt-8 block w-full bg-[#30251F] px-5 py-4 text-center text-sm font-semibold tracking-widest text-white hover:bg-[#5A4536]"
              >
                PROCEED TO CHECKOUT
              </Link>

              <p className="mt-5 text-center text-xs text-[#74665C]">
                Thank you for shopping with VANTOR.
              </p>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
