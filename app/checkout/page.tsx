
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "../../lib/supabase";

type CartItem = {
  id: number;
  name: string;
  price: number;
  image_url: string | null;
  quantity: number;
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

type PaymentMethod =
  | "UPI"
  | "Credit / Debit Card"
  | "Cash on Delivery";

const emptyAddress = {
  full_name: "",
  phone: "",
  house_number: "",
  street: "",
  city: "",
  state: "",
  pin_code: "",
};

const paymentMethods: {
  value: PaymentMethod;
  label: string;
  description: string;
}[] = [
  {
    value: "UPI",
    label: "UPI (Demo)",
    description: "Test checkout only. No real UPI transaction.",
  },
  {
    value: "Credit / Debit Card",
    label: "Credit / Debit Card (Demo)",
    description: "Test checkout only. No card payment is collected.",
  },
  {
    value: "Cash on Delivery",
    label: "Cash on Delivery (Demo)",
    description: "Demo order only. No actual delivery or collection.",
  },
];

export default function CheckoutPage() {
  const [payment, setPayment] = useState<PaymentMethod>("UPI");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState("");
  const [addressForm, setAddressForm] = useState(emptyAddress);
  const [email, setEmail] = useState("");

  useEffect(() => {
    async function loadCheckout() {
      const savedCart = localStorage.getItem("vantor-cart");

      if (savedCart) {
        try {
          setCart(JSON.parse(savedCart));
        } catch {
          setCart([]);
        }
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        window.location.href = "/login";
        return;
      }

      setEmail(user.email || "");

      const { data, error } = await supabase
        .from("customer_addresses")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Unable to load saved addresses:", error.message);
        return;
      }

      const savedAddresses = (data || []) as Address[];

      setAddresses(savedAddresses);

      if (savedAddresses.length > 0) {
        const firstAddress = savedAddresses[0];

        setSelectedAddress(String(firstAddress.id));

        setAddressForm({
          full_name: firstAddress.full_name,
          phone: firstAddress.phone,
          house_number: firstAddress.house_number,
          street: firstAddress.street,
          city: firstAddress.city,
          state: firstAddress.state,
          pin_code: firstAddress.pin_code,
        });
      }
    }

    loadCheckout();
  }, []);

  function handleAddressChange(value: string) {
    setSelectedAddress(value);

    const address = addresses.find(
      (item) => String(item.id) === value
    );

    if (address) {
      setAddressForm({
        full_name: address.full_name,
        phone: address.phone,
        house_number: address.house_number,
        street: address.street,
        city: address.city,
        state: address.state,
        pin_code: address.pin_code,
      });
    } else {
      setAddressForm({ ...emptyAddress });
    }
  }

  const subtotal = cart.reduce(
    (total, item) =>
      total + Number(item.price) * item.quantity,
    0
  );

  async function handleOrder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (cart.length === 0) {
      alert("Your bag is empty. Please add products first.");
      return;
    }

    const confirmed = window.confirm(
      "VANTOR DEMO CHECKOUT\n\nThis is a learning project. No real payment will be collected, and no actual delivery will take place.\n\nContinue with this test order?"
    );

    if (!confirmed) return;

    setLoading(true);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session) {
        throw new Error("Please log in before placing your order.");
      }

      // Check the latest product stock before placing the order.
      const { data: products, error: stockError } = await supabase
        .from("products")
        .select("id, name, stock")
        .in(
          "id",
          cart.map((item) => item.id)
        );

      if (stockError) {
        throw new Error(
          "Unable to verify product availability. Please try again."
        );
      }

      for (const item of cart) {
        const product = products?.find(
          (p) => p.id === item.id
        );

        if (!product) {
          throw new Error(
            `${item.name} is no longer available.`
          );
        }

        if (item.quantity > product.stock) {
          throw new Error(
            `${item.name}: Only ${product.stock} items are currently available.`
          );
        }
      }

      const orderData = {
        customer_name: addressForm.full_name,
        email,
        phone: addressForm.phone,
        house_number: addressForm.house_number,
        street: addressForm.street,
        city: addressForm.city,
        state: addressForm.state,
        pin_code: addressForm.pin_code,
        payment_method: payment,
        items: cart.map((item) => ({
          id: item.id,
          quantity: item.quantity,
        })),
      };

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(orderData),
      });

      const responseText = await response.text();

      let result;

      try {
        result = responseText
          ? JSON.parse(responseText)
          : {};
      } catch {
        throw new Error(
          "Invalid response from server. Please try again."
        );
      }

      if (!response.ok) {
        throw new Error(
          result.error ||
            `Unable to place order. Status: ${response.status}`
        );
      }

      if (!result.order?.id) {
        throw new Error(
          "Order response is missing the order ID."
        );
      }

      localStorage.removeItem("vantor-cart");

      window.dispatchEvent(
        new Event("vantor-cart-updated")
      );

      window.location.href =
        `/order-success?orderId=${result.order.id}`;
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F5F0E8] px-6 py-12 text-[#30251F]">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-3xl font-bold md:text-4xl">
          CHECKOUT
        </h1>

        <p className="mt-3 text-sm text-[#74665C]">
          Complete your details to place your order.
        </p>

        {/* DEMO NOTICE */}
        <div className="mt-6 border border-[#B9A28E] bg-[#E9DFD2] p-5">
          <p className="font-semibold">
            VANTOR — DEMO CHECKOUT
          </p>
          <p className="mt-2 text-sm leading-6 text-[#74665C]">
            This website is a development and learning project.
            All payment methods are for demonstration only.
            No real money will be charged, no card details are
            collected, and no actual delivery will take place.
          </p>
        </div>

        <form
          onSubmit={handleOrder}
          className="mt-12 grid gap-12 md:grid-cols-3"
        >
          <div className="space-y-8 md:col-span-2">
            {/* CONTACT INFORMATION */}
            <section>
              <h2 className="text-xl font-semibold">
                CONTACT INFORMATION
              </h2>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <input
                  type="text"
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
                  type="email"
                  placeholder="Email Address"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="border border-[#B9A28E] bg-transparent p-4 outline-none"
                />

                <input
                  type="tel"
                  placeholder="Phone Number"
                  required
                  pattern="[0-9]{10}"
                  maxLength={10}
                  value={addressForm.phone}
                  onChange={(e) =>
                    setAddressForm({
                      ...addressForm,
                      phone: e.target.value,
                    })
                  }
                  className="border border-[#B9A28E] bg-transparent p-4 outline-none sm:col-span-2"
                />
              </div>
            </section>

            {/* DELIVERY ADDRESS */}
            <section>
              <h2 className="text-xl font-semibold">
                DELIVERY ADDRESS
              </h2>

              {addresses.length > 0 && (
                <div className="mt-6">
                  <label className="mb-2 block text-sm font-medium">
                    Choose a Saved Address
                  </label>

                  <select
                    value={selectedAddress}
                    onChange={(e) =>
                      handleAddressChange(e.target.value)
                    }
                    className="w-full border border-[#B9A28E] bg-[#FAF7F2] p-4 outline-none"
                  >
                    <option value="">
                      Enter a new address
                    </option>

                    {addresses.map((address) => (
                      <option
                        key={address.id}
                        value={String(address.id)}
                      >
                        {address.full_name} - {address.city}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <input
                  type="text"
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
                  type="text"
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
                  type="text"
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
                  type="text"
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
                  type="text"
                  placeholder="PIN Code"
                  required
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={addressForm.pin_code}
                  onChange={(e) =>
                    setAddressForm({
                      ...addressForm,
                      pin_code: e.target.value,
                    })
                  }
                  className="border border-[#B9A28E] bg-transparent p-4 outline-none"
                />
              </div>
            </section>

            {/* DEMO PAYMENT METHOD */}
            <section>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">
                  PAYMENT METHOD
                </h2>

                <span className="border border-[#B9A28E] px-3 py-1 text-xs font-semibold tracking-wider">
                  DEMO ONLY
                </span>
              </div>

              <div className="mt-6 space-y-3">
                {paymentMethods.map((method) => (
                  <label
                    key={method.value}
                    className={`flex cursor-pointer items-start gap-3 border p-4 transition ${
                      payment === method.value
                        ? "border-[#30251F] bg-[#E9DFD2]"
                        : "border-[#B9A28E]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value={method.value}
                      checked={payment === method.value}
                      onChange={() =>
                        setPayment(method.value)
                      }
                      className="mt-1"
                    />

                    <div>
                      <span className="text-sm font-semibold">
                        {method.label}
                      </span>

                      <p className="mt-1 text-xs text-[#74665C]">
                        {method.description}
                      </p>
                    </div>
                  </label>
                ))}
              </div>

              <p className="mt-4 text-xs leading-6 text-[#74665C]">
                No real payment gateway is connected. Selecting
                UPI or Card will not open a payment app or collect
                money. The selected method is only saved with
                your test order.
              </p>
            </section>
          </div>

          {/* ORDER SUMMARY */}
          <aside className="h-fit border border-[#D5C6B7] p-6">
            <h2 className="text-xl font-semibold">
              ORDER SUMMARY
            </h2>

            <div className="mt-8 space-y-4">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between gap-4 text-sm"
                >
                  <span>
                    {item.name} × {item.quantity}
                  </span>

                  <span className="shrink-0">
                    ₹
                    {(
                      Number(item.price) * item.quantity
                    ).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}

              {cart.length === 0 && (
                <p className="text-sm text-[#74665C]">
                  Your bag is empty.
                </p>
              )}
            </div>

            <div className="mt-5 flex justify-between text-sm">
              <span>Shipping</span>
              <span>Free</span>
            </div>

            <div className="mt-6 border-t border-[#D5C6B7] pt-6">
              <div className="flex justify-between font-semibold">
                <span>Total</span>
                <span>
                  ₹{subtotal.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || cart.length === 0}
              className="mt-8 w-full bg-[#30251F] px-5 py-4 text-sm font-semibold tracking-widest text-white hover:bg-[#5A4536] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "PLACING TEST ORDER..."
                : "PLACE DEMO ORDER"}
            </button>

            <p className="mt-5 text-center text-xs text-[#74665C]">
              VANTOR Development Project — No Real Payment.
            </p>
          </aside>
        </form>
      </div>
    </main>
  );
}
