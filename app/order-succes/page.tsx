
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

type OrderItem = {
  id: number;
  name: string;
  price: number;
  quantity: number;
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
  items: OrderItem[];
};

export default function OrderSuccessPage() {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadOrder() {
      try {
        const params = new URLSearchParams(window.location.search);
        const orderId = params.get("orderId");

        if (!orderId) {
          throw new Error("Order ID was not found.");
        }

        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError || !session) {
          throw new Error("Please log in to view your order.");
        }

        const response = await fetch(
          `/api/orders?id=${encodeURIComponent(orderId)}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error || "Unable to load your order."
          );
        }

        if (!result.order) {
          throw new Error("Order details could not be found.");
        }

        if (active) {
          setOrder(result.order as Order);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadOrder();

    return () => {
      active = false;
    };
  }, []);

  const formatPrice = (price: number) =>
    `₹${Number(price || 0).toLocaleString("en-IN")}`;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F0E8] text-[#30251F]">
        <p className="text-lg font-medium">
          Loading your order details...
        </p>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F0E8] px-5 text-[#30251F]">
        <div className="w-full max-w-xl border border-[#D8CCBD] bg-[#FBF8F2] p-8 text-center">
          <h1 className="text-2xl font-bold">
            Unable to Load Order
          </h1>

          <p className="mt-4 text-sm text-red-700">
            {error || "Order not found."}
          </p>

          <Link
            href="/account"
            className="mt-8 inline-block bg-[#30251F] px-8 py-4 text-sm font-semibold text-white"
          >
            GO TO MY ACCOUNT
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F0E8] px-5 py-12 text-[#30251F]">
      <div className="mx-auto max-w-3xl">

        {/* SUCCESS HEADER */}
        <div className="border border-[#D8CCBD] bg-[#FBF8F2] p-8 text-center md:p-12">

          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border-2 border-green-700 text-3xl text-green-700">
            ✓
          </div>

          <p className="text-sm tracking-[0.3em] text-[#8B735F]">
            VANTOR
          </p>

          <h1 className="mt-5 text-3xl font-bold tracking-wide">
            ORDER CONFIRMED!
          </h1>

          <p className="mt-4 text-[#78675A]">
            Thank you for shopping with VANTOR.
            Your demo order has been created successfully.
          </p>

          <div className="mt-6 inline-block border border-[#B9A28E] bg-[#E9DFD2] px-5 py-3">
            <p className="text-xs font-semibold tracking-widest">
              DEMO ORDER
            </p>
            <p className="mt-1 text-xs text-[#74665C]">
              No real payment or delivery will take place.
            </p>
          </div>

          <div className="mt-8 grid gap-5 border-y border-[#D8CCBD] py-6 sm:grid-cols-2">

            <div>
              <p className="text-xs tracking-widest text-[#8B735F]">
                ORDER ID
              </p>
              <p className="mt-2 text-lg font-bold">
                #{order.id}
              </p>
            </div>

            <div>
              <p className="text-xs tracking-widest text-[#8B735F]">
                ORDER STATUS
              </p>
              <p className="mt-2 text-lg font-semibold">
                {order.status}
              </p>
            </div>

          </div>
        </div>

        {/* ORDER ITEMS */}
        <section className="mt-8 border border-[#D8CCBD] bg-[#FBF8F2] p-6 md:p-8">

          <h2 className="text-xl font-bold">
            ORDER DETAILS
          </h2>

          <div className="mt-6 space-y-4">
            {order.items?.map((item, index) => (
              <div
                key={`${item.id}-${index}`}
                className="flex justify-between gap-4 border-b border-[#E5DACE] pb-4"
              >
                <div>
                  <p className="font-semibold">
                    {item.name}
                  </p>
                  <p className="mt-1 text-sm text-[#78675A]">
                    Quantity: {item.quantity}
                  </p>
                </div>

                <p className="shrink-0 font-semibold">
                  {formatPrice(
                    Number(item.price) * item.quantity
                  )}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex justify-between text-lg font-bold">
            <span>Total Amount</span>
            <span>{formatPrice(order.total)}</span>
          </div>

        </section>

        {/* CUSTOMER INFORMATION */}
        <section className="mt-8 grid gap-6 sm:grid-cols-2">

          <div className="border border-[#D8CCBD] bg-[#FBF8F2] p-6">
            <h2 className="font-bold">
              CUSTOMER DETAILS
            </h2>

            <p className="mt-4 text-sm">
              {order.customer_name}
            </p>

            <p className="mt-2 text-sm text-[#78675A]">
              {order.email}
            </p>

            <p className="mt-2 text-sm text-[#78675A]">
              {order.phone}
            </p>
          </div>

          <div className="border border-[#D8CCBD] bg-[#FBF8F2] p-6">
            <h2 className="font-bold">
              DELIVERY ADDRESS
            </h2>

            <p className="mt-4 text-sm">
              {order.house_number}, {order.street}
            </p>

            <p className="mt-2 text-sm text-[#78675A]">
              {order.city}, {order.state}
            </p>

            <p className="mt-2 text-sm text-[#78675A]">
              PIN: {order.pin_code}
            </p>
          </div>

        </section>

        {/* PAYMENT INFORMATION */}
        <section className="mt-8 border border-[#D8CCBD] bg-[#FBF8F2] p-6">
          <h2 className="font-bold">
            PAYMENT INFORMATION
          </h2>

          <div className="mt-4 flex flex-wrap justify-between gap-3 text-sm">
            <span className="text-[#78675A]">
              Payment Method
            </span>
            <span className="font-semibold">
              {order.payment_method} (Demo)
            </span>
          </div>

          <p className="mt-4 text-xs text-[#78675A]">
            This is a simulated payment method.
            No actual transaction has taken place.
          </p>
        </section>

        {/* BUTTONS */}
        <div className="mt-8 flex flex-col gap-4 sm:flex-row">

          <Link
            href="/shop"
            className="flex-1 bg-[#30251F] px-6 py-4 text-center text-sm font-semibold tracking-widest text-white transition hover:bg-[#5A4032]"
          >
            CONTINUE SHOPPING
          </Link>

          <Link
            href="/account"
            className="flex-1 border border-[#30251F] px-6 py-4 text-center text-sm font-semibold tracking-widest transition hover:bg-[#E9DFD2]"
          >
            VIEW MY ACCOUNT
          </Link>

        </div>

        <p className="mt-8 text-center text-xs tracking-wider text-[#8B735F]">
          THANK YOU FOR CHOOSING VANTOR
        </p>

      </div>
    </main>
  );
}
